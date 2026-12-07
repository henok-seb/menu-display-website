"use client";

import * as React from "react";
import { ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { cropAndCompressImage } from "@/lib/image-crop-compress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import type {
  Allergen,
  Category,
  ItemModifierGroup,
  MenuItem,
  NutritionInfo,
  Tag,
} from "@/types/database";

interface ItemEditorDialogProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  slug: string;
  currency: string;
  categories: Category[];
  allItems: MenuItem[];
  allergens: Allergen[];
  tags: Tag[];
  editingItem: MenuItem | null;
  defaultCategoryId?: string;
}

interface ImageSlot {
  storage_path: string;
  url: string;
  blur_data_url: string | null;
  sort_order: 0 | 1;
}

export function ItemEditorDialog({
  open,
  onClose,
  onSaved,
  slug,
  currency,
  categories,
  allItems,
  allergens,
  tags: initialTags,
  editingItem,
  defaultCategoryId,
}: ItemEditorDialogProps) {
  const [tags, setTags] = React.useState<Tag[]>(initialTags);
  const [categoryId, setCategoryId] = React.useState(
    editingItem?.category_id ?? defaultCategoryId ?? categories[0]?.id ?? ""
  );
  const [nameEn, setNameEn] = React.useState(editingItem?.name_i18n.en ?? "");
  const [nameAm, setNameAm] = React.useState(editingItem?.name_i18n.am ?? "");
  const [descEn, setDescEn] = React.useState(editingItem?.description_i18n.en ?? "");
  const [descAm, setDescAm] = React.useState(editingItem?.description_i18n.am ?? "");
  const [price, setPrice] = React.useState(
    editingItem ? String(editingItem.price) : "0"
  );

  const [isAvailable, setIsAvailable] = React.useState(editingItem?.is_available ?? true);
  const [isSoldOut, setIsSoldOut] = React.useState(editingItem?.is_sold_out ?? false);
  const [isPopular, setIsPopular] = React.useState(editingItem?.is_popular ?? false);
  const [isChefSpecial, setIsChefSpecial] = React.useState(
    editingItem?.is_chef_special ?? false
  );
  const [isNew, setIsNew] = React.useState(editingItem?.is_new ?? false);

  const [images, setImages] = React.useState<ImageSlot[]>(
    (editingItem?.images ?? []).slice(0, 2).map((img, i) => ({
      storage_path: img.storage_path,
      url: img.url,
      blur_data_url: img.blur_data_url,
      sort_order: i as 0 | 1,
    }))
  );
  const [cropZoom, setCropZoom] = React.useState(1);
  const [uploadingSlot, setUploadingSlot] = React.useState<number | null>(null);

  const selectedCat = categories.find((c) => c.id === categoryId);
  const itemKind = selectedCat?.menu_type ?? "food";

  const existingNut = editingItem?.nutrition;
  const [carbLevel, setCarbLevel] = React.useState<NutritionInfo["carb_level"]>(
    existingNut?.carb_level ?? "med"
  );
  const [fatLevel, setFatLevel] = React.useState<NutritionInfo["fat_level"]>(
    existingNut?.fat_level ?? "med"
  );
  const [proteinLevel, setProteinLevel] = React.useState<
    NutritionInfo["protein_level"]
  >(existingNut?.protein_level ?? "med");
  const [calories, setCalories] = React.useState(
    existingNut?.calories != null ? String(existingNut.calories) : ""
  );
  const [spiceLevel, setSpiceLevel] = React.useState(
    existingNut?.spice_level ?? 0
  );
  const [prepTime, setPrepTime] = React.useState(
    existingNut?.prep_time_mins != null ? String(existingNut.prep_time_mins) : "12"
  );

  const [drinkType, setDrinkType] = React.useState<NutritionInfo["drink_type"]>(
    existingNut?.drink_type ?? "hot"
  );
  const [sugarLevel, setSugarLevel] = React.useState<NutritionInfo["sugar_level"]>(
    existingNut?.sugar_level ?? "low"
  );
  const [caffeineLevel, setCaffeineLevel] = React.useState<
    NutritionInfo["caffeine_level"]
  >(existingNut?.caffeine_level ?? "none");
  const [abvPercent, setAbvPercent] = React.useState(
    existingNut?.abv_percent != null ? String(existingNut.abv_percent) : ""
  );

  const [selectedAllergens, setSelectedAllergens] = React.useState<string[]>(
    editingItem?.allergens?.map((a) => a.id) ?? []
  );
  const [selectedTags, setSelectedTags] = React.useState<string[]>(
    editingItem?.tags?.map((t) => t.id) ?? []
  );
  const [customTagEn, setCustomTagEn] = React.useState("");
  const [creatingTag, setCreatingTag] = React.useState(false);

  const [modifiers, setModifiers] = React.useState<ItemModifierGroup[]>(
    editingItem?.modifiers ?? []
  );
  const [pairingIds, setPairingIds] = React.useState<string[]>(
    editingItem?.pairing_item_ids ?? []
  );

  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (!open) return null;

  async function handleImagePick(slotIndex: 0 | 1, file: File | undefined) {
    if (!file) return;
    setError(null);
    setUploadingSlot(slotIndex);
    try {
      const processed = await cropAndCompressImage(file, {
        aspectRatio: 4 / 3,
        maxWidth: 960,
        quality: 0.82,
        zoom: cropZoom,
      });

      const webpFile = new File([processed.blob], `item-${slotIndex}.webp`, {
        type: "image/webp",
      });

      const formData = new FormData();
      formData.append("file", webpFile);
      formData.append("bucket", "menu-images");

      const res = await fetch(`/api/admin/${slug}/upload`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Upload failed");
      }

      setImages((prev) => {
        const next = prev.filter((img) => img.sort_order !== slotIndex);
        next.push({
          storage_path: data.storage_path,
          url: data.url,
          blur_data_url: processed.blurDataUrl,
          sort_order: slotIndex,
        });
        return next.sort((a, b) => a.sort_order - b.sort_order);
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image processing failed");
    } finally {
      setUploadingSlot(null);
    }
  }

  function removeImage(slotIndex: 0 | 1) {
    setImages((prev) => prev.filter((img) => img.sort_order !== slotIndex));
  }

  function toggleId(list: string[], id: string, setter: (v: string[]) => void) {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  async function handleCreateCustomTag() {
    if (!customTagEn.trim()) return;
    setCreatingTag(true);
    try {
      const code = customTagEn
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const res = await fetch(`/api/admin/${slug}/tags`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          name_i18n: { en: customTagEn.trim(), am: "" },
          color: "#0F766E",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create tag");
      setTags((prev) => [...prev, data.tag]);
      setSelectedTags((prev) => [...prev, data.tag.id]);
      setCustomTagEn("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add custom tag");
    } finally {
      setCreatingTag(false);
    }
  }

  function addModifierGroup() {
    setModifiers((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name_i18n: { en: "Extras", am: "" },
        required: false,
        max_select: 2,
        options: [
          {
            id: crypto.randomUUID(),
            name_i18n: { en: "Extra Cheese", am: "" },
            price_delta: 50,
          },
        ],
      },
    ]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const payload = {
        category_id: categoryId,
        name_i18n: { en: nameEn.trim(), am: nameAm.trim() },
        description_i18n: { en: descEn.trim(), am: descAm.trim() },
        price: Number.parseFloat(price) || 0,
        is_available: isAvailable,
        is_sold_out: isSoldOut,
        is_popular: isPopular,
        is_chef_special: isChefSpecial,
        is_new: isNew,
        modifiers,
        pairing_item_ids: pairingIds,
        images: images.map((img, i) => ({
          ...img,
          sort_order: i as 0 | 1,
        })),
        nutrition:
          itemKind === "food"
            ? {
                item_kind: "food" as const,
                carb_level: carbLevel,
                fat_level: fatLevel,
                protein_level: proteinLevel,
                calories: calories ? Number.parseInt(calories, 10) : null,
                spice_level: spiceLevel,
                prep_time_mins: prepTime ? Number.parseInt(prepTime, 10) : null,
              }
            : {
                item_kind: "drink" as const,
                drink_type: drinkType,
                sugar_level: sugarLevel,
                caffeine_level: caffeineLevel,
                abv_percent:
                  drinkType === "hard_alcoholic" && abvPercent
                    ? Number.parseFloat(abvPercent)
                    : null,
                calories: calories ? Number.parseInt(calories, 10) : null,
                prep_time_mins: prepTime ? Number.parseInt(prepTime, 10) : null,
              },
        allergen_ids: selectedAllergens,
        tag_ids: selectedTags,
      };

      const url = editingItem
        ? `/api/admin/${slug}/items/${editingItem.id}`
        : `/api/admin/${slug}/items`;
      const method = editingItem ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to save item");
      }

      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save item");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-6">
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col rounded-2xl border border-border bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-lg font-bold">
            {editingItem ? "Edit Menu Item" : "Create Menu Item"}
          </h2>
          <Button type="button" variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-6">
          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Basic Info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="flex h-11 w-full rounded-xl border border-input bg-card px-3 text-sm"
                required
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    [{cat.menu_type.toUpperCase()}] {cat.name_i18n.en}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label>Price ({currency})</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Name (English)</Label>
              <Input
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g. Shekla Beef Tibs"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Name (Amharic / አማርኛ)</Label>
              <Input
                value={nameAm}
                onChange={(e) => setNameAm(e.target.value)}
                placeholder="ለምሳሌ፡ ሸክላ ጥብስ"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Short Description (English)</Label>
              <textarea
                rows={2}
                value={descEn}
                onChange={(e) => setDescEn(e.target.value)}
                className="w-full rounded-xl border border-input bg-card px-3.5 py-2 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Short Description (Amharic)</Label>
              <textarea
                rows={2}
                value={descAm}
                onChange={(e) => setDescAm(e.target.value)}
                className="w-full rounded-xl border border-input bg-card px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {/* Status Toggles */}
          <div className="flex flex-wrap gap-3">
            {[
              { label: "Visible on Menu", val: isAvailable, set: setIsAvailable },
              { label: "Sold Out", val: isSoldOut, set: setIsSoldOut },
              { label: "Popular", val: isPopular, set: setIsPopular },
              { label: "Chef's Special", val: isChefSpecial, set: setIsChefSpecial },
              { label: "New", val: isNew, set: setIsNew },
            ].map((toggle) => (
              <label
                key={toggle.label}
                className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-medium cursor-pointer hover:bg-muted/60"
              >
                <input
                  type="checkbox"
                  checked={toggle.val}
                  onChange={(e) => toggle.set(e.target.checked)}
                  className="h-4 w-4 accent-[var(--brand-primary)]"
                />
                {toggle.label}
              </label>
            ))}
          </div>

          {/* 2-Image Crop & Compress Uploader */}
          <div className="space-y-3 rounded-2xl border border-border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">Item Photos (2 Swipeable Images)</h3>
                <p className="text-xs text-muted-foreground">
                  Auto-cropped to 4:3, resized, and compressed to WebP before upload.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span>Crop Zoom:</span>
                <input
                  type="range"
                  min="1"
                  max="2"
                  step="0.1"
                  value={cropZoom}
                  onChange={(e) => setCropZoom(Number(e.target.value))}
                />
                <span>{cropZoom.toFixed(1)}x</span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {([0, 1] as const).map((slot) => {
                const img = images.find((x) => x.sort_order === slot);
                return (
                  <div
                    key={slot}
                    className="relative flex aspect-[4/3] flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-muted/40"
                  >
                    {img ? (
                      <>
                        <img
                          src={img.url}
                          alt={`Slot ${slot + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(slot)}
                          className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white hover:bg-black"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                        <span className="absolute bottom-2 left-2 rounded-md bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white">
                          Photo {slot + 1}
                        </span>
                      </>
                    ) : (
                      <label className="flex cursor-pointer flex-col items-center gap-1.5 p-4 text-center text-xs text-muted-foreground hover:text-foreground">
                        {uploadingSlot === slot ? (
                          <Loader2 className="h-6 w-6 animate-spin" />
                        ) : (
                          <ImagePlus className="h-6 w-6" />
                        )}
                        <span className="font-medium">
                          {uploadingSlot === slot
                            ? "Compressing & Uploading..."
                            : `Upload Photo ${slot + 1}`}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) =>
                            handleImagePick(slot, e.target.files?.[0])
                          }
                        />
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Nutrition & Details */}
          <div className="space-y-3 rounded-2xl border border-border p-4">
            <h3 className="text-sm font-bold">
              {itemKind === "food" ? "Food Nutrition & Prep" : "Drink Profile"}
            </h3>

            {itemKind === "food" ? (
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <Label className="text-xs">Carbohydrate</Label>
                  <select
                    value={carbLevel ?? "med"}
                    onChange={(e) =>
                      setCarbLevel(e.target.value as NutritionInfo["carb_level"])
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="med">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <Label className="text-xs">Fat</Label>
                  <select
                    value={fatLevel ?? "med"}
                    onChange={(e) =>
                      setFatLevel(e.target.value as NutritionInfo["fat_level"])
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="med">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <Label className="text-xs">Protein</Label>
                  <select
                    value={proteinLevel ?? "med"}
                    onChange={(e) =>
                      setProteinLevel(e.target.value as NutritionInfo["protein_level"])
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="med">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <Label className="text-xs">Calories (kcal)</Label>
                  <Input
                    type="number"
                    min="0"
                    className="mt-1 h-10"
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-xs">Spice Level (0-3)</Label>
                  <select
                    value={spiceLevel}
                    onChange={(e) => setSpiceLevel(Number(e.target.value))}
                    className="mt-1 h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
                  >
                    <option value={0}>0 · Not Spicy</option>
                    <option value={1}>1 · Mild</option>
                    <option value={2}>2 · Medium</option>
                    <option value={3}>3 · Hot</option>
                  </select>
                </div>
                <div>
                  <Label className="text-xs">Prep Time (mins)</Label>
                  <Input
                    type="number"
                    min="0"
                    className="mt-1 h-10"
                    value={prepTime}
                    onChange={(e) => setPrepTime(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <Label className="text-xs">Drink Type</Label>
                  <select
                    value={drinkType ?? "hot"}
                    onChange={(e) =>
                      setDrinkType(e.target.value as NutritionInfo["drink_type"])
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
                  >
                    <option value="hot">Hot</option>
                    <option value="cold">Cold</option>
                    <option value="soft">Soft</option>
                    <option value="hard_alcoholic">Hard / Alcoholic</option>
                  </select>
                </div>
                <div>
                  <Label className="text-xs">Sugar Level</Label>
                  <select
                    value={sugarLevel ?? "low"}
                    onChange={(e) =>
                      setSugarLevel(e.target.value as NutritionInfo["sugar_level"])
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="med">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <Label className="text-xs">Caffeine Level</Label>
                  <select
                    value={caffeineLevel ?? "none"}
                    onChange={(e) =>
                      setCaffeineLevel(
                        e.target.value as NutritionInfo["caffeine_level"]
                      )
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-input bg-card px-3 text-sm"
                  >
                    <option value="none">None</option>
                    <option value="low">Low</option>
                    <option value="med">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <Label className="text-xs">ABV % (if alcoholic)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    className="mt-1 h-10"
                    value={abvPercent}
                    onChange={(e) => setAbvPercent(e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Allergens & Tags */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 rounded-2xl border border-border p-4">
              <h3 className="text-sm font-bold">Allergens</h3>
              <div className="flex flex-wrap gap-1.5">
                {allergens.map((a) => {
                  const active = selectedAllergens.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() =>
                        toggleId(selectedAllergens, a.id, setSelectedAllergens)
                      }
                      className={`rounded-full px-2.5 py-1 text-xs font-medium border transition-colors ${
                        active
                          ? "border-red-500 bg-red-500/15 text-red-700 dark:text-red-300"
                          : "border-border text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {a.name_i18n.en}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 rounded-2xl border border-border p-4">
              <h3 className="text-sm font-bold">Dietary &amp; Custom Tags</h3>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((t) => {
                  const active = selectedTags.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleId(selectedTags, t.id, setSelectedTags)}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium border transition-colors ${
                        active
                          ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "border-border text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {t.name_i18n.en}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2 pt-2">
                <Input
                  placeholder="New custom tag (e.g. Keto)"
                  className="h-9 text-xs"
                  value={customTagEn}
                  onChange={(e) => setCustomTagEn(e.target.value)}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={handleCreateCustomTag}
                  disabled={creatingTag}
                >
                  Add
                </Button>
              </div>
            </div>
          </div>

          {/* Modifiers */}
          <div className="space-y-3 rounded-2xl border border-border p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Customization Groups (Sizes / Extras)</h3>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={addModifierGroup}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Group
              </Button>
            </div>

            {modifiers.map((group, gi) => (
              <div
                key={group.id}
                className="space-y-2 rounded-xl border border-border bg-muted/30 p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    className="h-9 flex-1 text-xs"
                    placeholder="Group name (e.g. Size)"
                    value={group.name_i18n.en}
                    onChange={(e) =>
                      setModifiers((prev) =>
                        prev.map((g, idx) =>
                          idx === gi
                            ? { ...g, name_i18n: { ...g.name_i18n, en: e.target.value } }
                            : g
                        )
                      )
                    }
                  />
                  <label className="text-xs flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={group.required}
                      onChange={(e) =>
                        setModifiers((prev) =>
                          prev.map((g, idx) =>
                            idx === gi ? { ...g, required: e.target.checked } : g
                          )
                        )
                      }
                    />
                    Required
                  </label>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setModifiers((prev) => prev.filter((_, idx) => idx !== gi))
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                </div>

                <div className="space-y-1.5 pl-2">
                  {group.options.map((opt, oi) => (
                    <div key={opt.id} className="flex items-center gap-2">
                      <Input
                        className="h-8 flex-1 text-xs"
                        placeholder="Option label"
                        value={opt.name_i18n.en}
                        onChange={(e) =>
                          setModifiers((prev) =>
                            prev.map((g, idx) =>
                              idx === gi
                                ? {
                                    ...g,
                                    options: g.options.map((o, oIdx) =>
                                      oIdx === oi
                                        ? {
                                            ...o,
                                            name_i18n: {
                                              ...o.name_i18n,
                                              en: e.target.value,
                                            },
                                          }
                                        : o
                                    ),
                                  }
                                : g
                            )
                          )
                        }
                      />
                      <Input
                        type="number"
                        min="0"
                        className="h-8 w-28 text-xs"
                        placeholder="+Price"
                        value={opt.price_delta}
                        onChange={(e) =>
                          setModifiers((prev) =>
                            prev.map((g, idx) =>
                              idx === gi
                                ? {
                                    ...g,
                                    options: g.options.map((o, oIdx) =>
                                      oIdx === oi
                                        ? {
                                            ...o,
                                            price_delta: Number(e.target.value) || 0,
                                          }
                                        : o
                                    ),
                                  }
                                : g
                            )
                          )
                        }
                      />
                    </div>
                  ))}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs"
                    onClick={() =>
                      setModifiers((prev) =>
                        prev.map((g, idx) =>
                          idx === gi
                            ? {
                                ...g,
                                options: [
                                  ...g.options,
                                  {
                                    id: crypto.randomUUID(),
                                    name_i18n: { en: "New Option", am: "" },
                                    price_delta: 0,
                                  },
                                ],
                              }
                            : g
                        )
                      )
                    }
                  >
                    + Add Option
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Pairings */}
          <div className="space-y-2 rounded-2xl border border-border p-4">
            <h3 className="text-sm font-bold">Recommended Pairings</h3>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
              {allItems
                .filter((i) => i.id !== editingItem?.id)
                .map((i) => {
                  const active = pairingIds.includes(i.id);
                  return (
                    <Badge
                      key={i.id}
                      variant={active ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => toggleId(pairingIds, i.id, setPairingIds)}
                    >
                      {i.name_i18n.en}
                    </Badge>
                  );
                })}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingItem ? "Save Changes" : "Create Item"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
