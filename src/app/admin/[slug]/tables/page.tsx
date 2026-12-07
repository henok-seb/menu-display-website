import { requireRestaurantAccess } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { TablesQrClient } from "@/components/admin/tables/tables-qr-client";
import type { TableRecord } from "@/types/database";

export default async function AdminTablesPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { restaurant } = await requireRestaurantAccess(slug, ["owner", "manager"]);

  const admin = createAdminSupabaseClient();
  const { data: tables } = await admin
    .from("tables")
    .select("*")
    .eq("restaurant_id", restaurant.id)
    .order("table_number", { ascending: true });

  return (
    <TablesQrClient
      restaurant={restaurant}
      initialTables={(tables ?? []) as TableRecord[]}
    />
  );
}
