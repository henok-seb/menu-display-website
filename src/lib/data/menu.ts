import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { DEMO_ALLERGENS, DEMO_TAGS, DEMO_VENUES } from "@/lib/data/demo-seed";
import type {
  Allergen,
  Category,
  ItemImage,
  MenuItem,
  NutritionInfo,
  Restaurant,
  Review,
  TableRecord,
  Tag,
} from "@/types/database";

export interface LoadedMenuBundle {
  restaurant: Restaurant;
  detectedTable: Pick<TableRecord, "id" | "table_number" | "label" | "zone"> | null;
  categories: Category[];
  items: MenuItem[];
  allergens: Allergen[];
  tags: Tag[];
  reviews: Review[];
  isDemoFallback: boolean;
}

export async function loadMenuBundleBySlug(
  slug: string,
  options: {
    tableToken?: string | null;
    includeHidden?: boolean;
  } = {}
): Promise<LoadedMenuBundle | null> {
  if (!isSupabaseConfigured()) {
    const demo = DEMO_VENUES[slug];
    if (!demo) return null;

    const detected = options.tableToken
      ? demo.tables.find(
          (t) => t.qr_token === options.tableToken && t.is_active
        ) ?? null
      : null;

    return {
      restaurant: demo.restaurant,
      detectedTable: detected
        ? {
            id: detected.id,
            table_number: detected.table_number,
            label: detected.label,
            zone: detected.zone,
          }
        : null,
      categories: demo.categories,
      items: demo.items,
      allergens: DEMO_ALLERGENS,
      tags: DEMO_TAGS,
      reviews: demo.reviews,
      isDemoFallback: true,
    };
  }

  const supabase = await createServerSupabaseClient();
  const { data: restaurant } = await supabase
    .from("restaurants")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!restaurant) return null;

  let detectedTable: LoadedMenuBundle["detectedTable"] = null;
  if (options.tableToken && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const admin = createAdminSupabaseClient();
      const { data: tableRow } = await admin
        .from("tables")
        .select("id, table_number, label, zone")
        .eq("restaurant_id", restaurant.id)
        .eq("qr_token", options.tableToken)
        .eq("is_active", true)
        .maybeSingle();
      if (tableRow) {
        detectedTable = tableRow;
      }
    } catch {
      // Service role key missing or invalid; degrade gracefully to browse mode.
    }
  }

  let catQuery = supabase
    .from("categories")
    .select("*")
    .eq("restaurant_id", restaurant.id)
    .order("sort_order", { ascending: true });

  if (!options.includeHidden) {
    catQuery = catQuery.eq("is_visible", true);
  }

  let itemQuery = supabase
    .from("items")
    .select("*")
    .eq("restaurant_id", restaurant.id)
    .order("sort_order", { ascending: true });

  if (!options.includeHidden) {
    itemQuery = itemQuery.eq("is_available", true);
  }

  const [
    { data: categories },
    { data: items },
    { data: images },
    { data: nutritions },
    { data: allergens },
    { data: itemAllergens },
    { data: tags },
    { data: itemTags },
    { data: reviews },
  ] = await Promise.all([
    catQuery,
    itemQuery,
    supabase
      .from("item_images")
      .select("*")
      .eq("restaurant_id", restaurant.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("nutrition_info")
      .select("*")
      .eq("restaurant_id", restaurant.id),
    supabase.from("allergens").select("*").order("code", { ascending: true }),
    supabase.from("item_allergens").select("item_id, allergen_id"),
    supabase
      .from("tags")
      .select("*")
      .or(`restaurant_id.is.null,restaurant_id.eq.${restaurant.id}`)
      .order("code", { ascending: true }),
    supabase.from("item_tags").select("item_id, tag_id"),
    supabase
      .from("reviews")
      .select("*")
      .eq("restaurant_id", restaurant.id)
      .eq("is_visible", true)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const allergenMap = new Map((allergens ?? []).map((a) => [a.id, a as Allergen]));
  const tagMap = new Map((tags ?? []).map((t) => [t.id, t as Tag]));

  const imagesByItem = new Map<string, ItemImage[]>();
  for (const img of images ?? []) {
    const arr = imagesByItem.get(img.item_id) ?? [];
    arr.push(img as ItemImage);
    imagesByItem.set(img.item_id, arr);
  }

  const nutritionByItem = new Map<string, NutritionInfo>();
  for (const nut of nutritions ?? []) {
    nutritionByItem.set(nut.item_id, nut as NutritionInfo);
  }

  const allergensByItem = new Map<string, Allergen[]>();
  for (const link of itemAllergens ?? []) {
    const a = allergenMap.get(link.allergen_id);
    if (!a) continue;
    const arr = allergensByItem.get(link.item_id) ?? [];
    arr.push(a);
    allergensByItem.set(link.item_id, arr);
  }

  const tagsByItem = new Map<string, Tag[]>();
  for (const link of itemTags ?? []) {
    const t = tagMap.get(link.tag_id);
    if (!t) continue;
    const arr = tagsByItem.get(link.item_id) ?? [];
    arr.push(t);
    tagsByItem.set(link.item_id, arr);
  }

  const ratingAgg = new Map<string, { sum: number; count: number }>();
  for (const rev of reviews ?? []) {
    if (!rev.item_id) continue;
    const cur = ratingAgg.get(rev.item_id) ?? { sum: 0, count: 0 };
    cur.sum += rev.rating;
    cur.count += 1;
    ratingAgg.set(rev.item_id, cur);
  }

  const hydratedItems: MenuItem[] = (items ?? []).map((raw) => {
    const stats = ratingAgg.get(raw.id);
    return {
      ...(raw as MenuItem),
      price: Number(raw.price),
      images: imagesByItem.get(raw.id) ?? [],
      nutrition: nutritionByItem.get(raw.id) ?? null,
      allergens: allergensByItem.get(raw.id) ?? [],
      tags: tagsByItem.get(raw.id) ?? [],
      avg_rating: stats ? Number((stats.sum / stats.count).toFixed(1)) : undefined,
      review_count: stats?.count ?? 0,
    };
  });

  return {
    restaurant: {
      ...(restaurant as Restaurant),
      tax_rate: Number(restaurant.tax_rate),
      service_charge_rate: Number(restaurant.service_charge_rate),
    },
    detectedTable,
    categories: (categories ?? []) as Category[],
    items: hydratedItems,
    allergens: (allergens ?? []) as Allergen[],
    tags: (tags ?? []) as Tag[],
    reviews: (reviews ?? []) as Review[],
    isDemoFallback: false,
  };
}
