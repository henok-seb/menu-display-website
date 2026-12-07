import { requireRestaurantAccess } from "@/lib/auth/session";
import { loadMenuBundleBySlug } from "@/lib/data/menu";
import { MenuStudioClient } from "@/components/admin/menu/menu-studio-client";

export default async function AdminMenuPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { restaurant } = await requireRestaurantAccess(slug);
  const bundle = await loadMenuBundleBySlug(slug, { includeHidden: true });

  return (
    <MenuStudioClient
      slug={slug}
      currency={restaurant.currency}
      initialCategories={bundle?.categories ?? []}
      initialItems={bundle?.items ?? []}
      allergens={bundle?.allergens ?? []}
      tags={bundle?.tags ?? []}
    />
  );
}
