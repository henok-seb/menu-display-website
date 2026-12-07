import { NextResponse } from "next/server";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";
import { ALL_DEFAULT_CATEGORIES } from "@/lib/constants/default-categories";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug, ["owner", "manager"]);
  if (!auth.ok) return auth.response;

  const rows = ALL_DEFAULT_CATEGORIES.map((c) => ({
    restaurant_id: auth.restaurant.id,
    menu_type: c.menu_type,
    slug: c.slug,
    name_i18n: c.name_i18n,
    sort_order: c.sort_order,
    is_visible: true,
  }));

  const { data, error } = await auth.admin
    .from("categories")
    .upsert(rows, { onConflict: "restaurant_id,slug", ignoreDuplicates: true })
    .select("*");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ seededCount: data?.length ?? 0, categories: data });
}
