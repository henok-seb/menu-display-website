import { NextResponse } from "next/server";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";
import { itemUpdateSchema } from "@/lib/validations/menu";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  const { slug, id } = await params;

  // Staff can toggle availability/sold_out quickly; managers/owners can edit everything
  const body = await req.json().catch(() => null);
  const parsed = itemUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid item update" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const isQuickToggleOnly =
    Object.keys(d).every((k) => k === "is_sold_out" || k === "is_available");

  const auth = await authorizeRestaurantApi(
    slug,
    isQuickToggleOnly ? ["owner", "manager", "staff"] : ["owner", "manager"]
  );
  if (!auth.ok) return auth.response;

  const { images, nutrition, allergen_ids, tag_ids, ...itemFields } = d;

  if (Object.keys(itemFields).length > 0) {
    const { error: updateError } = await auth.admin
      .from("items")
      .update(itemFields)
      .eq("id", id)
      .eq("restaurant_id", auth.restaurant.id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 400 });
    }
  }

  if (images !== undefined) {
    await auth.admin
      .from("item_images")
      .delete()
      .eq("item_id", id)
      .eq("restaurant_id", auth.restaurant.id);

    if (images.length > 0) {
      await auth.admin.from("item_images").insert(
        images.slice(0, 2).map((img, idx) => ({
          restaurant_id: auth.restaurant.id,
          item_id: id,
          storage_path: img.storage_path,
          url: img.url,
          blur_data_url: img.blur_data_url ?? null,
          sort_order: idx as 0 | 1,
        }))
      );
    }
  }

  if (nutrition !== undefined) {
    if (nutrition === null) {
      await auth.admin.from("nutrition_info").delete().eq("item_id", id);
    } else {
      await auth.admin.from("nutrition_info").upsert({
        item_id: id,
        restaurant_id: auth.restaurant.id,
        ...nutrition,
      });
    }
  }

  if (allergen_ids !== undefined) {
    await auth.admin.from("item_allergens").delete().eq("item_id", id);
    if (allergen_ids.length > 0) {
      await auth.admin.from("item_allergens").insert(
        allergen_ids.map((allergen_id) => ({ item_id: id, allergen_id }))
      );
    }
  }

  if (tag_ids !== undefined) {
    await auth.admin.from("item_tags").delete().eq("item_id", id);
    if (tag_ids.length > 0) {
      await auth.admin.from("item_tags").insert(
        tag_ids.map((tag_id) => ({ item_id: id, tag_id }))
      );
    }
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  const { slug, id } = await params;
  const auth = await authorizeRestaurantApi(slug, ["owner", "manager"]);
  if (!auth.ok) return auth.response;

  const { error } = await auth.admin
    .from("items")
    .delete()
    .eq("id", id)
    .eq("restaurant_id", auth.restaurant.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
