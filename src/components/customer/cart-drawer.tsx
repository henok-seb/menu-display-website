"use client";

import * as React from "react";
import { Loader2, Minus, Plus, Trash2, WifiOff, X } from "lucide-react";
import { formatCurrency, getLocalizedText } from "@/lib/utils";
import { EMPTY_CART, useCartStore } from "@/store/cart-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Order, PaymentMethod, Restaurant } from "@/types/database";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  restaurant: Restaurant;
  locale: string;
  tableToken: string | null;
  hasDetectedTable: boolean;
  sessionToken: string | null;
  onOrderSuccess: (order: Order, sessionToken: string) => void;
}

export function CartDrawer({
  open,
  onClose,
  restaurant,
  locale,
  tableToken,
  hasDetectedTable,
  sessionToken,
  onOrderSuccess,
}: CartDrawerProps) {
  const lines =
    useCartStore((s) => s.itemsBySlug[restaurant.slug]) ?? EMPTY_CART;
  const customerNotes =
    useCartStore((s) => s.customerNotesBySlug[restaurant.slug]) ?? "";
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeLine = useCartStore((s) => s.removeLine);
  const setCustomerNotes = useCartStore((s) => s.setCustomerNotes);
  const clearCart = useCartStore((s) => s.clearCart);

  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>(
    restaurant.allow_pay_at_table ? "pay_at_table" : "cash"
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [queuedOffline, setQueuedOffline] = React.useState(false);
  const idempotencyKeyRef = React.useRef<string>("");

  React.useEffect(() => {
    idempotencyKeyRef.current = crypto.randomUUID();
  }, [lines.length]);

  if (!open) return null;

  const subtotal = lines.reduce(
    (sum, l) => sum + l.unitPrice * l.quantity,
    0
  );
  const taxAmount = Math.round(subtotal * restaurant.tax_rate * 100) / 100;
  const serviceAmount =
    Math.round(subtotal * restaurant.service_charge_rate * 100) / 100;
  const total = Math.round((subtotal + taxAmount + serviceAmount) * 100) / 100;

  async function handlePlaceOrder() {
    if (submitting || lines.length === 0) return;

    if (!hasDetectedTable || !tableToken) {
      setError(
        locale === "am"
          ? "እባክዎ ለማዘዝ በጠረጴዛው ላይ ያለውን QR ይቃኙ።"
          : "Please scan the QR code on your table to place an order."
      );
      return;
    }

    setError(null);
    setSubmitting(true);

    const payload = {
      restaurant_slug: restaurant.slug,
      table_token: tableToken,
      session_token: sessionToken,
      idempotency_key: idempotencyKeyRef.current || crypto.randomUUID(),
      customer_notes: customerNotes.trim(),
      payment_method: paymentMethod,
      items: lines.map((l) => ({
        item_id: l.itemId,
        quantity: l.quantity,
        selected_option_ids: l.selectedModifiers.map((m) => ({
          group_id: m.group_id,
          option_id: m.option_id,
        })),
        notes: l.notes,
      })),
    };

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not place order.");
        return;
      }

      clearCart(restaurant.slug);
      idempotencyKeyRef.current = crypto.randomUUID();
      onOrderSuccess(data.order, data.session_token);
      onClose();
    } catch {
      // Queue offline for auto-retry when connection returns
      localStorage.setItem(
        `bf_queued_order_${restaurant.slug}`,
        JSON.stringify(payload)
      );
      setQueuedOffline(true);
      setError(
        locale === "am"
          ? "ኢንተርኔት ተቋርጧል። ግንኙነቱ ሲመለስ ትዕዛዝዎ በራስ-ሰር ይላካል።"
          : "Connection lost. Order queued safely and will retry automatically when back online."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Your Order Cart"
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-3xl sm:rounded-3xl border border-border bg-card shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-lg font-extrabold tracking-tight">
            {locale === "am" ? "የእርስዎ ትዕዛዝ" : "Your Order"} ({lines.reduce((s, l) => s + l.quantity, 0)})
          </h2>
          <Button type="button" variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300"
            >
              {queuedOffline && <WifiOff className="h-4 w-4 shrink-0 mt-0.5" />}
              <span>{error}</span>
            </div>
          )}

          {lines.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {locale === "am" ? "ጋሪዎ ባዶ ነው።" : "Your cart is empty."}
            </p>
          ) : (
            <div className="space-y-3">
              {lines.map((line) => (
                <div
                  key={line.lineKey}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-muted/30 p-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {line.imageUrl && (
                      <img
                        src={line.imageUrl}
                        alt={getLocalizedText(line.name_i18n, locale)}
                        className="h-14 w-14 rounded-xl object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-bold leading-snug">
                        {getLocalizedText(line.name_i18n, locale)}
                      </p>
                      {line.selectedModifiers.length > 0 && (
                        <p className="text-[11px] text-muted-foreground">
                          {line.selectedModifiers
                            .map((m) => getLocalizedText(m.option_name, locale))
                            .join(", ")}
                        </p>
                      )}
                      {line.notes && (
                        <p className="text-[11px] italic text-muted-foreground">
                          &ldquo;{line.notes}&rdquo;
                        </p>
                      )}
                      <p className="text-xs font-bold tabular-nums text-[var(--brand-primary)]">
                        {formatCurrency(
                          line.unitPrice * line.quantity,
                          restaurant.currency
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <div className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card p-1">
                      <button
                        type="button"
                        aria-label="Decrease"
                        onClick={() =>
                          updateQuantity(restaurant.slug, line.lineKey, -1)
                        }
                        className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-muted"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-4 text-center text-xs font-bold tabular-nums">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase"
                        onClick={() =>
                          updateQuantity(restaurant.slug, line.lineKey, 1)
                        }
                        className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-muted"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeLine(restaurant.slug, line.lineKey)}
                      className="text-[11px] text-muted-foreground hover:text-red-500 inline-flex items-center gap-1"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {lines.length > 0 && (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-bold block">
                  {locale === "am" ? "የትዕዛዝ ማስታወሻ" : "Kitchen / Table Notes"}
                </label>
                <Input
                  placeholder={
                    locale === "am"
                      ? "ለምሳሌ፡ ሁሉም አብሮ ይቅረብ..."
                      : "Allergies, bring cutlery, serve together..."
                  }
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(restaurant.slug, e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold block">Payment Option</label>
                <div className="grid grid-cols-2 gap-2">
                  {restaurant.allow_pay_at_table && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("pay_at_table")}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                        paymentMethod === "pay_at_table"
                          ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]"
                          : "border-border"
                      }`}
                    >
                      Pay at Table
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cash")}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                      paymentMethod === "cash"
                        ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]"
                        : "border-border"
                    }`}
                  >
                    Cash to Waiter
                  </button>
                </div>
              </div>

              {/* Totals Summary */}
              <div className="space-y-1.5 rounded-2xl bg-muted/60 p-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {locale === "am" ? "ንዑስ ድምር" : "Subtotal"}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatCurrency(subtotal, restaurant.currency)}
                  </span>
                </div>
                {restaurant.tax_rate > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      {locale === "am" ? "ታክስ" : "Tax"} (
                      {(restaurant.tax_rate * 100).toFixed(0)}%)
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatCurrency(taxAmount, restaurant.currency)}
                    </span>
                  </div>
                )}
                {restaurant.service_charge_rate > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      {locale === "am" ? "የአገልግሎት ክፍያ" : "Service Charge"} (
                      {(restaurant.service_charge_rate * 100).toFixed(0)}%)
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatCurrency(serviceAmount, restaurant.currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-2 text-sm font-extrabold">
                  <span>{locale === "am" ? "ጠቅላላ ድምር" : "Total"}</span>
                  <span className="tabular-nums text-[var(--brand-primary)]">
                    {formatCurrency(total, restaurant.currency)}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>

        {lines.length > 0 && (
          <div className="border-t border-border bg-card p-4">
            <Button
              type="button"
              size="lg"
              className="w-full"
              disabled={submitting}
              onClick={handlePlaceOrder}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {locale === "am" ? "ትዕዛዝ በመላክ ላይ..." : "Sending Order..."}
                </>
              ) : (
                <>
                  {locale === "am" ? "ትዕዛዝ ላክ" : "Place Order"} ·{" "}
                  {formatCurrency(total, restaurant.currency)}
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
