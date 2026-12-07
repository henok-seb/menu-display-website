import { NextResponse } from "next/server";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const includeCompleted = searchParams.get("includeCompleted") === "true";

  let query = auth.admin
    .from("orders")
    .select(
      "*, table:tables(id, table_number, label, zone), items:order_items(*)"
    )
    .eq("restaurant_id", auth.restaurant.id)
    .order("created_at", { ascending: false })
    .limit(150);

  if (!includeCompleted) {
    query = query.neq("status", "cancelled");
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ orders: data ?? [] });
}
