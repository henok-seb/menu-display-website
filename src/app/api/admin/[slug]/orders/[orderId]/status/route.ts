import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";

const statusUpdateSchema = z.object({
  status: z
    .enum([
      "new",
      "accepted",
      "preparing",
      "ready",
      "served",
      "completed",
      "cancelled",
    ])
    .optional(),
  payment_status: z.enum(["unpaid", "pending", "paid", "refunded"]).optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string; orderId: string }> }
) {
  const { slug, orderId } = await params;
  const auth = await authorizeRestaurantApi(slug);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = statusUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status update" }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.status) updates.status = parsed.data.status;
  if (parsed.data.payment_status) updates.payment_status = parsed.data.payment_status;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  const { data, error } = await auth.admin
    .from("orders")
    .update(updates)
    .eq("id", orderId)
    .eq("restaurant_id", auth.restaurant.id)
    .select(
      "*, table:tables(id, table_number, label, zone), items:order_items(*)"
    )
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ order: data });
}
