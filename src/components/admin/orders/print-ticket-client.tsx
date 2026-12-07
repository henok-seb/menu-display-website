"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { Order, Restaurant } from "@/types/database";

export function PrintTicketClient({
  slug,
  restaurant,
  order,
}: {
  slug: string;
  restaurant: Restaurant;
  order: Order;
}) {
  const [mode, setMode] = React.useState<"kot" | "receipt">("kot");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link
          href={`/admin/${slug}/orders`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </Link>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-border bg-muted p-1">
            <button
              type="button"
              onClick={() => setMode("kot")}
              className={`rounded-lg px-3 py-1 text-xs font-bold ${
                mode === "kot" ? "bg-card shadow-xs" : "text-muted-foreground"
              }`}
            >
              Kitchen Ticket (KOT)
            </button>
            <button
              type="button"
              onClick={() => setMode("receipt")}
              className={`rounded-lg px-3 py-1 text-xs font-bold ${
                mode === "receipt" ? "bg-card shadow-xs" : "text-muted-foreground"
              }`}
            >
              Customer Receipt
            </button>
          </div>
          <Button type="button" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print
          </Button>
        </div>
      </div>

      {/* 80mm Thermal-Ready Ticket */}
      <div className="mx-auto w-full max-w-[340px] rounded-2xl border border-border bg-white p-6 text-black shadow-sm print:border-none print:shadow-none font-mono text-xs space-y-4">
        <div className="text-center border-b border-dashed border-zinc-400 pb-3 space-y-1">
          <p className="text-base font-extrabold uppercase">{restaurant.name}</p>
          <p className="font-bold">
            {mode === "kot" ? "*** KITCHEN ORDER TICKET ***" : "CUSTOMER RECEIPT"}
          </p>
          <p>
            Table {order.table?.table_number ?? "?"} · Order {order.order_number}
          </p>
          <p>{new Date(order.created_at).toLocaleString()}</p>
        </div>

        <div className="space-y-2 border-b border-dashed border-zinc-400 pb-3">
          {(order.items ?? []).map((item) => (
            <div key={item.id} className="space-y-0.5">
              <div className="flex justify-between font-bold">
                <span>
                  {item.quantity}x {item.item_name_snapshot.en}
                </span>
                {mode === "receipt" && (
                  <span>{formatCurrency(item.line_total, restaurant.currency)}</span>
                )}
              </div>
              {item.selected_modifiers.length > 0 && (
                <p className="pl-3 text-[11px]">
                  + {item.selected_modifiers.map((m) => m.option_name.en).join(", ")}
                </p>
              )}
              {item.notes && (
                <p className="pl-3 text-[11px] font-bold">NOTE: {item.notes}</p>
              )}
            </div>
          ))}
        </div>

        {order.customer_notes && (
          <div className="border-b border-dashed border-zinc-400 pb-3">
            <p className="font-bold">TABLE NOTE:</p>
            <p>{order.customer_notes}</p>
          </div>
        )}

        {mode === "receipt" && (
          <div className="space-y-1">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal, restaurant.currency)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tax</span>
              <span>{formatCurrency(order.tax_amount, restaurant.currency)}</span>
            </div>
            <div className="flex justify-between">
              <span>Service Charge</span>
              <span>
                {formatCurrency(order.service_charge_amount, restaurant.currency)}
              </span>
            </div>
            <div className="flex justify-between border-t border-zinc-400 pt-1.5 text-sm font-extrabold">
              <span>TOTAL</span>
              <span>{formatCurrency(order.total_amount, restaurant.currency)}</span>
            </div>
            <p className="pt-2 text-center text-[11px]">
              Payment: {order.payment_method.replace("_", " ").toUpperCase()} (
              {order.payment_status.toUpperCase()})
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
