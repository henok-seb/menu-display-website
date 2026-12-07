"use client";

import * as React from "react";
import { CheckCircle2, ChefHat, Clock, Loader2, PlusCircle, Star, Utensils, X } from "lucide-react";
import { formatCurrency, getLocalizedText } from "@/lib/utils";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { Order, OrderStatus } from "@/types/database";

interface LiveOrderTrackerProps {
  open: boolean;
  onClose: () => void;
  restaurantId: string;
  restaurantSlug: string;
  currency: string;
  locale: string;
  tableToken: string | null;
  sessionToken: string | null;
  orders: Order[];
  onOrdersChange: (orders: Order[]) => void;
}

const TRACKER_STEPS: Array<{ key: OrderStatus; labelEn: string; labelAm: string }> = [
  { key: "new", labelEn: "Received", labelAm: "ደርሷል" },
  { key: "preparing", labelEn: "Preparing", labelAm: "በመዘጋጀት ላይ" },
  { key: "ready", labelEn: "Ready", labelAm: "ዝግጁ ነው" },
  { key: "served", labelEn: "Served", labelAm: "ቀርቧል" },
];

function statusIndex(status: OrderStatus): number {
  if (status === "new" || status === "accepted") return 0;
  if (status === "preparing") return 1;
  if (status === "ready") return 2;
  if (status === "served" || status === "completed") return 3;
  return 0;
}

export function LiveOrderTracker({
  open,
  onClose,
  restaurantId,
  restaurantSlug,
  currency,
  locale,
  tableToken,
  sessionToken,
  orders,
  onOrdersChange,
}: LiveOrderTrackerProps) {
  const [feedbackRating, setFeedbackRating] = React.useState(5);
  const [feedbackComment, setFeedbackComment] = React.useState("");
  const [feedbackSent, setFeedbackSent] = React.useState(false);
  const [sendingFeedback, setSendingFeedback] = React.useState(false);

  const syncOrders = React.useCallback(async () => {
    if (!tableToken || !sessionToken) return;
    try {
      const res = await fetch(
        `/api/orders/session?slug=${encodeURIComponent(restaurantSlug)}&table_token=${encodeURIComponent(tableToken)}&session_token=${encodeURIComponent(sessionToken)}`
      );
      const data = await res.json();
      if (res.ok && Array.isArray(data.orders) && data.orders.length > 0) {
        onOrdersChange(data.orders);
      }
    } catch {
      // ignore offline transient failure
    }
  }, [restaurantSlug, tableToken, sessionToken, onOrdersChange]);

  // Subscribe to Supabase Realtime updates on orders in this session + reconnect on visibility/online
  React.useEffect(() => {
    if (!sessionToken || orders.length === 0) return;

    const handleVisibility = () => {
      if (document.visibilityState === "visible") syncOrders();
    };
    window.addEventListener("online", syncOrders);
    document.addEventListener("visibilitychange", handleVisibility);

    let cleanupChannel: (() => void) | undefined;
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      const firstSessionId = orders[0]?.session_id;
      if (firstSessionId) {
        const channel = supabase
          .channel(`customer-orders-${firstSessionId}`)
          .on(
            "postgres_changes",
            {
              event: "UPDATE",
              schema: "public",
              table: "orders",
              filter: `session_id=eq.${firstSessionId}`,
            },
            () => {
              syncOrders();
            }
          )
          .subscribe();
        cleanupChannel = () => {
          supabase.removeChannel(channel);
        };
      }
    }

    return () => {
      window.removeEventListener("online", syncOrders);
      document.removeEventListener("visibilitychange", handleVisibility);
      cleanupChannel?.();
    };
  }, [sessionToken, orders, syncOrders]);

  if (!open) return null;

  async function handleSubmitFeedback(e: React.FormEvent) {
    e.preventDefault();
    setSendingFeedback(true);
    try {
      await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: restaurantId,
          order_id: orders[0]?.id ?? null,
          rating: feedbackRating,
          comment: feedbackComment.trim(),
          author_name: "Table Guest",
        }),
      });
      setFeedbackSent(true);
      setFeedbackComment("");
    } finally {
      setSendingFeedback(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Live Order Status"
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-t-3xl sm:rounded-3xl border border-border bg-card shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <ChefHat className="h-5 w-5 text-[var(--brand-primary)]" />
            <h2 className="text-lg font-extrabold">
              {locale === "am" ? "የትዕዛዝ ሁኔታ" : "Live Order Tracker"}
            </h2>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {orders.map((order) => {
            const activeStep = statusIndex(order.status);
            return (
              <div
                key={order.id}
                className="rounded-2xl border border-border bg-muted/30 p-4 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-extrabold">Order {order.order_number}</p>
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(order.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <Badge variant={order.status === "cancelled" ? "danger" : "default"}>
                    {order.status.toUpperCase()}
                  </Badge>
                </div>

                {/* Progress Stepper */}
                <div className="grid grid-cols-4 gap-1.5">
                  {TRACKER_STEPS.map((step, idx) => {
                    const reached = idx <= activeStep;
                    return (
                      <div key={step.key} className="space-y-1.5 text-center">
                        <div
                          className={`h-2 rounded-full transition-colors ${
                            reached ? "bg-[var(--brand-primary)]" : "bg-muted"
                          }`}
                        />
                        <p
                          className={`text-[10px] font-bold ${
                            reached ? "text-foreground" : "text-muted-foreground"
                          }`}
                        >
                          {locale === "am" ? step.labelAm : step.labelEn}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Items List */}
                <div className="space-y-1 border-t border-border/60 pt-3 text-xs">
                  {(order.items ?? []).map((it) => (
                    <div key={it.id} className="flex justify-between">
                      <span>
                        {it.quantity}x {getLocalizedText(it.item_name_snapshot, locale)}
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatCurrency(it.line_total, currency)}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between font-extrabold pt-1.5 border-t border-border/60">
                    <span>Total</span>
                    <span className="tabular-nums text-[var(--brand-primary)]">
                      {formatCurrency(order.total_amount, currency)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Post-Order Feedback Form */}
          <div className="rounded-2xl border border-border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <Utensils className="h-4 w-4 text-[var(--brand-primary)]" />
                {locale === "am" ? "የአገልግሎት ግምገማ" : "How is everything so far?"}
              </h3>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setFeedbackRating(n)}
                    aria-label={`Rate experience ${n} stars`}
                  >
                    <Star
                      className={`h-4 w-4 ${
                        n <= feedbackRating
                          ? "fill-amber-400 text-amber-400"
                          : "text-muted-foreground"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {feedbackSent ? (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                Thank you for your feedback!
              </p>
            ) : (
              <form onSubmit={handleSubmitFeedback} className="flex gap-2">
                <Input
                  placeholder="Share feedback for the kitchen or service..."
                  className="h-9 text-xs"
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                />
                <Button type="submit" size="sm" disabled={sendingFeedback}>
                  {sendingFeedback ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    "Send"
                  )}
                </Button>
              </form>
            )}
          </div>
        </div>

        <div className="border-t border-border bg-card p-4">
          <Button type="button" variant="outline" className="w-full" onClick={onClose}>
            <PlusCircle className="h-4 w-4" />
            {locale === "am" ? "ተጨማሪ ምግብ ጨምር" : "Add More Items to Table"}
          </Button>
        </div>
      </div>
    </div>
  );
}
