import { requireRestaurantAccess } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { computeRestaurantAnalytics } from "@/lib/analytics/compute-analytics";
import { AnalyticsClient } from "@/components/admin/analytics/analytics-client";
import type { Order, Review } from "@/types/database";

export default async function AdminAnalyticsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { restaurant } = await requireRestaurantAccess(slug, ["owner", "manager"]);

  const admin = createAdminSupabaseClient();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [{ data: orders }, { data: reviews }] = await Promise.all([
    admin
      .from("orders")
      .select("*, table:tables(id, table_number, label, zone), items:order_items(*)")
      .eq("restaurant_id", restaurant.id)
      .gte("created_at", thirtyDaysAgo.toISOString())
      .order("created_at", { ascending: false }),
    admin
      .from("reviews")
      .select("*")
      .eq("restaurant_id", restaurant.id)
      .gte("created_at", thirtyDaysAgo.toISOString()),
  ]);

  const initialSummary = computeRestaurantAnalytics(
    (orders ?? []) as Order[],
    (reviews ?? []) as Review[]
  );

  return (
    <AnalyticsClient
      slug={slug}
      currency={restaurant.currency}
      initialSummary={initialSummary}
    />
  );
}
