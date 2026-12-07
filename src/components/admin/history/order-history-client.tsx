"use client";

import * as React from "react";
import Link from "next/link";
import { Printer, Search } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { Order, OrderStatus } from "@/types/database";

export function OrderHistoryClient({
  slug,
  currency,
  orders,
}: {
  slug: string;
  currency: string;
  orders: Order[];
}) {
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | OrderStatus>("all");

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!q) return true;
      const numMatch = o.order_number.toLowerCase().includes(q);
      const tblMatch = (o.table?.table_number ?? "").toLowerCase().includes(q);
      const itemMatch = (o.items ?? []).some((it) =>
        it.item_name_snapshot.en.toLowerCase().includes(q)
      );
      return numMatch || tblMatch || itemMatch;
    });
  }, [orders, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Order History</h1>
        <p className="text-sm text-muted-foreground">
          Search past orders, inspect totals, and reprint KOT or customer receipts.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9 h-10"
            placeholder="Search by order #, table #, or dish..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "all" | OrderStatus)}
          className="h-10 rounded-xl border border-input bg-card px-3 text-sm"
        >
          <option value="all">All Statuses</option>
          <option value="new">New</option>
          <option value="accepted">Accepted</option>
          <option value="preparing">Preparing</option>
          <option value="ready">Ready</option>
          <option value="served">Served</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Table</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-right">Print</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  No orders match your filter.
                </td>
              </tr>
            ) : (
              filtered.map((o) => (
                <tr key={o.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-bold">
                    <div>{o.order_number}</div>
                    <div className="text-[11px] font-normal text-muted-foreground">
                      {new Date(o.created_at).toLocaleString()}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium">
                    Table {o.table?.table_number ?? "?"}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground max-w-xs truncate">
                    {(o.items ?? [])
                      .map((i) => `${i.quantity}x ${i.item_name_snapshot.en}`)
                      .join(", ")}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        o.status === "completed" || o.status === "served"
                          ? "success"
                          : o.status === "cancelled"
                            ? "danger"
                            : "secondary"
                      }
                      className="capitalize"
                    >
                      {o.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs capitalize">
                    {o.payment_status}
                  </td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums">
                    {formatCurrency(o.total_amount, currency)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/${slug}/orders/${o.id}/print`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-xs font-semibold hover:bg-muted"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Receipt
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
