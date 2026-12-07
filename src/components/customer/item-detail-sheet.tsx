"use client";

import * as React from "react";
import Image from "next/image";
import { Heart, Loader2, Minus, Plus, Star, X } from "lucide-react";
import { formatCurrency, getLocalizedText } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NutritionBadges } from "@/components/customer/nutrition-badges";
import { AllergenBadge } from "@/components/customer/allergen-icon";
import type {
  MenuItem,
  Review,
  SelectedModifier,
} from "@/types/database";

interface ItemDetailSheetProps {
  item: MenuItem | null;
  allItems: MenuItem[];
  reviews: Review[];
  currency: string;
  locale: string;
  isFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: (itemId: string) => void;
  onAddToCart: (payload: {
    item: MenuItem;
    quantity: number;
    selectedModifiers: SelectedModifier[];
    notes: string;
    unitPrice: number;
  }) => void;
  onSelectPairing: (item: MenuItem) => void;
  onReviewAdded: (review: Review) => void;
}

export function ItemDetailSheet({
  item,
  allItems,
  reviews,
  currency,
  locale,
  isFavorite,
  onClose,
  onToggleFavorite,
  onAddToCart,
  onSelectPairing,
  onReviewAdded,
}: ItemDetailSheetProps) {
  const [quantity, setQuantity] = React.useState(1);
  const [notes, setNotes] = React.useState("");
  const [selectedByGroup, setSelectedByGroup] = React.useState<
    Record<string, string[]>
  >({});

  // Review form state
  const [rating, setRating] = React.useState(5);
  const [comment, setComment] = React.useState("");
  const [authorName, setAuthorName] = React.useState("");
  const [submittingReview, setSubmittingReview] = React.useState(false);

  React.useEffect(() => {
    if (!item) return;
    setQuantity(1);
    setNotes("");
    const defaults: Record<string, string[]> = {};
    for (const group of item.modifiers ?? []) {
      if (group.required && group.options.length > 0) {
        defaults[group.id] = [group.options[0].id];
      } else {
        defaults[group.id] = [];
      }
    }
    setSelectedByGroup(defaults);
  }, [item]);

  if (!item) return null;

  const images =
    item.images && item.images.length > 0
      ? item.images.slice(0, 2)
      : [{ id: "fb", url: "/seed/chechebsa-1.svg", blur_data_url: null, sort_order: 0 as const }];

  const name = getLocalizedText(item.name_i18n, locale);
  const description = getLocalizedText(item.description_i18n, locale);

  const selectedModifiers: SelectedModifier[] = [];
  for (const group of item.modifiers ?? []) {
    const pickedIds = selectedByGroup[group.id] ?? [];
    for (const opt of group.options) {
      if (pickedIds.includes(opt.id)) {
        selectedModifiers.push({
          group_id: group.id,
          group_name: group.name_i18n,
          option_id: opt.id,
          option_name: opt.name_i18n,
          price_delta: opt.price_delta,
        });
      }
    }
  }

  const modifiersDelta = selectedModifiers.reduce(
    (sum, m) => sum + m.price_delta,
    0
  );
  const unitPrice = item.price + modifiersDelta;
  const totalPrice = unitPrice * quantity;

  const pairings = (item.pairing_item_ids ?? [])
    .map((pid) => allItems.find((i) => i.id === pid && !i.is_sold_out))
    .filter((i): i is MenuItem => Boolean(i));

  const itemReviews = reviews.filter((r) => r.item_id === item.id);

  function toggleOption(groupId: string, optionId: string, maxSelect: number) {
    setSelectedByGroup((prev) => {
      const current = prev[groupId] ?? [];
      if (maxSelect === 1) {
        return { ...prev, [groupId]: [optionId] };
      }
      if (current.includes(optionId)) {
        return { ...prev, [groupId]: current.filter((x) => x !== optionId) };
      }
      if (current.length >= maxSelect) {
        return { ...prev, [groupId]: [...current.slice(1), optionId] };
      }
      return { ...prev, [groupId]: [...current, optionId] };
    });
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!item) return;
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: item.restaurant_id,
          item_id: item.id,
          rating,
          comment: comment.trim(),
          author_name: authorName.trim() || "Guest",
        }),
      });
      const data = await res.json();
      if (res.ok && data.review) {
        onReviewAdded(data.review);
        setComment("");
      }
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={name}
    >
      <div className="relative flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-3xl sm:rounded-3xl border border-border bg-card shadow-2xl overflow-hidden">
        {/* Top Floating Controls */}
        <div className="absolute right-3 top-3 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleFavorite(item.id)}
            aria-label="Toggle favorite"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-xs"
          >
            <Heart
              className={`h-4 w-4 ${
                isFavorite ? "fill-rose-500 text-rose-500" : "text-white"
              }`}
            />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close item details"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-xs"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Swipeable 2-Image Gallery */}
          <div className="flex aspect-[4/3] w-full snap-x snap-mandatory overflow-x-auto no-scrollbar bg-muted">
            {images.map((img, idx) => (
              <div key={img.id ?? idx} className="relative h-full w-full shrink-0 snap-center">
                <Image
                  src={img.url}
                  alt={`${name} gallery ${idx + 1}`}
                  fill
                  sizes="(max-width: 640px) 100vw, 512px"
                  className="object-cover"
                />
              </div>
            ))}
          </div>

          <div className="p-5 space-y-5">
            <div>
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-xl font-extrabold tracking-tight">{name}</h2>
                <span className="text-lg font-extrabold tabular-nums text-[var(--brand-primary)]">
                  {formatCurrency(item.price, currency)}
                </span>
              </div>
              {description && (
                <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
                  {description}
                </p>
              )}
            </div>

            {/* Nutrition & Allergens */}
            <div className="space-y-2.5 rounded-2xl bg-muted/50 p-3.5">
              <NutritionBadges nutrition={item.nutrition} detailed />
              {Boolean(item.allergens?.length) && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-semibold text-muted-foreground mr-1">
                    {locale === "am" ? "አለርጂ፡" : "Allergens:"}
                  </span>
                  {item.allergens?.map((a) => (
                    <AllergenBadge key={a.id} allergen={a} locale={locale} />
                  ))}
                </div>
              )}
            </div>

            {/* Modifiers */}
            {(item.modifiers ?? []).map((group) => {
              const picked = selectedByGroup[group.id] ?? [];
              return (
                <div key={group.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">
                      {getLocalizedText(group.name_i18n, locale)}
                    </h3>
                    <span className="text-[11px] text-muted-foreground">
                      {group.required
                        ? locale === "am"
                          ? "ግዴታ"
                          : "Required"
                        : `Max ${group.max_select}`}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {group.options.map((opt) => {
                      const active = picked.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            toggleOption(group.id, opt.id, group.max_select)
                          }
                          className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                            active
                              ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/10 font-semibold"
                              : "border-border bg-card hover:bg-muted/50"
                          }`}
                        >
                          <span>{getLocalizedText(opt.name_i18n, locale)}</span>
                          {opt.price_delta > 0 && (
                            <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                              +{formatCurrency(opt.price_delta, currency)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Special Instructions */}
            <div className="space-y-1.5">
              <label
                htmlFor="item-notes"
                className="text-sm font-bold block"
              >
                {locale === "am" ? "ልዩ ትዕዛዝ" : "Special Instructions"}
              </label>
              <Input
                id="item-notes"
                placeholder={
                  locale === "am"
                    ? "ለምሳሌ፡ ሽንኩርት አይጨመር..."
                    : "e.g. No onions, sauce on the side..."
                }
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            {/* Recommended With This */}
            {pairings.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold">
                  {locale === "am" ? "ከዚህ ጋር የሚሄድ" : "Recommended with this"}
                </h3>
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                  {pairings.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectPairing(p)}
                      className="flex w-44 shrink-0 items-center gap-2.5 rounded-xl border border-border bg-muted/40 p-2 text-left hover:bg-muted"
                    >
                      <img
                        src={p.images?.[0]?.url ?? "/seed/chechebsa-1.svg"}
                        alt={getLocalizedText(p.name_i18n, locale)}
                        className="h-11 w-11 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">
                          {getLocalizedText(p.name_i18n, locale)}
                        </p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {formatCurrency(p.price, currency)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Ratings & Reviews */}
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">
                  {locale === "am" ? "ግምገማዎች" : "Guest Reviews"} ({itemReviews.length})
                </h3>
                {item.avg_rating != null && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {item.avg_rating} / 5
                  </span>
                )}
              </div>

              {itemReviews.slice(0, 3).map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl border border-border bg-muted/30 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{rev.author_name || "Guest"}</span>
                    <span className="text-amber-500">
                      {"★".repeat(rev.rating)}
                    </span>
                  </div>
                  {rev.comment && (
                    <p className="text-muted-foreground">{rev.comment}</p>
                  )}
                </div>
              ))}

              <form onSubmit={handleReviewSubmit} className="space-y-2 rounded-xl border border-border p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">
                    {locale === "am" ? "ደረጃ ይስጡ" : "Leave a quick rating"}
                  </span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        aria-label={`Rate ${n} stars`}
                        className="p-0.5"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            n <= rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-muted-foreground"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Your name (optional)"
                    className="h-9 text-xs w-1/3"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                  />
                  <Input
                    placeholder="Short review..."
                    className="h-9 text-xs flex-1"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                  <Button
                    type="submit"
                    size="sm"
                    variant="secondary"
                    disabled={submittingReview}
                  >
                    {submittingReview ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      "Post"
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Sticky Bottom Add to Order Footer */}
        <div className="border-t border-border bg-card p-4 flex items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-muted p-1">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-card"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="min-w-6 text-center text-sm font-bold tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQuantity((q) => q + 1)}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-card"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <Button
            type="button"
            size="lg"
            className="flex-1 justify-between"
            disabled={item.is_sold_out}
            onClick={() => {
              onAddToCart({
                item,
                quantity,
                selectedModifiers,
                notes,
                unitPrice,
              });
              onClose();
            }}
          >
            <span>
              {item.is_sold_out
                ? locale === "am"
                  ? "አልቋል"
                  : "Sold Out"
                : locale === "am"
                  ? "ወደ ጋሪ ጨምር"
                  : "Add to Order"}
            </span>
            <span className="tabular-nums">
              {formatCurrency(totalPrice, currency)}
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}
