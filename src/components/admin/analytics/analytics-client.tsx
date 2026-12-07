"use client";

import * as React from "react";
import {
  BarChart3,
  DollarSign,
  ShoppingBag,
  Star,
  TrendingUp,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { AnalyticsSummary } from "@/lib/analytics/compute-analytics";

export function AnalyticsClient({
  slug,
  currency,
  initialSummary,
}: {
  slug: string;
  currency: string;
  initialSummary: AnalyticsSummary;
}) {
  const [summary, setSummary] = React.useState<AnalyticsSummary>(initialSummary);
  const [preset, setPreset] = React.useState<"today" | "7d" | "30d" | "all">("30d");
  const [fromDate, setFromDate] = React.useState("");
  const [toDate, setToDate] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  async function fetchRange(from: string, to: string) {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const res = await fetch(
        `/api/admin/${slug}/analytics?${params.toString()}`
      );
      if (res.ok) {
        const data = await res.json();
        setSummary(data.summary);
      }
    } finally {
      setLoading(false);
    }
  }

  function applyPreset(next: "today" | "7d" | "30d" | "all") {
    setPreset(next);
    const now = new Date();
    const to = now.toISOString().slice(0, 10);
    if (next === "all") {
      setFromDate("");
      setToDate("");
      fetchRange("", "");
      return;
    }
    const start = new Date(now);
    if (next === "7d") start.setDate(now.getDate() - 7);
    if (next === "30d") start.setDate(now.getDate() - 30);
    const from = start.toISOString().slice(0, 10);
    setFromDate(from);
    setToDate(to);
    fetchRange(from, to);
  }

  const maxDailyRev = Math.max(
    1,
    ...summary.dailyRevenue.map((d) => d.revenue)
  );
  const maxPeakOrders = Math.max(
    1,
    ...summary.peakHours.map((h) => h.orders)
  );
  const maxBestQty = Math.max(
    1,
    ...summary.bestSellers.map((b) => b.quantity)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Revenue, order velocity, peak hours, top dishes, and guest ratings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["today", "7d", "30d", "all"] as const).map((p) => (
            <Button
              key={p}
              type="button"
              size="sm"
              variant={preset === p ? "default" : "outline"}
              onClick={() => applyPreset(p)}
              disabled={loading}
            >
              {p === "today"
                ? "Today"
                : p === "7d"
                  ? "7 Days"
                  : p === "30d"
                    ? "30 Days"
                    : "All Time"}
            </Button>
          ))}
          <Input
            type="date"
            className="h-9 w-36 text-xs"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              fetchRange(e.target.value, toDate);
            }}
          />
          <Input
            type="date"
            className="h-9 w-36 text-xs"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              fetchRange(fromDate, e.target.value);
            }}
          />
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Today&apos;s Revenue</span>
              <DollarSign className="h-4 w-4 text-[var(--brand-primary)]" />
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {formatCurrency(summary.todayRevenue, currency)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {summary.todayOrders} orders placed today
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Period Revenue</span>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {formatCurrency(summary.totalRevenue, currency)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Across {summary.totalOrders} completed/active orders
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Average Order Value</span>
              <ShoppingBag className="h-4 w-4 text-amber-500" />
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {formatCurrency(summary.averageOrderValue, currency)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Per table order ticket
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Guest Rating</span>
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {summary.avgRating > 0 ? `${summary.avgRating} / 5` : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Based on {summary.totalReviews} guest reviews
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Daily Revenue Bar/Area Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Revenue Trend</CardTitle>
            <CardDescription>Daily revenue over the selected window</CardDescription>
          </CardHeader>
          <CardContent>
            {summary.dailyRevenue.length === 0 ? (
              <p className="py-12 text-center text-xs text-muted-foreground">
                No orders recorded in this date range yet.
              </p>
            ) : (
              <div className="flex h-48 items-end gap-2 pt-4">
                {summary.dailyRevenue.map((d) => {
                  const pct = Math.max(6, Math.round((d.revenue / maxDailyRev) * 100));
                  return (
                    <div
                      key={d.date}
                      className="flex flex-1 flex-col items-center gap-1.5 min-w-0 group"
                      title={`${d.date}: ${formatCurrency(d.revenue, currency)} (${d.orders} orders)`}
                    >
                      <div className="w-full flex-1 flex items-end">
                        <div
                          className="w-full rounded-t-lg bg-[var(--brand-primary)] transition-all group-hover:opacity-80"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-muted-foreground truncate w-full text-center">
                        {d.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Peak Hours */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[var(--brand-primary)]" />
              Peak Ordering Hours
            </CardTitle>
            <CardDescription>Hourly order volume distribution (00h–23h)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex h-48 items-end gap-1 pt-4">
              {summary.peakHours.map((h) => {
                const pct =
                  h.orders === 0
                    ? 4
                    : Math.max(10, Math.round((h.orders / maxPeakOrders) * 100));
                return (
                  <div
                    key={h.hour}
                    className="flex flex-1 flex-col items-center gap-1 min-w-0"
                    title={`${h.label}: ${h.orders} orders`}
                  >
                    <div className="w-full flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-sm transition-all ${
                          h.orders > 0
                            ? "bg-amber-500"
                            : "bg-muted"
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    {h.hour % 4 === 0 ? (
                      <span className="text-[9px] text-muted-foreground">
                        {h.hour}h
                      </span>
                    ) : (
                      <span className="text-[9px] text-transparent">.</span>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Best Selling Items */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Best-Selling Items</CardTitle>
            <CardDescription>Ranked by units ordered</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {summary.bestSellers.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No item sales recorded yet.
              </p>
            ) : (
              summary.bestSellers.map((item) => (
                <div key={item.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="truncate">{item.name}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {item.quantity} sold · {formatCurrency(item.revenue, currency)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--brand-primary)]"
                      style={{
                        width: `${Math.round((item.quantity / maxBestQty) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Orders per Table & Ratings Summary */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Orders per Table</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {summary.ordersPerTable.length === 0 ? (
                <p className="text-xs text-muted-foreground">No table activity yet.</p>
              ) : (
                summary.ordersPerTable.slice(0, 6).map((t) => (
                  <div
                    key={t.tableNumber}
                    className="flex items-center justify-between text-xs border-b border-border/50 pb-1.5"
                  >
                    <span className="font-semibold">Table {t.tableNumber}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {t.orders} orders · {formatCurrency(t.revenue, currency)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Ratings Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {summary.ratingDistribution.map((r) => {
                const pct =
                  summary.totalReviews > 0
                    ? Math.round((r.count / summary.totalReviews) * 100)
                    : 0;
                return (
                  <div key={r.stars} className="flex items-center gap-2 text-xs">
                    <span className="w-8 font-semibold">{r.stars}★</span>
                    <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 text-right tabular-nums text-muted-foreground">
                      {r.count}
                    </span>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
