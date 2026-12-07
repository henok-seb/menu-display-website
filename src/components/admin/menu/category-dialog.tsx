"use client";

import * as React from "react";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Category, MenuType } from "@/types/database";

interface CategoryDialogProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  slug: string;
  defaultMenuType: MenuType;
  editingCategory: Category | null;
}

export function CategoryDialog({
  open,
  onClose,
  onSaved,
  slug,
  defaultMenuType,
  editingCategory,
}: CategoryDialogProps) {
  const [menuType, setMenuType] = React.useState<MenuType>(
    editingCategory?.menu_type ?? defaultMenuType
  );
  const [nameEn, setNameEn] = React.useState(editingCategory?.name_i18n.en ?? "");
  const [nameAm, setNameAm] = React.useState(editingCategory?.name_i18n.am ?? "");
  const [isVisible, setIsVisible] = React.useState(
    editingCategory?.is_visible ?? true
  );
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const url = editingCategory
        ? `/api/admin/${slug}/categories/${editingCategory.id}`
        : `/api/admin/${slug}/categories`;
      const method = editingCategory ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          menu_type: menuType,
          name_i18n: { en: nameEn.trim(), am: nameAm.trim() },
          is_visible: isVisible,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save category");
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save category");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">
            {editingCategory ? "Edit Category" : "New Category"}
          </h2>
          <Button type="button" variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {error && (
          <div className="rounded-xl bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Section</Label>
            <select
              value={menuType}
              onChange={(e) => setMenuType(e.target.value as MenuType)}
              className="flex h-11 w-full rounded-xl border border-input bg-card px-3 text-sm"
            >
              <option value="food">Food</option>
              <option value="drink">Drinks</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Category Name (English)</Label>
            <Input
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="e.g. Grilled Specials"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Category Name (Amharic / አማርኛ)</Label>
            <Input
              value={nameAm}
              onChange={(e) => setNameAm(e.target.value)}
              placeholder="ለምሳሌ፡ ጥብስ"
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isVisible}
              onChange={(e) => setIsVisible(e.target.checked)}
              className="h-4 w-4 accent-[var(--brand-primary)]"
            />
            Visible to customers
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Category
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
