import { NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { DEMO_VENUES } from "@/lib/data/demo-seed";
import { getDemoOrdersForSession } from "@/lib/orders/demo-order-store";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug");
  const tableToken = searchParams.get("table_token");
  const sessionToken = searchParams.get("session_token");

  if (!slug || !tableToken || !sessionToken) {
    return NextResponse.json({ orders: [] });
  }

  if (!isSupabaseConfigured()) {
    const venue = DEMO_VENUES[slug];
    if (!venue) return NextResponse.json({ orders: [] });
    return NextResponse.json({
      orders: getDemoOrdersForSession(venue.restaurant.id, sessionToken),
    });
  }

  const admin = createAdminSupabaseClient();
  const { data: restaurant } = await admin
    .from("restaurants")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (!restaurant) return NextResponse.json({ orders: [] });

  const { data: table } = await admin
    .from("tables")
    .select("id")
    .eq("restaurant_id", restaurant.id)
    .eq("qr_token", tableToken)
    .eq("is_active", true)
    .maybeSingle();

  if (!table) return NextResponse.json({ orders: [] });

  const { data: session } = await admin
    .from("table_sessions")
    .select("id")
    .eq("restaurant_id", restaurant.id)
    .eq("table_id", table.id)
    .eq("session_token", sessionToken)
    .maybeSingle();

  if (!session) return NextResponse.json({ orders: [] });

  const { data: orders } = await admin
    .from("orders")
    .select("*, items:order_items(*)")
    .eq("restaurant_id", restaurant.id)
    .eq("session_id", session.id)
    .order("created_at", { ascending: false });

  return NextResponse.json({ orders: orders ?? [] });
}
