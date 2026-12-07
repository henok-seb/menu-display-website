import { NextResponse } from "next/server";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";
import { itemCreateSchema } from "@/lib/validations/menu";
import { loadMenuBundleBySlug } from "@/lib/data/menu";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug);
  if (!auth.ok) return auth.response;

  const bundle = await loadMenuBundleBySlug(slug, { includeHidden: true });
  return NextResponse.json({
    categories: bundle?.categories ?? [],
    items: bundle?.items ?? [],
    allergens: bundle?.allergens ?? [],
    tags: bundle?.tags ?? [],
  });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug, ["owner", "manager"]);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = itemCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid menu item payload" },
      { status: 400 }
    );
  }

  const d = parsed.data;

  // Verify category belongs to this restaurant
  const { data: category } = await auth.admin
    .from("categories")
    .select("id, menu_type")
    .eq("id", d.category_id)
    .eq("restaurant_id", auth.restaurant.id)
    .maybeSingle();

  if (!category) {
    return NextResponse.json(
      { error: "Category does not belong to this restaurant" },
      { status: 400 }
    );
  }

  let sortOrder = d.sort_order;
  if (sortOrder === undefined) {
    const { data: existing } = await auth.admin
      .from("items")
      .select("sort_order")
      .eq("restaurant_id", auth.restaurant.id)
      .eq("category_id", d.category_id)
      .order("sort_order", { ascending: false })
      .limit(1);
    sortOrder = (existing?.[0]?.sort_order ?? 0) + 1;
  }

  const { data: insertedItem, error: itemError } = await auth.admin
    .from("items")
    .insert({
      restaurant_id: auth.restaurant.id,
      category_id: d.category_id,
      name_i18n: d.name_i18n,
      description_i18n: d.description_i18n,
      price: d.price,
      is_available: d.is_available,
      is_sold_out: d.is_sold_out,
      is_popular: d.is_popular,
      is_chef_special: d.is_chef_special,
      is_new: d.is_new,
      sort_order: sortOrder,
      modifiers: d.modifiers,
      pairing_item_ids: d.pairing_item_ids,
    })
    .select("*")
    .single();

  if (itemError || !insertedItem) {
    return NextResponse.json(
      { error: itemError?.message ?? "Failed to create item" },
      { status: 400 }
    );
  }

  const itemId = insertedItem.id as string;

  if (d.images.length > 0) {
    await auth.admin.from("item_images").insert(
      d.images.slice(0, 2).map((img, idx) => ({
        restaurant_id: auth.restaurant.id,
        item_id: itemId,
        storage_path: img.storage_path,
        url: img.url,
        blur_data_url: img.blur_data_url ?? null,
        sort_order: idx as 0 | 1,
      }))
    );
  }

  if (d.nutrition) {
    await auth.admin.from("nutrition_info").upsert({
      item_id: itemId,
      restaurant_id: auth.restaurant.id,
      ...d.nutrition,
      item_kind: category.menu_type,
    });
  }

  if (d.allergen_ids.length > 0) {
    await auth.admin.from("item_allergens").insert(
      d.allergen_ids.map((allergen_id) => ({ item_id: itemId, allergen_id }))
    );
  }

  if (d.tag_ids.length > 0) {
    await auth.admin.from("item_tags").insert(
      d.tag_ids.map((tag_id) => ({ item_id: itemId, tag_id }))
    );
  }

  return NextResponse.json({ item: insertedItem }, { status: 201 });
}
