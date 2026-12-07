import { requireRestaurantAccess } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { OrderHistoryClient } from "@/components/admin/history/order-history-client";
import type { Order } from "@/types/database";

export default async function AdminHistoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { restaurant } = await requireRestaurantAccess(slug);

  const admin = createAdminSupabaseClient();
  const { data: orders } = await admin
    .from("orders")
    .select(
      "*, table:tables(id, table_number, label, zone), items:order_items(*)"
    )
    .eq("restaurant_id", restaurant.id)
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <OrderHistoryClient
      slug={slug}
      currency={restaurant.currency}
      orders={(orders ?? []) as Order[]}
    />
  );
}
