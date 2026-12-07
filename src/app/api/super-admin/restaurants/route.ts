import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { z } from "zod";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { ALL_DEFAULT_CATEGORIES } from "@/lib/constants/default-categories";
import { slugify } from "@/lib/utils";

const createTenantSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/).optional(),
  brand_color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#0F766E"),
  currency: z.string().trim().min(3).max(6).default("ETB"),
  subscription_status: z
    .enum(["trial", "active", "past_due", "suspended"])
    .default("active"),
  owner_email: z.string().email().optional().or(z.literal("")),
  initial_tables: z.number().int().min(0).max(50).default(4),
});

async function requireSuperAdminApi() {
  if (!isSupabaseConfigured()) {
    return { ok: false as const, res: NextResponse.json({ error: "Supabase not configured" }, { status: 503 }) };
  }
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false as const, res: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  const admin = createAdminSupabaseClient();
  const { data: adminRow } = await admin
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!adminRow) {
    return { ok: false as const, res: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { ok: true as const, admin };
}

export async function GET() {
  const guard = await requireSuperAdminApi();
  if (!guard.ok) return guard.res;

  const { data, error } = await guard.admin
    .from("restaurants")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ restaurants: data ?? [] });
}

export async function POST(req: Request) {
  const guard = await requireSuperAdminApi();
  if (!guard.ok) return guard.res;

  const body = await req.json().catch(() => null);
  const parsed = createTenantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid tenant payload" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const slug = d.slug || slugify(d.name);

  const { data: restaurant, error } = await guard.admin
    .from("restaurants")
    .insert({
      name: d.name,
      slug,
      brand_color: d.brand_color,
      currency: d.currency.toUpperCase(),
      subscription_status: d.subscription_status,
      is_active: true,
    })
    .select("*")
    .single();

  if (error || !restaurant) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to create venue" },
      { status: 400 }
    );
  }

  // Seed default 19 categories
  await guard.admin.from("categories").insert(
    ALL_DEFAULT_CATEGORIES.map((c) => ({
      restaurant_id: restaurant.id,
      menu_type: c.menu_type,
      slug: c.slug,
      name_i18n: c.name_i18n,
      sort_order: c.sort_order,
      is_visible: true,
    }))
  );

  // Seed initial tables
  if (d.initial_tables > 0) {
    const tables = Array.from({ length: d.initial_tables }).map((_, idx) => ({
      restaurant_id: restaurant.id,
      table_number: String(idx + 1).padStart(2, "0"),
      zone: "Main Floor",
      capacity: 4,
      qr_token: crypto.randomBytes(24).toString("hex"),
      is_active: true,
    }));
    await guard.admin.from("tables").insert(tables);
  }

  // Optionally assign owner by email
  if (d.owner_email) {
    const { data: userList } = await guard.admin.auth.admin.listUsers();
    let ownerId = userList?.users.find(
      (u) => u.email?.toLowerCase() === d.owner_email?.toLowerCase()
    )?.id;

    if (!ownerId) {
      const { data: createdOwner } = await guard.admin.auth.admin.createUser({
        email: d.owner_email,
        password: crypto.randomUUID(),
        email_confirm: true,
      });
      ownerId = createdOwner.user?.id;
    }

    if (ownerId) {
      await guard.admin.from("restaurant_members").insert({
        restaurant_id: restaurant.id,
        user_id: ownerId,
        role: "owner",
        display_name: `${d.name} Owner`,
        is_active: true,
      });
    }
  }

  return NextResponse.json({ restaurant }, { status: 201 });
}
