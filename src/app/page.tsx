import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Coffee,
  LayoutDashboard,
  QrCode,
  Smartphone,
  UtensilsCrossed,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-white shadow-xs">
              <UtensilsCrossed className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight">BistroFlow</span>
          </div>
          <div className="flex items-center gap-2">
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

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14 space-y-10">
        {/* Simple, Clear Hero */}
        <section className="max-w-2xl space-y-4">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl leading-[1.12]">
            Scan the table QR. Browse the menu. Order in seconds.
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
            A fast, easy digital menu for restaurants, cafes, and hotels. No app
            download or account needed for guests.
          </p>
        </section>

        {/* 3 Simple Steps */}
        <section className="grid gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold">1. Scan QR Code</p>
              <p className="text-xs text-muted-foreground">
                Your table number is detected automatically.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold">2. Pick Food &amp; Drinks</p>
              <p className="text-xs text-muted-foreground">
                View photos, prices, and add special notes.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
              <BellRing className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold">3. Order Sent to Kitchen</p>
              <p className="text-xs text-muted-foreground">
                Track your meal live or call a waiter anytime.
              </p>
            </div>
          </div>
        </section>

        {/* Try Live Menus */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Try a Live Menu</h2>
            <p className="text-sm text-muted-foreground">
              Tap a venue below to see what your customers see on their phone.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <Card className="overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/seed/logo-kaffa.svg"
                    alt="Kaffa House Cafe"
                    className="h-12 w-12 rounded-2xl"
                  />
                  <div>
                    <CardTitle>Kaffa House Cafe</CardTitle>
                    <CardDescription className="flex items-center gap-1.5">
                      <Coffee className="h-3.5 w-3.5" />
                      Coffee, pastries &amp; breakfast
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/r/kaffa-house-cafe?t=kaffa_t01_9f8e7d6c5b4a3210fedcba98"
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#B45309] px-4 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
                >
                  Open Menu
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/admin/kaffa-house-cafe"
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-card px-4 text-sm font-semibold hover:bg-muted transition-colors"
                >
                  Staff View
                </Link>
              </CardContent>
            </Card>

            <Card className="overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/seed/logo-zoma.svg"
                    alt="Zoma Bistro & Grill"
                    className="h-12 w-12 rounded-2xl"
                  />
                  <div>
                    <CardTitle>Zoma Bistro &amp; Grill</CardTitle>
                    <CardDescription className="flex items-center gap-1.5">
                      <UtensilsCrossed className="h-3.5 w-3.5" />
                      Traditional dishes, grill &amp; drinks
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/r/zoma-bistro?t=zoma_t01_1a2b3c4d5e6f708192a3b4c5"
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
                >
                  Open Menu
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/admin/zoma-bistro"
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-card px-4 text-sm font-semibold hover:bg-muted transition-colors"
                >
                  Staff View
                </Link>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Simple Owner Footer Link */}
        <footer className="border-t border-border pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-muted-foreground">
          <p>Managing multiple restaurants or hotels?</p>
          <Link
            href="/super-admin"
            className="inline-flex items-center gap-1.5 font-semibold text-foreground hover:text-[var(--brand-primary)] transition-colors"
          >
            Open Venue Manager
            <ArrowRight className="h-4 w-4" />
          </Link>
        </footer>
      </main>
    </div>
  );
}
