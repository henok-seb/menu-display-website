import Link from "next/link";
import {
  ArrowRight,
  Coffee,
  LayoutDashboard,
  QrCode,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export default function HomePage() {
  const supabaseReady = isSupabaseConfigured();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-white">
              <UtensilsCrossed className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight">BistroFlow</span>
            <Badge variant="outline" className="hidden sm:inline-flex">
              Multi-Tenant QR Ordering
            </Badge>
          </div>
          <div className="flex items-center gap-2.5">
            <Badge variant={supabaseReady ? "success" : "warning"}>
              {supabaseReady ? "Supabase Connected" : "Awaiting .env.local"}
            </Badge>
            <ThemeToggle />
            <Link
              href="/login"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white shadow-sm hover:opacity-92 transition-opacity"
            >
              <LayoutDashboard className="h-4 w-4" />
              Staff Login
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16 space-y-12">
        <section className="max-w-3xl space-y-5">
          <Badge variant="secondary" className="px-3 py-1">
            <Sparkles className="h-3.5 w-3.5" />
            Phase 1 Active · Database, RLS &amp; Multi-Tenant Auth
          </Badge>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl leading-[1.1]">
            Contactless QR menus &amp; live table ordering for modern hospitality.
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
            Built for restaurants, hotels, cafes, and coffee shops. Customers scan a
            cryptographic table QR to browse bilingual menus with nutrition &amp;
            allergens, customize dishes, and track kitchen progress live—while staff
            manage real-time Kanban orders, service requests, and analytics.
          </p>
        </section>

        <section className="grid gap-5 md:grid-cols-2">
          <Card className="overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src="/seed/logo-kaffa.svg"
                    alt="Kaffa House Cafe logo"
                    className="h-12 w-12 rounded-2xl"
                  />
                  <div>
                    <CardTitle>Kaffa House Cafe</CardTitle>
                    <CardDescription>Demo Cafe · Specialty Coffee &amp; Brunch</CardDescription>
                  </div>
                </div>
                <Badge variant="warning">
                  <Coffee className="h-3 w-3" />
                  ETB
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Test the customer mobile experience on Table 01 with pre-seeded
                single-origin pour-overs, pastries, and Chechebsa.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <Link
                  href="/r/kaffa-house-cafe?t=kaffa_t01_9f8e7d6c5b4a3210fedcba98"
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#B45309] px-4 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
                >
                  <QrCode className="h-4 w-4" />
                  Open Table 01 Menu
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/admin/kaffa-house-cafe"
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold hover:bg-muted transition-colors"
                >
                  Cafe Admin
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src="/seed/logo-zoma.svg"
                    alt="Zoma Bistro & Grill logo"
                    className="h-12 w-12 rounded-2xl"
                  />
                  <div>
                    <CardTitle>Zoma Bistro &amp; Grill</CardTitle>
                    <CardDescription>Demo Restaurant · Full Food &amp; Bar</CardDescription>
                  </div>
                </div>
                <Badge variant="success">
                  <UtensilsCrossed className="h-3 w-3" />
                  ETB
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Explore all 13 default Food categories &amp; 6 Drink categories
                including Shekla Tibs, Royal Doro Wat, Beyaynetu, and craft drinks.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <Link
                  href="/r/zoma-bistro?t=zoma_t01_1a2b3c4d5e6f708192a3b4c5"
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0F766E] px-4 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
                >
                  <QrCode className="h-4 w-4" />
                  Open Table 01 Menu
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/admin/zoma-bistro"
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold hover:bg-muted transition-colors"
                >
                  Restaurant Admin
                </Link>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="rounded-2xl border border-border bg-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted">
              <ShieldCheck className="h-5 w-5 text-[var(--brand-primary)]" />
            </div>
            <div>
              <h2 className="font-bold">Multi-Tenant Super-Admin Console</h2>
              <p className="text-sm text-muted-foreground">
                Onboard new restaurants, hotels, or cafes, configure branding, and
                manage tenant subscription statuses.
              </p>
            </div>
          </div>
          <Link
            href="/super-admin"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-semibold hover:bg-muted transition-colors"
          >
            Open Super-Admin
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </main>
    </div>
  );
}
