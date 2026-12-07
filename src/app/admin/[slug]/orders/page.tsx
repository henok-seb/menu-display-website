import { requireRestaurantAccess } from "@/lib/auth/session";
import { OrdersKanbanClient } from "@/components/admin/orders/orders-kanban-client";

export default async function AdminOrdersPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { restaurant } = await requireRestaurantAccess(slug);

  return <OrdersKanbanClient slug={slug} currency={restaurant.currency} />;
}
