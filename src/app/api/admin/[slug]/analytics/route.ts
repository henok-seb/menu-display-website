import { NextResponse } from "next/server";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";
import { computeRestaurantAnalytics } from "@/lib/analytics/compute-analytics";
import type { Order, Review } from "@/types/database";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug, ["owner", "manager"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  let ordQuery = auth.admin
    .from("orders")
    .select(
      "*, table:tables(id, table_number, label, zone), items:order_items(*)"
    )
    .eq("restaurant_id", auth.restaurant.id)
    .order("created_at", { ascending: false });

  let revQuery = auth.admin
    .from("reviews")
    .select("*")
    .eq("restaurant_id", auth.restaurant.id);

  if (from) {
    ordQuery = ordQuery.gte("created_at", `${from}T00:00:00.000Z`);
    revQuery = revQuery.gte("created_at", `${from}T00:00:00.000Z`);
  }
  if (to) {
    ordQuery = ordQuery.lte("created_at", `${to}T23:59:59.999Z`);
    revQuery = revQuery.lte("created_at", `${to}T23:59:59.999Z`);
  }

  const [{ data: orders }, { data: reviews }] = await Promise.all([
    ordQuery,
    revQuery,
  ]);

  const summary = computeRestaurantAnalytics(
    (orders ?? []) as Order[],
    (reviews ?? []) as Review[]
  );

  return NextResponse.json({ summary });
}
