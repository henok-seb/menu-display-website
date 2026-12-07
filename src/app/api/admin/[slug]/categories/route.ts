import { NextResponse } from "next/server";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";
import { categoryCreateSchema } from "@/lib/validations/menu";
import { slugify } from "@/lib/utils";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.admin
    .from("categories")
    .select("*")
    .eq("restaurant_id", auth.restaurant.id)
    .order("sort_order", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ categories: data });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug, ["owner", "manager"]);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = categoryCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid category data" },
      { status: 400 }
    );
  }

  const catSlug = parsed.data.slug || slugify(parsed.data.name_i18n.en);
  if (!catSlug) {
    return NextResponse.json(
      { error: "Could not derive category slug" },
      { status: 400 }
    );
  }

  let sortOrder = parsed.data.sort_order;
  if (sortOrder === undefined) {
    const { data: existing } = await auth.admin
      .from("categories")
      .select("sort_order")
      .eq("restaurant_id", auth.restaurant.id)
      .eq("menu_type", parsed.data.menu_type)
      .order("sort_order", { ascending: false })
      .limit(1);
    sortOrder = (existing?.[0]?.sort_order ?? 0) + 1;
  }

  const { data, error } = await auth.admin
    .from("categories")
    .insert({
      restaurant_id: auth.restaurant.id,
      menu_type: parsed.data.menu_type,
      slug: catSlug,
      name_i18n: parsed.data.name_i18n,
      sort_order: sortOrder,
      is_visible: parsed.data.is_visible,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ category: data }, { status: 201 });
}
