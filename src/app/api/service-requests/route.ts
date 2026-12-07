import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createAdminSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { DEMO_VENUES } from "@/lib/data/demo-seed";
import { checkRateLimit } from "@/lib/orders/rate-limit";
import { addDemoServiceRequest } from "@/lib/orders/demo-order-store";

const schema = z.object({
  restaurant_slug: z.string().min(1),
  table_token: z.string().min(8),
  type: z.enum(["call_waiter", "request_bill"]),
  note: z.string().trim().max(240).optional().default(""),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid service request" }, { status: 400 });
  }

  const d = parsed.data;

  if (!isSupabaseConfigured()) {
    const venue = DEMO_VENUES[d.restaurant_slug];
    const table = venue?.tables.find(
      (t) => t.qr_token === d.table_token && t.is_active
    );
    if (!venue || !table) {
      return NextResponse.json({ error: "Invalid table token" }, { status: 403 });
    }

    const rate = checkRateLimit(`srv:${table.id}:${d.type}`, {
      maxRequests: 1,
      windowMs: 20_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Already sent! Retry in ${rate.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const created = {
      id: crypto.randomUUID(),
      restaurant_id: venue.restaurant.id,
      table_id: table.id,
      session_id: null,
      type: d.type,
      status: "pending" as const,
      note: d.note || null,
      created_at: new Date().toISOString(),
      resolved_at: null,
      resolved_by: null,
    };
    addDemoServiceRequest(created);
    return NextResponse.json({ serviceRequest: created }, { status: 201 });
  }

  const admin = createAdminSupabaseClient();
  const { data: restaurant } = await admin
    .from("restaurants")
    .select("id")
    .eq("slug", d.restaurant_slug)
    .eq("is_active", true)
    .maybeSingle();

  if (!restaurant) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }

  const { data: table } = await admin
    .from("tables")
    .select("id")
    .eq("restaurant_id", restaurant.id)
    .eq("qr_token", d.table_token)
    .eq("is_active", true)
    .maybeSingle();

  if (!table) {
    return NextResponse.json({ error: "Invalid table token" }, { status: 403 });
  }

  const rate = checkRateLimit(`srv:${table.id}:${d.type}`, {
    maxRequests: 1,
    windowMs: 20_000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Already sent! Please wait ${rate.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const { data, error } = await admin
    .from("service_requests")
    .insert({
      restaurant_id: restaurant.id,
      table_id: table.id,
      type: d.type,
      status: "pending",
      note: d.note || null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ serviceRequest: data }, { status: 201 });
}
