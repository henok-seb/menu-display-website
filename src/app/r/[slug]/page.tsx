import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { loadMenuBundleBySlug } from "@/lib/data/menu";
import { getLocalizedText } from "@/lib/utils";
import { CustomerMenuClient } from "@/components/customer/customer-menu-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const bundle = await loadMenuBundleBySlug(slug);
  if (!bundle) {
    return { title: "Restaurant Not Found" };
  }

  const description = getLocalizedText(bundle.restaurant.description_i18n, "en");
  return {
    title: `${bundle.restaurant.name} — Digital Menu`,
    description: description || `Browse menu and order from your table at ${bundle.restaurant.name}.`,
    openGraph: {
      title: `${bundle.restaurant.name} — Digital QR Menu`,
      description:
        description || `Scan, customize, and order directly from your table.`,
      images: bundle.restaurant.logo_url ? [bundle.restaurant.logo_url] : [],
      type: "website",
    },
  };
}

export default async function CustomerRestaurantMenuPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { slug } = await params;
  const { t } = await searchParams;
  const tableToken = typeof t === "string" ? t : null;

  const [bundle, locale] = await Promise.all([
    loadMenuBundleBySlug(slug, { tableToken }),
    getLocale(),
  ]);

  if (!bundle) {
    notFound();
  }

  return (
    <CustomerMenuClient
      bundle={bundle}
      initialLocale={locale}
      tableToken={tableToken}
    />
  );
}
