import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createAdminSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { DEMO_VENUES } from "@/lib/data/demo-seed";
import { computeServerOrderTotals } from "@/lib/orders/pricing";
import { checkRateLimit } from "@/lib/orders/rate-limit";
import { getPaymentAdapter } from "@/lib/payments/provider";
import {
  addDemoOrder,
  getDemoOrderByIdempotency,
} from "@/lib/orders/demo-order-store";
import type { MenuItem, Order, OrderItem } from "@/types/database";

const orderSubmitSchema = z.object({
  restaurant_slug: z.string().min(1),
  table_token: z.string().min(8),
  session_token: z.string().nullable().optional(),
  idempotency_key: z.string().min(8).max(120),
  customer_notes: z.string().trim().max(500).optional().default(""),
  payment_method: z
    .enum(["pay_at_table", "cash", "mobile_money", "card"])
    .default("pay_at_table"),
  items: z
    .array(
      z.object({
        item_id: z.string().uuid(),
        quantity: z.number().int().min(1).max(50),
        selected_option_ids: z
          .array(
            z.object({
              group_id: z.string(),
              option_id: z.string(),
            })
          )
          .default([]),
        notes: z.string().trim().max(250).optional().default(""),
      })
    )
    .min(1, "Cart cannot be empty")
    .max(50),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = orderSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid order request" },
      { status: 400 }
    );
  }

  const d = parsed.data;

  // Demo fallback mode when Supabase is not configured yet
  if (!isSupabaseConfigured()) {
    const venue = DEMO_VENUES[d.restaurant_slug];
    if (!venue) {
      return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    }
    const table = venue.tables.find(
      (t) => t.qr_token === d.table_token && t.is_active
    );
    if (!table) {
      return NextResponse.json(
        { error: "Invalid or expired table QR token" },
        { status: 403 }
      );
    }

    const existing = getDemoOrderByIdempotency(
      venue.restaurant.id,
      d.idempotency_key
    );
    if (existing) {
      return NextResponse.json({
        order: existing,
        session_token: existing.session_id,
        idempotentReplay: true,
      });
    }

    const rate = checkRateLimit(`order:${table.id}`, {
      maxRequests: 5,
      windowMs: 120_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many orders placed. Please wait ${rate.retryAfterSeconds}s.`,
        },
        { status: 429 }
      );
    }

    try {
      const totals = computeServerOrderTotals(
        venue.items,
        d.items,
        venue.restaurant.tax_rate,
        venue.restaurant.service_charge_rate
      );
      const sessionId = d.session_token || `demo-sess-${table.id}`;
      const orderId = crypto.randomUUID();
      const orderNumber = `#${String(Math.floor(100 + Math.random() * 899))}`;
      const orderItems: OrderItem[] = totals.lines.map((l) => ({
        id: crypto.randomUUID(),
        restaurant_id: venue.restaurant.id,
        order_id: orderId,
        ...l,
      }));

      const order: Order = {
        id: orderId,
        restaurant_id: venue.restaurant.id,
        table_id: table.id,
        session_id: sessionId,
        order_number: orderNumber,
        idempotency_key: d.idempotency_key,
        status: "new",
        subtotal: totals.subtotal,
        tax_amount: totals.tax_amount,
        service_charge_amount: totals.service_charge_amount,
        total_amount: totals.total_amount,
        currency: venue.restaurant.currency,
        customer_notes: d.customer_notes || null,
        payment_method: d.payment_method,
        payment_status: "unpaid",
        external_payment_ref: null,
        created_at: new Date().toISOString(),
        accepted_at: null,
        ready_at: null,
        served_at: null,
        completed_at: null,
        table: {
          id: table.id,
          table_number: table.table_number,
          label: table.label,
          zone: table.zone,
        },
        items: orderItems,
      };

      addDemoOrder(order);
      return NextResponse.json(
        { order, session_token: sessionId },
        { status: 201 }
      );
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Order calculation error" },
        { status: 400 }
      );
    }
  }

  // Production Supabase Path
  const admin = createAdminSupabaseClient();

  const { data: restaurant } = await admin
    .from("restaurants")
    .select("*")
    .eq("slug", d.restaurant_slug)
    .eq("is_active", true)
    .maybeSingle();

  if (!restaurant || restaurant.subscription_status === "suspended") {
    return NextResponse.json(
      { error: "Restaurant is unavailable" },
      { status: 404 }
    );
  }

  const { data: table } = await admin
    .from("tables")
    .select("id, table_number, label, zone, is_active")
    .eq("restaurant_id", restaurant.id)
    .eq("qr_token", d.table_token)
    .eq("is_active", true)
    .maybeSingle();

  if (!table) {
    return NextResponse.json(
      { error: "Invalid or expired table QR token" },
      { status: 403 }
    );
  }

  // Idempotency check
  const { data: existingOrder } = await admin
    .from("orders")
    .select("*, items:order_items(*), session:table_sessions(session_token)")
    .eq("restaurant_id", restaurant.id)
    .eq("idempotency_key", d.idempotency_key)
    .maybeSingle();

  if (existingOrder) {
    const sess = Array.isArray(existingOrder.session)
      ? existingOrder.session[0]
      : existingOrder.session;
    return NextResponse.json({
      order: existingOrder,
      session_token: sess?.session_token ?? d.session_token ?? null,
      idempotentReplay: true,
    });
  }

  // Rate limit per table
  const rate = checkRateLimit(`order:${table.id}`, {
    maxRequests: 5,
    windowMs: 120_000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Please wait ${rate.retryAfterSeconds}s before placing another order.`,
      },
      { status: 429 }
    );
  }

  // Resolve or create table session
  let sessionId: string | null = null;
  let sessionToken = d.session_token || null;

  if (sessionToken) {
    const { data: existingSession } = await admin
      .from("table_sessions")
      .select("id, session_token")
      .eq("restaurant_id", restaurant.id)
      .eq("table_id", table.id)
      .eq("session_token", sessionToken)
      .eq("status", "active")
      .maybeSingle();
    if (existingSession) {
      sessionId = existingSession.id;
    }
  }

  if (!sessionId) {
    const { data: createdSession, error: sessError } = await admin
      .from("table_sessions")
      .insert({
        restaurant_id: restaurant.id,
        table_id: table.id,
        status: "active",
      })
      .select("id, session_token")
      .single();

    if (sessError || !createdSession) {
      return NextResponse.json(
        { error: "Could not initialize table session" },
        { status: 500 }
      );
    }
    sessionId = createdSession.id;
    sessionToken = createdSession.session_token;
  }

  // Fetch authoritative items from DB for server-side pricing
  const itemIds = [...new Set(d.items.map((i) => i.item_id))];
  const { data: dbItems, error: itemsError } = await admin
    .from("items")
    .select("*")
    .eq("restaurant_id", restaurant.id)
    .in("id", itemIds);

  if (itemsError || !dbItems) {
    return NextResponse.json(
      { error: "Failed to verify menu items" },
      { status: 500 }
    );
  }

  let totals;
  try {
    totals = computeServerOrderTotals(
      dbItems as MenuItem[],
      d.items,
      Number(restaurant.tax_rate),
      Number(restaurant.service_charge_rate)
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid order items" },
      { status: 400 }
    );
  }

  // Generate sequential daily order number
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const { count: todayCount } = await admin
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("restaurant_id", restaurant.id)
    .gte("created_at", startOfDay.toISOString());

  const orderNumber = `#${String((todayCount ?? 0) + 1).padStart(3, "0")}`;

  const orderId = crypto.randomUUID();
  const paymentAdapter = getPaymentAdapter(d.payment_method);
  const paymentIntent = await paymentAdapter.createIntent({
    orderId,
    amount: totals.total_amount,
    currency: restaurant.currency,
    method: d.payment_method,
    restaurantId: restaurant.id,
  });

  const { data: insertedOrder, error: orderErr } = await admin
    .from("orders")
    .insert({
      id: orderId,
      restaurant_id: restaurant.id,
      table_id: table.id,
      session_id: sessionId,
      order_number: orderNumber,
      idempotency_key: d.idempotency_key,
      status: "new",
      subtotal: totals.subtotal,
      tax_amount: totals.tax_amount,
      service_charge_amount: totals.service_charge_amount,
      total_amount: totals.total_amount,
      currency: restaurant.currency,
      customer_notes: d.customer_notes || null,
      payment_method: d.payment_method,
      payment_status: paymentIntent.paymentStatus,
      external_payment_ref: paymentIntent.externalReference,
    })
    .select("*")
    .single();

  if (orderErr || !insertedOrder) {
    return NextResponse.json(
      { error: orderErr?.message ?? "Failed to create order" },
      { status: 500 }
    );
  }

  const { data: insertedLines } = await admin
    .from("order_items")
    .insert(
      totals.lines.map((l) => ({
        restaurant_id: restaurant.id,
        order_id: orderId,
        ...l,
      }))
    )
    .select("*");

  // Optional Telegram notification hook (non-blocking)
  if (
    restaurant.notification_prefs?.telegram_enabled &&
    restaurant.telegram_chat_id &&
    process.env.TELEGRAM_BOT_TOKEN
  ) {
    const summaryLines = totals.lines
      .map((l) => `• ${l.quantity}x ${l.item_name_snapshot.en}`)
      .join("\n");
    const text = `🍽️ New Order ${orderNumber} — Table ${table.table_number}\n${summaryLines}\nTotal: ${restaurant.currency} ${totals.total_amount.toFixed(2)}`;
    fetch(
      `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: restaurant.telegram_chat_id,
          text,
        }),
      }
    ).catch(() => {});
  }

  return NextResponse.json(
    {
      order: {
        ...insertedOrder,
        table,
        items: insertedLines ?? [],
      },
      session_token: sessionToken,
    },
    { status: 201 }
  );
}
