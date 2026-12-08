"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  BellRing,
  ChefHat,
  Globe,
  Receipt,
  Search,
  ShoppingBag,
  Sparkles,
  Utensils,
  Wine,
} from "lucide-react";
import { formatCurrency, getLocalizedText } from "@/lib/utils";
import { EMPTY_CART, useCartStore } from "@/store/cart-store";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { MenuItemCard } from "@/components/customer/menu-item-card";
import { ItemDetailSheet } from "@/components/customer/item-detail-sheet";
import { CartDrawer } from "@/components/customer/cart-drawer";
import { LiveOrderTracker } from "@/components/customer/live-order-tracker";
import type { LoadedMenuBundle } from "@/lib/data/menu";
import type { MenuItem, MenuType, Order, Review } from "@/types/database";

interface CustomerMenuClientProps {
  bundle: LoadedMenuBundle;
  initialLocale: string;
  tableToken: string | null;
}

export function CustomerMenuClient({
  bundle,
  initialLocale,
  tableToken,
}: CustomerMenuClientProps) {
  const router = useRouter();
  const { restaurant, detectedTable, categories, items: initialItems, tags } = bundle;

  const [locale, setLocale] = React.useState(initialLocale);
  const [menuType, setMenuType] = React.useState<MenuType>("food");
  const [search, setSearch] = React.useState("");
  const [activeTagId, setActiveTagId] = React.useState<string | null>(null);
  const [activeCategoryId, setActiveCategoryId] = React.useState<string | null>(null);

  const [items, setItems] = React.useState<MenuItem[]>(initialItems);
  const [reviews, setReviews] = React.useState<Review[]>(bundle.reviews);
  const [detailItem, setDetailItem] = React.useState<MenuItem | null>(null);
  const [favorites, setFavorites] = React.useState<string[]>([]);
  const [deviceToken, setDeviceToken] = React.useState("device-local");
  const [serviceToast, setServiceToast] = React.useState<string | null>(null);
  const [cartOpen, setCartOpen] = React.useState(false);
  const [trackerOpen, setTrackerOpen] = React.useState(false);
  const [sessionToken, setSessionToken] = React.useState<string | null>(null);
  const [sessionOrders, setSessionOrders] = React.useState<Order[]>([]);

  const cartLines =
    useCartStore((s) => s.itemsBySlug[restaurant.slug]) ?? EMPTY_CART;
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);

  React.useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  React.useEffect(() => {
    const storedFavs = localStorage.getItem(`bf_favs_${restaurant.slug}`);
    if (storedFavs) {
      try {
        setFavorites(JSON.parse(storedFavs));
      } catch {
        // ignore invalid storage
      }
    }
    let tok = localStorage.getItem("bf_device_token");
    if (!tok) {
      tok = crypto.randomUUID();
      localStorage.setItem("bf_device_token", tok);
    }
    setDeviceToken(tok);

    const savedSess = localStorage.getItem(`bf_session_${restaurant.slug}`);
    if (savedSess && tableToken) {
      setSessionToken(savedSess);
      fetch(
        `/api/orders/session?slug=${encodeURIComponent(restaurant.slug)}&table_token=${encodeURIComponent(tableToken)}&session_token=${encodeURIComponent(savedSess)}`
      )
        .then((r) => r.json())
        .then((data) => {
          if (Array.isArray(data.orders) && data.orders.length > 0) {
            setSessionOrders(data.orders);
          }
        })
        .catch(() => {});
    }

    const flushQueuedOrder = async () => {
      const queuedRaw = localStorage.getItem(`bf_queued_order_${restaurant.slug}`);
      if (!queuedRaw) return;
      try {
        const res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: queuedRaw,
        });
        const data = await res.json();
        if (res.ok && data.order) {
          localStorage.removeItem(`bf_queued_order_${restaurant.slug}`);
          setSessionToken(data.session_token);
          localStorage.setItem(`bf_session_${restaurant.slug}`, data.session_token);
          setSessionOrders((prev) => [data.order, ...prev]);
        }
      } catch {
        // still offline
      }
    };

    window.addEventListener("online", flushQueuedOrder);
    return () => window.removeEventListener("online", flushQueuedOrder);
  }, [restaurant.slug, tableToken]);

  const filteredCategories = React.useMemo(
    () =>
      categories
        .filter((c) => c.menu_type === menuType)
        .sort((a, b) => a.sort_order - b.sort_order),
    [categories, menuType]
  );

  const matchingItems = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (activeTagId && !item.tags?.some((t) => t.id === activeTagId)) {
        return false;
      }
      if (!q) return true;
      const en = item.name_i18n.en.toLowerCase();
      const am = (item.name_i18n.am ?? "").toLowerCase();
      const desc = item.description_i18n.en.toLowerCase();
      return en.includes(q) || am.includes(q) || desc.includes(q);
    });
  }, [items, search, activeTagId]);

  const popularItems = React.useMemo(() => {
    const catIds = new Set(filteredCategories.map((c) => c.id));
    return matchingItems.filter(
      (i) => catIds.has(i.category_id) && i.is_popular && !i.is_sold_out
    );
  }, [matchingItems, filteredCategories]);

  async function handleLocaleSwitch(nextLocale: string) {
    setLocale(nextLocale);
    await fetch("/api/locale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: nextLocale }),
    });
    router.refresh();
  }

  async function handleToggleFavorite(itemId: string) {
    const isLiked = !favorites.includes(itemId);
    const next = isLiked
      ? [...favorites, itemId]
      : favorites.filter((id) => id !== itemId);
    setFavorites(next);
    localStorage.setItem(`bf_favs_${restaurant.slug}`, JSON.stringify(next));

    await fetch("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        restaurant_id: restaurant.id,
        item_id: itemId,
        device_token: deviceToken,
        liked: isLiked,
      }),
    }).catch(() => {});
  }

  function getItemCartQty(itemId: string): number {
    return cartLines
      .filter((l) => l.itemId === itemId)
      .reduce((sum, l) => sum + l.quantity, 0);
  }

  function handleQuickAdd(item: MenuItem) {
    addItem({
      restaurantSlug: restaurant.slug,
      itemId: item.id,
      name_i18n: item.name_i18n,
      imageUrl: item.images?.[0]?.url ?? null,
      unitPrice: item.price,
      quantity: 1,
      selectedModifiers: [],
      notes: "",
    });
  }

  function handleDecrement(item: MenuItem) {
    const line = cartLines.find(
      (l) => l.itemId === item.id && l.selectedModifiers.length === 0
    );
    if (line) {
      updateQuantity(restaurant.slug, line.lineKey, -1);
    }
  }

  function scrollToCategory(catId: string) {
    setActiveCategoryId(catId);
    const el = document.getElementById(`cat-${catId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  async function handleQuickServiceRequest(type: "call_waiter" | "request_bill") {
    if (!detectedTable || !tableToken) {
      setServiceToast(
        locale === "am"
          ? "አስተናጋጅ ለመጥራት የጠረጴዛ QR ይቃኙ።"
          : "Scan a table QR code to call a waiter or request the bill."
      );
      setTimeout(() => setServiceToast(null), 3500);
      return;
    }

    try {
      const res = await fetch("/api/service-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_slug: restaurant.slug,
          table_token: tableToken,
          type,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setServiceToast(data.error ?? "Please wait before sending again.");
      } else {
        setServiceToast(
          type === "call_waiter"
            ? locale === "am"
              ? `አስተናጋጅ ወደ ጠረጴዛ ${detectedTable.table_number} ተጠርቷል።`
              : `Waiter notified for Table ${detectedTable.table_number}.`
            : locale === "am"
              ? `የሂሳብ ጥያቄ ለጠረጴዛ ${detectedTable.table_number} ተልኳል።`
              : `Bill requested for Table ${detectedTable.table_number}.`
        );
      }
    } catch {
      setServiceToast("Network error while notifying staff.");
    }
    setTimeout(() => setServiceToast(null), 3500);
  }

  const cartItemCount = cartLines.reduce((sum, l) => sum + l.quantity, 0);
  const cartSubtotal = cartLines.reduce(
    (sum, l) => sum + l.unitPrice * l.quantity,
    0
  );

  return (
    <div
      className="min-h-screen bg-background text-foreground pb-28"
      style={{ "--brand-primary": restaurant.brand_color } as React.CSSProperties}
    >
      {/* Top Restaurant Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto max-w-2xl px-4 py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {restaurant.logo_url && (
                <img
                  src={restaurant.logo_url}
                  alt={restaurant.name}
                  className="h-10 w-10 rounded-xl object-cover shrink-0 border border-border"
                />
              )}
              <div className="min-w-0">
                <h1 className="truncate text-base font-extrabold tracking-tight">
                  {restaurant.name}
                </h1>
                {detectedTable ? (
                  <p className="text-xs font-semibold text-[var(--brand-primary)]">
                    {locale === "am" ? "ጠረጴዛ" : "Table"} {detectedTable.table_number}
                    {detectedTable.label ? ` · ${detectedTable.label}` : ""}
                  </p>
                ) : (
                  <p className="text-[11px] text-muted-foreground truncate">
                    {locale === "am"
                      ? "ምናሌ ብቻ (ለማዘዝ QR ይቃኙ)"
                      : "Browse mode · Scan table QR to order"}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleLocaleSwitch(locale === "en" ? "am" : "en")}
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-card px-2.5 text-xs font-bold hover:bg-muted"
                aria-label="Switch language"
              >
                <Globe className="h-3.5 w-3.5" />
                {locale === "en" ? "አማ" : "EN"}
              </button>
              <ThemeToggle className="h-9 w-9" />
            </div>
          </div>

          {/* Waiter / Bill + Food / Drinks Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-border bg-muted p-0.5">
              <button
                type="button"
                onClick={() => {
                  setMenuType("food");
                  setActiveCategoryId(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  menuType === "food"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground"
                }`}
              >
                <Utensils className="h-3.5 w-3.5" />
                {locale === "am" ? "ምግቦች" : "Food"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuType("drink");
                  setActiveCategoryId(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  menuType === "drink"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground"
                }`}
              >
                <Wine className="h-3.5 w-3.5" />
                {locale === "am" ? "መጠጦች" : "Drinks"}
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleQuickServiceRequest("call_waiter")}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold hover:bg-muted active:scale-95"
              >
                <BellRing className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                <span className="hidden xs:inline">
                  {locale === "am" ? "አስተናጋጅ" : "Waiter"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickServiceRequest("request_bill")}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold hover:bg-muted active:scale-95"
              >
                <Receipt className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                <span className="hidden xs:inline">
                  {locale === "am" ? "ሂሳብ" : "Bill"}
                </span>
              </button>
            </div>
          </div>

          {/* Search & Dietary Filters */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={
                locale === "am" ? "ምግብ ወይም መጠጥ ይፈልጉ..." : "Search dishes, drinks, ingredients..."
              }
              className="h-9 pl-9 text-xs rounded-xl"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setActiveTagId(null)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
                activeTagId === null
                  ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white"
                  : "border-border bg-card text-muted-foreground"
              }`}
            >
              {locale === "am" ? "ሁሉም" : "All"}
            </button>
            {tags.map((t) => {
              const active = activeTagId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTagId(active ? null : t.id)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
                    active
                      ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white"
                      : "border-border bg-card text-muted-foreground"
                  }`}
                >
                  {getLocalizedText(t.name_i18n, locale)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sticky Horizontal Category Tabs */}
        {filteredCategories.length > 0 && (
          <nav
            aria-label="Menu categories"
            className="mx-auto max-w-2xl border-t border-border/60 px-4 py-2 flex gap-2 overflow-x-auto no-scrollbar"
          >
            {filteredCategories.map((cat) => {
              const active = (activeCategoryId ?? filteredCategories[0]?.id) === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => scrollToCategory(cat.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    active
                      ? "bg-foreground text-background"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {getLocalizedText(cat.name_i18n, locale)}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Service Request Toast */}
      {serviceToast && (
        <div
          role="status"
          className="fixed top-20 left-1/2 z-40 -translate-x-1/2 rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background shadow-lg"
        >
          {serviceToast}
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-2xl px-4 pt-5 space-y-8">
        {/* Popular Right Now Carousel */}
        {popularItems.length > 0 && !search.trim() && (
          <section className="space-y-3">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <h2 className="text-base font-extrabold tracking-tight">
                {locale === "am" ? "በአሁኑ ጊዜ ተወዳጅ" : "Popular right now"}
              </h2>
            </div>
            <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
              {popularItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDetailItem(item)}
                  className="w-56 shrink-0 snap-start overflow-hidden rounded-2xl border border-border bg-card text-left shadow-xs hover:shadow-md transition-shadow"
                >
                  <div className="relative aspect-[16/10] w-full bg-muted">
                    <img
                      src={item.images?.[0]?.url ?? "/seed/chechebsa-1.svg"}
                      alt={getLocalizedText(item.name_i18n, locale)}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-3 space-y-1">
                    <p className="truncate text-sm font-bold">
                      {getLocalizedText(item.name_i18n, locale)}
                    </p>
                    <p className="text-xs font-extrabold text-[var(--brand-primary)] tabular-nums">
                      {formatCurrency(item.price, restaurant.currency)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Category Sections */}
        {filteredCategories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            {locale === "am"
              ? "በዚህ ክፍል ምንም ምግብ የለም።"
              : "No items available in this section yet."}
          </div>
        ) : (
          filteredCategories.map((cat) => {
            const catItems = matchingItems.filter((i) => i.category_id === cat.id);
            if (catItems.length === 0) return null;

            return (
              <section
                key={cat.id}
                id={`cat-${cat.id}`}
                className="scroll-mt-44 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold tracking-tight">
                    {getLocalizedText(cat.name_i18n, locale)}
                  </h2>
                  <Badge variant="outline">{catItems.length}</Badge>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {catItems.map((item) => (
                    <MenuItemCard
                      key={item.id}
                      item={item}
                      currency={restaurant.currency}
                      locale={locale}
                      isFavorite={favorites.includes(item.id)}
                      cartQuantity={getItemCartQty(item.id)}
                      onToggleFavorite={handleToggleFavorite}
                      onQuickAdd={handleQuickAdd}
                      onDecrement={handleDecrement}
                      onOpenDetail={setDetailItem}
                    />
                  ))}
                </div>
              </section>
            );
          })
        )}

        {matchingItems.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center space-y-2">
            <p className="font-bold">No matching dishes found</p>
            <p className="text-xs text-muted-foreground">
              Try clearing your search or dietary filter.
            </p>
          </div>
        )}
      </main>

      {/* Sticky Bottom Cart & Order Tracker Bar */}
      {(cartItemCount > 0 || sessionOrders.length > 0) && (
        <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 flex gap-2">
          {sessionOrders.length > 0 && (
            <button
              type="button"
              onClick={() => setTrackerOpen(true)}
              className={`flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-3.5 text-xs font-bold shadow-xl transition-transform active:scale-[0.98] ${
                cartItemCount === 0 ? "w-full" : "shrink-0"
              }`}
            >
              <ChefHat className="h-4 w-4 text-[var(--brand-primary)]" />
              <span>
                {locale === "am" ? "ትዕዛዝ" : "Track"} ({sessionOrders.length})
              </span>
            </button>
          )}

          {cartItemCount > 0 && (
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex flex-1 items-center justify-between rounded-2xl bg-[var(--brand-primary)] px-5 py-3.5 text-[var(--brand-foreground)] shadow-xl transition-transform active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-white/20 px-2 text-xs font-extrabold tabular-nums">
                  {cartItemCount}
                </span>
                <span className="flex items-center gap-1.5 text-sm font-bold">
                  <ShoppingBag className="h-4 w-4" />
                  {locale === "am" ? "ትዕዛዝ ይመልከቱ" : "View Order"}
                </span>
              </div>
              <span className="text-sm font-extrabold tabular-nums">
                {formatCurrency(cartSubtotal, restaurant.currency)}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Cart & Checkout Drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        restaurant={restaurant}
        locale={locale}
        tableToken={tableToken}
        hasDetectedTable={Boolean(detectedTable)}
        sessionToken={sessionToken}
        onOrderSuccess={(order, nextSess) => {
          setSessionToken(nextSess);
          localStorage.setItem(`bf_session_${restaurant.slug}`, nextSess);
          setSessionOrders((prev) => [order, ...prev]);
          setTrackerOpen(true);
        }}
      />

      {/* Live Order Status Tracker */}
      <LiveOrderTracker
        open={trackerOpen}
        onClose={() => setTrackerOpen(false)}
        restaurantId={restaurant.id}
        restaurantSlug={restaurant.slug}
        currency={restaurant.currency}
        locale={locale}
        tableToken={tableToken}
        sessionToken={sessionToken}
        orders={sessionOrders}
        onOrdersChange={setSessionOrders}
      />

      {/* Item Detail Bottom Sheet */}
      <ItemDetailSheet
        item={detailItem}
        allItems={items}
        reviews={reviews}
        currency={restaurant.currency}
        locale={locale}
        isFavorite={detailItem ? favorites.includes(detailItem.id) : false}
        onClose={() => setDetailItem(null)}
        onToggleFavorite={handleToggleFavorite}
        onAddToCart={({ item, quantity, selectedModifiers, notes, unitPrice }) => {
          addItem({
            restaurantSlug: restaurant.slug,
            itemId: item.id,
            name_i18n: item.name_i18n,
            imageUrl: item.images?.[0]?.url ?? null,
            unitPrice,
            quantity,
            selectedModifiers,
            notes,
          });
        }}
        onSelectPairing={(pairing) => setDetailItem(pairing)}
        onReviewAdded={(rev) => setReviews((prev) => [rev, ...prev])}
      />
    </div>
  );
}
