"use client";

import * as React from "react";
import Image from "next/image";
import { Heart, Minus, Plus, Star } from "lucide-react";
import { formatCurrency, getLocalizedText } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { NutritionBadges } from "@/components/customer/nutrition-badges";
import { AllergenBadge } from "@/components/customer/allergen-icon";
import type { MenuItem } from "@/types/database";

interface MenuItemCardProps {
  item: MenuItem;
  currency: string;
  locale: string;
  isFavorite: boolean;
  cartQuantity: number;
  onToggleFavorite: (itemId: string) => void;
  onQuickAdd: (item: MenuItem) => void;
  onDecrement: (item: MenuItem) => void;
  onOpenDetail: (item: MenuItem) => void;
}

export function MenuItemCard({
  item,
  currency,
  locale,
  isFavorite,
  cartQuantity,
  onToggleFavorite,
  onQuickAdd,
  onDecrement,
  onOpenDetail,
}: MenuItemCardProps) {
  const galleryRef = React.useRef<HTMLDivElement>(null);
  const [activeSlide, setActiveSlide] = React.useState(0);

  const images =
    item.images && item.images.length > 0
      ? item.images.slice(0, 2)
      : [
          {
            id: "fallback-0",
            url: "/seed/chechebsa-1.svg",
            blur_data_url: null,
            sort_order: 0 as const,
          },
        ];

  const name = getLocalizedText(item.name_i18n, locale);
  const description = getLocalizedText(item.description_i18n, locale);
  const hasRequiredModifiers = item.modifiers?.some((m) => m.required) ?? false;

  function handleGalleryScroll() {
    const el = galleryRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    setActiveSlide(idx);
  }

  function scrollToSlide(idx: number) {
    const el = galleryRef.current;
    if (!el) return;
    el.scrollTo({ left: idx * el.clientWidth, behavior: "smooth" });
  }

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all duration-200 hover:shadow-md ${
        item.is_sold_out ? "opacity-75" : ""
      }`}
    >
      {/* 2-Image Swipeable Gallery */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
        <div
          ref={galleryRef}
          onScroll={handleGalleryScroll}
          className="flex h-full w-full snap-x snap-mandatory overflow-x-auto no-scrollbar scroll-smooth"
        >
          {images.map((img, idx) => (
            <button
              key={img.id ?? idx}
              type="button"
              onClick={() => onOpenDetail(item)}
              className="relative h-full w-full shrink-0 snap-center focus:outline-none"
              aria-label={`View details for ${name}`}
            >
              <Image
                src={img.url}
                alt={`${name} photo ${idx + 1}`}
                fill
                sizes="(max-width: 640px) 100vw, 420px"
                loading="lazy"
                placeholder={img.blur_data_url ? "blur" : "empty"}
                blurDataURL={img.blur_data_url ?? undefined}
                className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </button>
          ))}
        </div>

        {/* Status Ribbons */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {item.is_sold_out && (
            <Badge variant="danger" className="shadow-xs">
              {locale === "am" ? "አልቋል" : "Sold Out"}
            </Badge>
          )}
          {!item.is_sold_out && item.is_popular && (
            <Badge variant="warning" className="bg-amber-500 text-white shadow-xs">
              {locale === "am" ? "ተወዳጅ" : "Popular"}
            </Badge>
          )}
          {!item.is_sold_out && item.is_chef_special && (
            <Badge className="shadow-xs">
              {locale === "am" ? "የሼፍ ልዩ" : "Chef's Special"}
            </Badge>
          )}
          {!item.is_sold_out && item.is_new && (
            <Badge variant="success" className="bg-emerald-600 text-white shadow-xs">
              {locale === "am" ? "አዲስ" : "New"}
            </Badge>
          )}
        </div>

        {/* Favorite Heart Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(item.id);
          }}
          aria-label={isFavorite ? `Remove ${name} from favorites` : `Favorite ${name}`}
          className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-xs transition-transform active:scale-90 hover:bg-black/60"
        >
          <Heart
            className={`h-4 w-4 ${
              isFavorite ? "fill-rose-500 text-rose-500" : "text-white"
            }`}
          />
        </button>

        {/* Gallery Dots */}
        {images.length > 1 && (
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/40 px-2 py-1 backdrop-blur-xs">
            {images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Show photo ${idx + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  scrollToSlide(idx);
                }}
                className={`h-1.5 rounded-full transition-all ${
                  activeSlide === idx ? "w-4 bg-white" : "w-1.5 bg-white/55"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between p-4 gap-3">
        <button
          type="button"
          onClick={() => onOpenDetail(item)}
          className="text-left space-y-1.5 focus:outline-none"
        >
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-bold leading-snug tracking-tight">
              {name}
            </h3>
            {item.avg_rating != null && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {item.avg_rating}
              </span>
            )}
          </div>

          {description && (
            <p className="line-clamp-2 text-xs text-muted-foreground leading-relaxed">
              {description}
            </p>
          )}
        </button>

        {/* Nutrition, Dietary Tags & Allergens */}
        <div className="space-y-2">
          <NutritionBadges nutrition={item.nutrition} />

          {(Boolean(item.tags?.length) || Boolean(item.allergens?.length)) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {item.tags?.map((tag) => (
                <span
                  key={tag.id}
                  className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                  style={{ backgroundColor: tag.color }}
                >
                  {getLocalizedText(tag.name_i18n, locale)}
                </span>
              ))}
              {item.allergens?.map((allergen) => (
                <AllergenBadge
                  key={allergen.id}
                  allergen={allergen}
                  locale={locale}
                  compact
                />
              ))}
            </div>
          )}
        </div>

        {/* Price + Thumb-friendly Add / Quantity Control */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/60">
          <span className="text-base font-extrabold tabular-nums">
            {formatCurrency(item.price, currency)}
          </span>

          {item.is_sold_out ? (
            <span className="text-xs font-semibold text-red-600 dark:text-red-400">
              {locale === "am" ? "አልቋል" : "Unavailable"}
            </span>
          ) : cartQuantity > 0 && !hasRequiredModifiers ? (
            <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-muted p-1">
              <button
                type="button"
                aria-label={`Decrease quantity of ${name}`}
                onClick={() => onDecrement(item)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-card shadow-xs hover:bg-background active:scale-95"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-5 text-center text-sm font-bold tabular-nums">
                {cartQuantity}
              </span>
              <button
                type="button"
                aria-label={`Increase quantity of ${name}`}
                onClick={() => onQuickAdd(item)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand-primary)] text-[var(--brand-foreground)] shadow-xs active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() =>
                hasRequiredModifiers || (item.modifiers?.length ?? 0) > 0
                  ? onOpenDetail(item)
                  : onQuickAdd(item)
              }
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 text-xs font-bold text-[var(--brand-foreground)] shadow-xs transition-transform active:scale-95 hover:opacity-92 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {hasRequiredModifiers
                ? locale === "am"
                  ? "ምረጥ"
                  : "Customize"
                : locale === "am"
                  ? "ጨምር"
                  : "Add"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
