import { redirect } from "next/navigation";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import type { Restaurant, StaffRole } from "@/types/database";

export interface StaffMembership {
  id: string;
  restaurant_id: string;
  role: StaffRole;
  display_name: string;
  restaurant: Pick<
    Restaurant,
    "id" | "slug" | "name" | "logo_url" | "brand_color" | "currency" | "subscription_status"
  >;
}

export interface AuthContext {
  user: {
    id: string;
    email: string;
  };
  isPlatformAdmin: boolean;
  memberships: StaffMembership[];
}

export async function getAuthContext(): Promise<AuthContext | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  let dbClient = supabase;
  try {
    if (
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("your-service-role-key")
    ) {
      dbClient = createAdminSupabaseClient();
    }
  } catch {
    // Fall back to user-scoped client
  }

  const [{ data: adminRow }, { data: memberRows }] = await Promise.all([
    dbClient
      .from("platform_admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle(),
    dbClient
      .from("restaurant_members")
      .select(
        "id, restaurant_id, role, display_name, restaurant:restaurants(id, slug, name, logo_url, brand_color, currency, subscription_status)"
      )
      .eq("user_id", user.id)
      .eq("is_active", true),
  ]);

  const memberships: StaffMembership[] = (memberRows ?? [])
    .map((row) => {
      const rest = Array.isArray(row.restaurant)
        ? row.restaurant[0]
        : row.restaurant;
      if (!rest) return null;
      return {
        id: row.id as string,
        restaurant_id: row.restaurant_id as string,
        role: row.role as StaffRole,
        display_name: row.display_name as string,
        restaurant: rest as StaffMembership["restaurant"],
      };
    })
    .filter((m): m is StaffMembership => m !== null);

  return {
    user: {
      id: user.id,
      email: user.email ?? "",
    },
    isPlatformAdmin: Boolean(adminRow),
    memberships,
  };
}

export async function requireRestaurantAccess(
  slug: string,
  allowedRoles: StaffRole[] = ["owner", "manager", "staff"]
): Promise<{
  auth: AuthContext;
  restaurant: Restaurant;
  role: StaffRole | "super_admin";
}> {
  const auth = await getAuthContext();
  if (!auth) {
    redirect(`/login?next=/admin/${slug}`);
  }

  let dbClient = await createServerSupabaseClient();
  try {
    if (
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("your-service-role-key")
    ) {
      dbClient = createAdminSupabaseClient();
    }
  } catch {
    // Fall back to user-scoped client
  }

  const { data: restaurant } = await dbClient
    .from("restaurants")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!restaurant) {
    redirect("/admin");
  }

  if (auth.isPlatformAdmin) {
    return { auth, restaurant: restaurant as Restaurant, role: "super_admin" };
  }

  const membership = auth.memberships.find(
    (m) => m.restaurant_id === restaurant.id
  );

  if (!membership || !allowedRoles.includes(membership.role)) {
    redirect("/admin?error=forbidden");
  }

  return {
    auth,
    restaurant: restaurant as Restaurant,
    role: membership.role,
  };
}
