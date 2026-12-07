"use client";

import * as React from "react";
import Link from "next/link";
import {
  BellRing,
  CheckCircle2,
  Clock,
  Printer,
  Receipt,
  RefreshCw,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useAdminRealtime } from "@/components/admin/realtime-alert-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Order, OrderStatus } from "@/types/database";

const COLUMNS: Array<{
  status: OrderStatus;
  label: string;
  nextStatus?: OrderStatus;
  nextLabel?: string;
}> = [
  { status: "new", label: "New", nextStatus: "accepted", nextLabel: "Accept" },
  { status: "accepted", label: "Accepted", nextStatus: "preparing", nextLabel: "Start Prep" },
  { status: "preparing", label: "Preparing", nextStatus: "ready", nextLabel: "Mark Ready" },
  { status: "ready", label: "Ready", nextStatus: "served", nextLabel: "Mark Served" },
  { status: "served", label: "Served", nextStatus: "completed", nextLabel: "Complete" },
  { status: "completed", label: "Paid / Done" },
];

function formatElapsed(isoDate: string, nowMs: number): string {
  const diffSec = Math.max(
    0,
    Math.floor((nowMs - new Date(isoDate).getTime()) / 1000)
  );
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

export function OrdersKanbanClient({
  slug,
  currency,
}: {
  slug: string;
  currency: string;
}) {
  const {
    orders,
    serviceRequests,
    refreshNow,
    updateOrderStatus,
    updateServiceRequest,
  } = useAdminRealtime();

  const [tableFilter, setTableFilter] = React.useState<string>("all");
  const [nowMs, setNowMs] = React.useState(Date.now());

  React.useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const tableOptions = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const o of orders) {
      if (o.table?.id && o.table.table_number) {
        map.set(o.table.id, `Table ${o.table.table_number}`);
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [orders]);

  const filteredOrders = React.useMemo(() => {
    if (tableFilter === "all") return orders;
    return orders.filter((o) => o.table_id === tableFilter);
  }, [orders, tableFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Live Orders Board</h1>
          <p className="text-sm text-muted-foreground">
            Track incoming table orders, advance kitchen stages, and resolve waiter/bill
            requests.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={tableFilter}
            onChange={(e) => setTableFilter(e.target.value)}
            className="h-10 rounded-xl border border-input bg-card px-3 text-sm"
            aria-label="Filter by table"
          >
            <option value="all">All Tables</option>
            {tableOptions.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>

          <Button type="button" variant="outline" size="sm" onClick={refreshNow}>
            <RefreshCw className="h-4 w-4" />
            Sync
          </Button>
        </div>
      </div>

      {/* Service Requests Queue (Call Waiter / Request Bill) */}
      <section className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <BellRing className="h-4 w-4 text-amber-500" />
            Table Service Requests ({serviceRequests.length})
          </h2>
        </div>

        {serviceRequests.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No pending Call Waiter or Request Bill alerts.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {serviceRequests.map((req) => (
              <div
                key={req.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold">
                      Table {req.table?.table_number ?? "?"}
                    </span>
                    <Badge variant={req.type === "request_bill" ? "default" : "warning"}>
                      {req.type === "request_bill" ? (
                        <span className="inline-flex items-center gap-1">
                          <Receipt className="h-3 w-3" /> Bill
                        </span>
                      ) : (
                        "Waiter"
                      )}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatElapsed(req.created_at, nowMs)}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {req.status === "pending" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => updateServiceRequest(req.id, "acknowledged")}
                    >
                      Ack
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => updateServiceRequest(req.id, "resolved")}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Done
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6-Column Kanban Board */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {COLUMNS.map((col) => {
          const colOrders = filteredOrders.filter((o) => o.status === col.status);
          return (
            <div
              key={col.status}
              className="flex flex-col rounded-2xl border border-border bg-muted/40 p-3 space-y-3 min-h-[320px]"
            >
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                  {col.label}
                </h3>
                <Badge variant="secondary">{colOrders.length}</Badge>
              </div>

              <div className="space-y-2.5 flex-1">
                {colOrders.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    Empty
                  </p>
                ) : (
                  colOrders.map((order: Order) => {
                    const elapsedMins = Math.floor(
                      (nowMs - new Date(order.created_at).getTime()) / 60000
                    );
                    const timerBadgeVariant =
                      elapsedMins >= 20
                        ? "danger"
                        : elapsedMins >= 10
                          ? "warning"
                          : "outline";

                    return (
                      <article
                        key={order.id}
                        className="rounded-xl border border-border bg-card p-3 shadow-xs space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-extrabold">
                              Table {order.table?.table_number ?? "?"} · {order.order_number}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {formatCurrency(order.total_amount, currency)} ·{" "}
                              {order.payment_status}
                            </p>
                          </div>
                          <Badge variant={timerBadgeVariant}>
                            <Clock className="h-3 w-3" />
                            {formatElapsed(order.created_at, nowMs)}
                          </Badge>
                        </div>

                        <ul className="space-y-1 border-y border-border/60 py-2 text-xs">
                          {(order.items ?? []).map((it) => (
                            <li key={it.id} className="space-y-0.5">
                              <div className="flex justify-between font-medium">
                                <span>
                                  {it.quantity}x {it.item_name_snapshot.en}
                                </span>
                              </div>
                              {it.notes && (
                                <p className="text-[11px] italic text-amber-600 dark:text-amber-400">
                                  &ldquo;{it.notes}&rdquo;
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>

                        {order.customer_notes && (
                          <p className="rounded-lg bg-muted p-2 text-[11px] font-medium">
                            Table note: {order.customer_notes}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <Link
                            href={`/admin/${slug}/orders/${order.id}/print`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-[11px] font-semibold hover:bg-muted"
                          >
                            <Printer className="h-3 w-3" />
                            KOT / Bill
                          </Link>

                          <div className="flex items-center gap-1">
                            {order.payment_status !== "paid" && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-8 text-[11px]"
                                onClick={() =>
                                  updateOrderStatus(order.id, {
                                    payment_status: "paid",
                                  })
                                }
                              >
                                Mark Paid
                              </Button>
                            )}
                            {col.nextStatus && (
                              <Button
                                type="button"
                                size="sm"
                                className="h-8 text-[11px]"
                                onClick={() =>
                                  updateOrderStatus(order.id, {
                                    status: col.nextStatus,
                                  })
                                }
                              >
                                {col.nextLabel}
                              </Button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
