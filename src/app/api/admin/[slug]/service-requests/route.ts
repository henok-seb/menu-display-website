import { NextResponse } from "next/server";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.admin
    .from("service_requests")
    .select("*, table:tables(id, table_number, label, zone)")
    .eq("restaurant_id", auth.restaurant.id)
    .neq("status", "resolved")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ serviceRequests: data ?? [] });
}
