import { requireRestaurantAccess } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { SettingsClient } from "@/components/admin/settings/settings-client";
import type { RestaurantMember } from "@/types/database";

export default async function AdminSettingsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { restaurant, role } = await requireRestaurantAccess(slug, [
    "owner",
    "manager",
  ]);

  const admin = createAdminSupabaseClient();
  const { data: members } = await admin
    .from("restaurant_members")
    .select("*")
    .eq("restaurant_id", restaurant.id)
    .order("created_at", { ascending: true });

  return (
    <SettingsClient
      restaurant={restaurant}
      initialMembers={(members ?? []) as RestaurantMember[]}
      currentUserRole={role}
    />
  );
}
