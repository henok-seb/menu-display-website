"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Building2, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import type { Restaurant, SubscriptionStatus } from "@/types/database";

export function SuperAdminClient({
  initialRestaurants,
}: {
  initialRestaurants: Restaurant[];
}) {
  const [restaurants, setRestaurants] =
    React.useState<Restaurant[]>(initialRestaurants);
  const [name, setName] = React.useState("");
  const [brandColor, setBrandColor] = React.useState("#0F766E");
  const [currency, setCurrency] = React.useState("ETB");
  const [ownerEmail, setOwnerEmail] = React.useState("");
  const [initialTables, setInitialTables] = React.useState("4");
  const [creating, setCreating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleOnboard(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/super-admin/restaurants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          brand_color: brandColor,
          currency: currency.trim().toUpperCase(),
          owner_email: ownerEmail.trim(),
          initial_tables: Number.parseInt(initialTables, 10) || 4,
          subscription_status: "active",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not onboard venue");
      setRestaurants((prev) => [data.restaurant, ...prev]);
      setName("");
      setOwnerEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Onboarding failed");
    } finally {
      setCreating(false);
    }
  }

  async function handleStatusChange(
    id: string,
    subscription_status: SubscriptionStatus
  ) {
    const res = await fetch(`/api/super-admin/restaurants/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subscription_status,
        is_active: subscription_status !== "suspended",
      }),
    });
    const data = await res.json();
    if (res.ok && data.restaurant) {
      setRestaurants((prev) =>
        prev.map((r) => (r.id === id ? data.restaurant : r))
      );
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Onboard New Restaurant, Hotel, or Cafe</CardTitle>
          <CardDescription>
            Automatically provisions 19 default Food/Drink categories, starter
            tables with secure QR tokens, and an Owner account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-3 rounded-xl bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-300">
              {error}
            </div>
          )}
          <form
            onSubmit={handleOnboard}
            className="grid gap-3 sm:grid-cols-5 items-end"
          >
            <div>
              <Label className="text-xs">Venue Name</Label>
              <Input
                className="mt-1 h-10"
                placeholder="Tomoca Coffee"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <Label className="text-xs">Brand Color</Label>
              <Input
                type="color"
                className="mt-1 h-10 p-1"
                value={brandColor}
                onChange={(e) => setBrandColor(e.target.value)}
              />
            </div>
            <div>
              <Label className="text-xs">Currency</Label>
              <Input
                className="mt-1 h-10"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              />
            </div>
            <div>
              <Label className="text-xs">Owner Email (optional)</Label>
              <Input
                type="email"
                className="mt-1 h-10"
                placeholder="owner@venue.com"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Input
                type="number"
                min="0"
                max="50"
                className="h-10 w-20"
                title="Initial tables"
                value={initialTables}
                onChange={(e) => setInitialTables(e.target.value)}
              />
              <Button type="submit" className="flex-1 h-10" disabled={creating}>
                {creating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Onboard
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {restaurants.map((r) => (
          <Card key={r.id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: r.brand_color }}
                  >
                    <Building2 className="h-4 w-4" />
                  </span>
                  <div>
                    <CardTitle className="text-base">{r.name}</CardTitle>
                    <CardDescription>/{r.slug}</CardDescription>
                  </div>
                </div>
                <Badge
                  variant={
                    r.subscription_status === "active"
                      ? "success"
                      : r.subscription_status === "suspended"
                        ? "danger"
                        : "warning"
                  }
                >
                  {r.subscription_status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Subscription</span>
                <select
                  value={r.subscription_status}
                  onChange={(e) =>
                    handleStatusChange(
                      r.id,
                      e.target.value as SubscriptionStatus
                    )
                  }
                  className="h-8 rounded-lg border border-input bg-card px-2 text-xs"
                >
                  <option value="trial">Trial</option>
                  <option value="active">Active</option>
                  <option value="past_due">Past Due</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border text-xs font-semibold">
                <Link
                  href={`/r/${r.slug}`}
                  className="text-muted-foreground hover:text-foreground"
                >
                  Customer Menu
                </Link>
                <Link
                  href={`/admin/${r.slug}/orders`}
                  className="inline-flex items-center gap-1 text-[var(--brand-primary)] hover:underline"
                >
                  Manage Venue
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
