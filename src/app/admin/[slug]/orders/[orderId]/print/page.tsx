import { notFound } from "next/navigation";
import { requireRestaurantAccess } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { PrintTicketClient } from "@/components/admin/orders/print-ticket-client";
import type { Order } from "@/types/database";

export default async function PrintOrderPage({
  params,
}: {
  params: Promise<{ slug: string; orderId: string }>;
}) {
  const { slug, orderId } = await params;
  const { restaurant } = await requireRestaurantAccess(slug);

  const admin = createAdminSupabaseClient();
  const { data: order } = await admin
    .from("orders")
    .select(
      "*, table:tables(id, table_number, label, zone), items:order_items(*)"
    )
    .eq("id", orderId)
    .eq("restaurant_id", restaurant.id)
    .maybeSingle();

  if (!order) {
    notFound();
  }

  return (
    <PrintTicketClient
      slug={slug}
      restaurant={restaurant}
      order={order as Order}
    />
  );
}
