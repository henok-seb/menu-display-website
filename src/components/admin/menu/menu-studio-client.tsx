"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Eye,
  EyeOff,
  FileSpreadsheet,
  GripVertical,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CategoryDialog } from "@/components/admin/menu/category-dialog";
import { ItemEditorDialog } from "@/components/admin/menu/item-editor-dialog";
import { CsvModal } from "@/components/admin/menu/csv-modal";
import type { Allergen, Category, MenuItem, MenuType, Tag } from "@/types/database";

interface MenuStudioClientProps {
  slug: string;
  currency: string;
  initialCategories: Category[];
  initialItems: MenuItem[];
  allergens: Allergen[];
  tags: Tag[];
}

function SortableItemRow({
  item,
  currency,
  onToggleSoldOut,
  onEdit,
  onDelete,
}: {
  item: MenuItem;
  currency: string;
  onToggleSoldOut: (item: MenuItem) => void;
  onEdit: (item: MenuItem) => void;
  onDelete: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const thumb = item.images?.[0]?.url ?? "/seed/chechebsa-1.svg";

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 transition-shadow hover:shadow-sm"
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <button
          type="button"
          className="cursor-grab touch-none text-muted-foreground hover:text-foreground"
          aria-label="Drag to reorder item"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </button>

        <img
          src={thumb}
          alt={item.name_i18n.en}
          className="h-12 w-16 rounded-lg object-cover shrink-0 border border-border"
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="font-semibold text-sm truncate">{item.name_i18n.en}</p>
            {item.is_popular && <Badge variant="warning">Popular</Badge>}
            {item.is_chef_special && <Badge variant="default">Chef&apos;s Special</Badge>}
            {item.is_new && <Badge variant="success">New</Badge>}
            {item.is_sold_out && <Badge variant="danger">Sold Out</Badge>}
          </div>
          <p className="text-xs text-muted-foreground truncate">
            {formatCurrency(item.price, currency)} · {item.images?.length ?? 0}/2 photos
            {item.name_i18n.am ? ` · ${item.name_i18n.am}` : ""}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <Button
          type="button"
          size="sm"
          variant={item.is_sold_out ? "destructive" : "outline"}
          onClick={() => onToggleSoldOut(item)}
        >
          {item.is_sold_out ? "Sold Out" : "In Stock"}
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label="Edit item"
          onClick={() => onEdit(item)}
        >
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label="Delete item"
          onClick={() => onDelete(item.id)}
        >
          <Trash2 className="h-4 w-4 text-red-500" />
        </Button>
      </div>
    </div>
  );
}

