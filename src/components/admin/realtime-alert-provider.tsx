"use client";

import * as React from "react";
import { Bell, BellOff, Check, Clock, Volume2, VolumeX } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { playOrderAlertChime } from "@/lib/audio/alert-sound";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Order, OrderStatus, PaymentStatus, ServiceRequest, ServiceRequestStatus } from "@/types/database";

interface RealtimeAlertContextValue {
  orders: Order[];
  serviceRequests: ServiceRequest[];
  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;
  refreshNow: () => Promise<void>;
  updateOrderStatus: (
    orderId: string,
    updates: { status?: OrderStatus; payment_status?: PaymentStatus }
  ) => Promise<void>;
  updateServiceRequest: (
    id: string,
    status: ServiceRequestStatus
  ) => Promise<void>;
}

const RealtimeAlertContext = React.createContext<RealtimeAlertContextValue | null>(
  null
);

export function useAdminRealtime() {
  const ctx = React.useContext(RealtimeAlertContext);
  if (!ctx) {
    throw new Error("useAdminRealtime must be used inside RealtimeAlertProvider");
  }
  return ctx;
}

export function RealtimeAlertProvider({
  restaurantId,
  slug,
  currency,
  children,
}: {
  restaurantId: string;
  slug: string;
  currency: string;
  children: React.ReactNode;
}) {
  const [orders, setOrders] = React.useState<Order[]>([]);
  const [serviceRequests, setServiceRequests] = React.useState<ServiceRequest[]>(
    []
  );
  const [soundEnabled, setSoundEnabled] = React.useState(true);
  const [pushSupported, setPushSupported] = React.useState(false);
  const [pushGranted, setPushGranted] = React.useState(false);
  const seenOrderIdsRef = React.useRef<Set<string>>(new Set());

  const refreshNow = React.useCallback(async () => {
    try {
      const [ordRes, srvRes] = await Promise.all([
        fetch(`/api/admin/${slug}/orders`),
        fetch(`/api/admin/${slug}/service-requests`),
      ]);
      if (ordRes.ok) {
        const ordData = await ordRes.json();
        const incoming: Order[] = ordData.orders ?? [];
        setOrders(incoming);

        // Trigger OS notification for brand-new orders
        for (const o of incoming) {
          if (o.status === "new" && !seenOrderIdsRef.current.has(o.id)) {
            seenOrderIdsRef.current.add(o.id);
            if (
              typeof window !== "undefined" &&
              "Notification" in window &&
              Notification.permission === "granted" &&
              document.visibilityState !== "visible"
            ) {
              new Notification(
                `New Order ${o.order_number} · Table ${o.table?.table_number ?? "?"}`,
                {
                  body: `${o.items?.length ?? 0} items · ${formatCurrency(o.total_amount, currency)}`,
                }
              );
            }
          }
        }
      }
      if (srvRes.ok) {
        const srvData = await srvRes.json();
        setServiceRequests(srvData.serviceRequests ?? []);
      }
    } catch {
      // ignore transient network failure
    }
  }, [slug, currency]);

  React.useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPushSupported(true);
      setPushGranted(Notification.permission === "granted");
    }
    refreshNow();
  }, [refreshNow]);

  // Supabase Realtime subscription + visibility/online resync
  React.useEffect(() => {
    const onOnlineOrVisible = () => {
      if (document.visibilityState === "visible") refreshNow();
    };
    window.addEventListener("online", refreshNow);
    document.addEventListener("visibilitychange", onOnlineOrVisible);

    let cleanup: (() => void) | undefined;
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      const channel = supabase
        .channel(`admin-live-${restaurantId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "orders",
            filter: `restaurant_id=eq.${restaurantId}`,
          },
          () => {
            refreshNow();
          }
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "service_requests",
            filter: `restaurant_id=eq.${restaurantId}`,
          },
          () => {
            refreshNow();
          }
        )
        .subscribe();

      cleanup = () => {
        supabase.removeChannel(channel);
      };
    }

    return () => {
      window.removeEventListener("online", refreshNow);
      document.removeEventListener("visibilitychange", onOnlineOrVisible);
      cleanup?.();
    };
  }, [restaurantId, refreshNow]);

  const unacceptedOrders = React.useMemo(
    () => orders.filter((o) => o.status === "new"),
    [orders]
  );

  // Repeat sound alert until all 'new' orders are accepted
  React.useEffect(() => {
    if (!soundEnabled || unacceptedOrders.length === 0) return;

    playOrderAlertChime();
    const timer = setInterval(() => {
      playOrderAlertChime();
    }, 4500);

    return () => clearInterval(timer);
  }, [soundEnabled, unacceptedOrders.length]);

  async function enablePushNotifications() {
    if (!("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setPushGranted(perm === "granted");

    if (perm === "granted" && "serviceWorker" in navigator) {
      try {
        const reg = await navigator.serviceWorker.ready;
        const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
        if (vapidKey && reg.pushManager) {
          const sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: vapidKey,
          });
          await fetch(`/api/admin/${slug}/push`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(sub.toJSON()),
          });
        }
      } catch {
        // fallback to standard browser Notification API
      }
    }
  }

  async function updateOrderStatus(
    orderId: string,
    updates: { status?: OrderStatus; payment_status?: PaymentStatus }
  ) {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, ...updates } : o))
    );
    await fetch(`/api/admin/${slug}/orders/${orderId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    refreshNow();
  }

  async function updateServiceRequest(
    id: string,
    status: ServiceRequestStatus
  ) {
    setServiceRequests((prev) =>
      status === "resolved"
        ? prev.filter((r) => r.id !== id)
        : prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
    await fetch(`/api/admin/${slug}/service-requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
  }

  const latestNewOrder = unacceptedOrders[0];

  return (
    <RealtimeAlertContext.Provider
      value={{
        orders,
        serviceRequests,
        soundEnabled,
        setSoundEnabled,
        refreshNow,
        updateOrderStatus,
        updateServiceRequest,
      }}
    >
      {/* Persistent Staff Alert Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card px-4 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`inline-flex h-2.5 w-2.5 rounded-full ${
              unacceptedOrders.length > 0 || serviceRequests.length > 0
                ? "animate-ping bg-red-500"
                : "bg-emerald-500"
            }`}
          />
          <span className="font-bold">
            {unacceptedOrders.length > 0
              ? `${unacceptedOrders.length} NEW ORDER${unacceptedOrders.length > 1 ? "S" : ""} WAITING`
              : "Live Kitchen Feed Connected"}
          </span>
          {serviceRequests.length > 0 && (
            <Badge variant="warning">
              {serviceRequests.length} Table Request{serviceRequests.length > 1 ? "s" : ""}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playOrderAlertChime();
            }}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5 text-emerald-600" />
                Sound On
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5 text-muted-foreground" />
                Muted
              </>
            )}
          </Button>
          {pushSupported && (
            <Button
              type="button"
              size="sm"
              variant={pushGranted ? "secondary" : "outline"}
              onClick={enablePushNotifications}
            >
              {pushGranted ? (
                <>
                  <Bell className="h-3.5 w-3.5 text-emerald-600" />
                  Alerts Active
                </>
              ) : (
                <>
                  <BellOff className="h-3.5 w-3.5" />
                  Enable Push
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Incoming New Order Popup Modal */}
      {latestNewOrder && (
        <div
          role="alertdialog"
          aria-label="Incoming Table Order"
          className="fixed bottom-5 right-5 z-50 w-[calc(100%-2.5rem)] max-w-sm rounded-2xl border-2 border-amber-500 bg-card p-4 shadow-2xl animate-in fade-in slide-in-from-bottom-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <Badge variant="warning" className="mb-1">
                NEW ORDER {latestNewOrder.order_number}
              </Badge>
              <h3 className="text-xl font-extrabold tracking-tight">
                Table {latestNewOrder.table?.table_number ?? "?"}
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
              <Clock className="h-3.5 w-3.5" />
              {new Date(latestNewOrder.created_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>

          <ul className="mt-3 max-h-36 overflow-y-auto space-y-1 text-xs border-y border-border py-2.5">
            {(latestNewOrder.items ?? []).map((it) => (
              <li key={it.id} className="flex justify-between font-medium">
                <span>
                  {it.quantity}x {it.item_name_snapshot.en}
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {formatCurrency(it.line_total, currency)}
                </span>
              </li>
            ))}
          </ul>

          {latestNewOrder.customer_notes && (
            <p className="mt-2 rounded-lg bg-amber-500/10 p-2 text-xs font-medium text-amber-800 dark:text-amber-200">
              Note: {latestNewOrder.customer_notes}
            </p>
          )}

          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-sm font-extrabold tabular-nums">
              {formatCurrency(latestNewOrder.total_amount, currency)}
            </span>
            <Button
              type="button"
              size="sm"
              onClick={() =>
                updateOrderStatus(latestNewOrder.id, { status: "accepted" })
              }
            >
              <Check className="h-4 w-4" />
              Accept Order
            </Button>
          </div>
        </div>
      )}

      {children}
    </RealtimeAlertContext.Provider>
  );
}
