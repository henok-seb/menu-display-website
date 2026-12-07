import { NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import type { Restaurant, StaffRole } from "@/types/database";

export type ApiGuardSuccess = {
  ok: true;
  userId: string;
  role: StaffRole | "super_admin";
  restaurant: Restaurant;
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>;
  admin: ReturnType<typeof createAdminSupabaseClient>;
};

export type ApiGuardFailure = {
  ok: false;
  response: NextResponse;
};

export async function authorizeRestaurantApi(
  slug: string,
  allowedRoles: StaffRole[] = ["owner", "manager", "staff"]
): Promise<ApiGuardSuccess | ApiGuardFailure> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Supabase is not configured in .env.local." },
        { status: 503 }
      ),
    };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const admin = createAdminSupabaseClient();

  const { data: restaurant } = await admin
    .from("restaurants")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!restaurant) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Restaurant not found" }, { status: 404 }),
    };
  }

  const { data: platformAdmin } = await admin
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (platformAdmin) {
    return {
      ok: true,
      userId: user.id,
      role: "super_admin",
      restaurant: restaurant as Restaurant,
      supabase,
      admin,
    };
  }

  const { data: membership } = await admin
    .from("restaurant_members")
    .select("role, is_active")
    .eq("restaurant_id", restaurant.id)
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (!membership || !allowedRoles.includes(membership.role as StaffRole)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return {
    ok: true,
    userId: user.id,
    role: membership.role as StaffRole,
    restaurant: restaurant as Restaurant,
    supabase,
    admin,
  };
}