export function MenuStudioClient({
  slug,
  currency,
  initialCategories,
  initialItems,
  allergens,
  tags,
}: MenuStudioClientProps) {
  const router = useRouter();
  const [menuType, setMenuType] = React.useState<MenuType>("food");
  const [search, setSearch] = React.useState("");
  const [categories, setCategories] = React.useState<Category[]>(initialCategories);
  const [items, setItems] = React.useState<MenuItem[]>(initialItems);

  const [catDialogOpen, setCatDialogOpen] = React.useState(false);
  const [editingCategory, setEditingCategory] = React.useState<Category | null>(null);
  const [itemDialogOpen, setItemDialogOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<MenuItem | null>(null);
  const [defaultCatId, setDefaultCatId] = React.useState<string | undefined>();
  const [csvOpen, setCsvOpen] = React.useState(false);
  const [seeding, setSeeding] = React.useState(false);

  React.useEffect(() => {
    setCategories(initialCategories);
    setItems(initialItems);
  }, [initialCategories, initialItems]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const visibleCategories = categories
    .filter((c) => c.menu_type === menuType)
    .sort((a, b) => a.sort_order - b.sort_order);

  async function refreshData() {
    router.refresh();
  }

  async function handleSeedDefaults() {
    setSeeding(true);
    try {
      await fetch(`/api/admin/${slug}/categories/seed-defaults`, {
        method: "POST",
      });
      refreshData();
    } finally {
      setSeeding(false);
    }
  }

  async function handleToggleCategoryVisibility(cat: Category) {
    setCategories((prev) =>
      prev.map((c) => (c.id === cat.id ? { ...c, is_visible: !c.is_visible } : c))
    );
    await fetch(`/api/admin/${slug}/categories/${cat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_visible: !cat.is_visible }),
    });
  }

  async function handleDeleteCategory(id: string) {
    if (!confirm("Delete this category and all items inside it?")) return;
    setCategories((prev) => prev.filter((c) => c.id !== id));
    await fetch(`/api/admin/${slug}/categories/${id}`, { method: "DELETE" });
    refreshData();
  }

  async function handleToggleSoldOut(item: MenuItem) {
    const nextSoldOut = !item.is_sold_out;
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, is_sold_out: nextSoldOut } : i))
    );
    await fetch(`/api/admin/${slug}/items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_sold_out: nextSoldOut }),
    });
  }

  async function handleDeleteItem(id: string) {
    if (!confirm("Delete this menu item?")) return;
    setItems((prev) => prev.filter((i) => i.id !== id));
    await fetch(`/api/admin/${slug}/items/${id}`, { method: "DELETE" });
  }

  async function handleItemDragEnd(categoryId: string, event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const catItems = items
      .filter((i) => i.category_id === categoryId)
      .sort((a, b) => a.sort_order - b.sort_order);

    const oldIndex = catItems.findIndex((i) => i.id === active.id);
    const newIndex = catItems.findIndex((i) => i.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(catItems, oldIndex, newIndex).map((it, idx) => ({
      ...it,
      sort_order: idx + 1,
    }));

    setItems((prev) => [
      ...prev.filter((i) => i.category_id !== categoryId),
      ...reordered,
    ]);

    await fetch(`/api/admin/${slug}/items/reorder`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: reordered.map((i) => i.id) }),
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Menu Studio</h1>
          <p className="text-sm text-muted-foreground">
            Manage categories, 2-image item cards, nutrition badges, allergens, and
            live availability.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSeedDefaults}
            disabled={seeding}
          >
            <Sparkles className="h-4 w-4" />
            {seeding ? "Seeding..." : "Seed 19 Default Categories"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setCsvOpen(true)}
          >
            <FileSpreadsheet className="h-4 w-4" />
            CSV Import / Export
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setEditingCategory(null);
              setCatDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Category
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingItem(null);
              setDefaultCatId(visibleCategories[0]?.id);
              setItemDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Item
          </Button>
        </div>
      </div>

      {/* Food / Drinks Switch + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-border bg-muted p-1">
          {(["food", "drink"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setMenuType(t)}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold capitalize transition-colors ${
                menuType === t
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t === "food" ? "Food Menu" : "Drinks Menu"}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Filter items..."
            className="pl-9 h-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Categories & Items */}
      {visibleCategories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center space-y-3">
          <p className="font-semibold">No {menuType} categories yet</p>
          <p className="text-sm text-muted-foreground">
            Add a category manually or click &ldquo;Seed 19 Default Categories&rdquo;
            to populate standard Food &amp; Drink sections.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleCategories.map((cat) => {
            const catItems = items
              .filter((i) => i.category_id === cat.id)
              .filter((i) =>
                search.trim()
                  ? i.name_i18n.en.toLowerCase().includes(search.toLowerCase()) ||
                    (i.name_i18n.am ?? "").includes(search)
                  : true
              )
              .sort((a, b) => a.sort_order - b.sort_order);

            return (
              <section
                key={cat.id}
                className="rounded-2xl border border-border bg-card/60 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold">{cat.name_i18n.en}</h2>
                    {cat.name_i18n.am && (
                      <span className="text-xs text-muted-foreground">
                        ({cat.name_i18n.am})
                      </span>
                    )}
                    <Badge variant="outline">{catItems.length} items</Badge>
                    {!cat.is_visible && <Badge variant="warning">Hidden</Badge>}
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingItem(null);
                        setDefaultCatId(cat.id);
                        setItemDialogOpen(true);
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Item
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Toggle category visibility"
                      onClick={() => handleToggleCategoryVisibility(cat)}
                    >
                      {cat.is_visible ? (
                        <Eye className="h-4 w-4" />
                      ) : (
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                      )}
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Edit category"
                      onClick={() => {
                        setEditingCategory(cat);
                        setCatDialogOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Delete category"
                      onClick={() => handleDeleteCategory(cat.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>

                {catItems.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-2">
                    No matching items in this category.
                  </p>
                ) : (
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={(e) => handleItemDragEnd(cat.id, e)}
                  >
                    <SortableContext
                      items={catItems.map((i) => i.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="space-y-2">
                        {catItems.map((item) => (
                          <SortableItemRow
                            key={item.id}
                            item={item}
                            currency={currency}
                            onToggleSoldOut={handleToggleSoldOut}
                            onEdit={(it) => {
                              setEditingItem(it);
                              setItemDialogOpen(true);
                            }}
                            onDelete={handleDeleteItem}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                )}
              </section>
            );
          })}
        </div>
      )}

      {catDialogOpen && (
        <CategoryDialog
          open={catDialogOpen}
          onClose={() => setCatDialogOpen(false)}
          onSaved={refreshData}
          slug={slug}
          defaultMenuType={menuType}
          editingCategory={editingCategory}
        />
      )}

      {itemDialogOpen && (
        <ItemEditorDialog
          open={itemDialogOpen}
          onClose={() => setItemDialogOpen(false)}
          onSaved={refreshData}
          slug={slug}
          currency={currency}
          categories={categories}
          allItems={items}
          allergens={allergens}
          tags={tags}
          editingItem={editingItem}
          defaultCategoryId={defaultCatId}
        />
      )}

      {csvOpen && (
        <CsvModal
          open={csvOpen}
          onClose={() => setCsvOpen(false)}
          onImported={refreshData}
          slug={slug}
        />
      )}
    </div>
  );
}
