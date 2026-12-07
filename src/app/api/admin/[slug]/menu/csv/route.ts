import { NextResponse } from "next/server";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";
import { loadMenuBundleBySlug } from "@/lib/data/menu";
import { parseCsvMenu, serializeMenuToCsv } from "@/lib/data/menu-csv";
import { slugify } from "@/lib/utils";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug);
  if (!auth.ok) return auth.response;

  const bundle = await loadMenuBundleBySlug(slug, { includeHidden: true });
  const csv = serializeMenuToCsv(
    bundle?.categories ?? [],
    bundle?.items ?? []
  );

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}-menu.csv"`,
    },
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
  const csvText = typeof body?.csv === "string" ? body.csv : "";
  if (!csvText) {
    return NextResponse.json({ error: "CSV text is required" }, { status: 400 });
  }

  let rows;
  try {
    rows = parseCsvMenu(csvText);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid CSV format" },
      { status: 400 }
    );
  }

  const { data: existingCats } = await auth.admin
    .from("categories")
    .select("id, slug")
    .eq("restaurant_id", auth.restaurant.id);

  const catIdBySlug = new Map(
    (existingCats ?? []).map((c) => [c.slug as string, c.id as string])
  );

  let createdItems = 0;
  for (const row of rows) {
    const catSlug = slugify(row.category_slug) || "imported-menu";
    let categoryId = catIdBySlug.get(catSlug);

    if (!categoryId) {
      const { data: createdCat } = await auth.admin
        .from("categories")
        .insert({
          restaurant_id: auth.restaurant.id,
          menu_type: row.menu_type,
          slug: catSlug,
          name_i18n: { en: row.category_name_en || row.category_slug },
          sort_order: catIdBySlug.size + 1,
          is_visible: true,
        })
        .select("id")
        .single();

      if (createdCat?.id) {
        categoryId = createdCat.id as string;
        catIdBySlug.set(catSlug, categoryId);
      }
    }

    if (!categoryId) continue;

    const { error } = await auth.admin.from("items").insert({
      restaurant_id: auth.restaurant.id,
      category_id: categoryId,
      name_i18n: { en: row.name_en, am: row.name_am },
      description_i18n: { en: row.description_en, am: row.description_am },
      price: row.price,
      is_available: true,
      is_sold_out: row.is_sold_out,
      is_popular: row.is_popular,
      is_chef_special: row.is_chef_special,
      is_new: row.is_new,
      sort_order: createdItems + 1,
    });

    if (!error) createdItems++;
  }

  return NextResponse.json({ ok: true, importedCount: createdItems });
}
