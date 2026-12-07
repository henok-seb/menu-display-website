import Link from "next/link";
import {
  BarChart3,
  ClipboardList,
  History,
  QrCode,
  Settings,
  Utensils,
} from "lucide-react";
import { requireRestaurantAccess } from "@/lib/auth/session";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { SignOutButton } from "@/components/admin/sign-out-button";
import { RealtimeAlertProvider } from "@/components/admin/realtime-alert-provider";

export default async function AdminRestaurantLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { auth, restaurant, role } = await requireRestaurantAccess(slug);

  const navItems = [
    { href: `/admin/${slug}/orders`, label: "Live Orders", icon: ClipboardList },
    { href: `/admin/${slug}/menu`, label: "Menu Studio", icon: Utensils },
    { href: `/admin/${slug}/tables`, label: "Tables & QR", icon: QrCode },
    { href: `/admin/${slug}/analytics`, label: "Analytics", icon: BarChart3 },
    { href: `/admin/${slug}/history`, label: "History", icon: History },
    { href: `/admin/${slug}/settings`, label: "Settings", icon: Settings },
  ];

  return (
    <div
      className="min-h-screen bg-background text-foreground flex flex-col md:flex-row"
      style={{ "--brand-primary": restaurant.brand_color } as React.CSSProperties}
    >
      <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-border bg-card">
        <div className="p-4 flex items-center justify-between md:justify-start gap-3 border-b border-border">
          <div className="flex items-center gap-2.5 min-w-0">
            {restaurant.logo_url ? (
              <img
                src={restaurant.logo_url}
                alt={restaurant.name}
                className="h-9 w-9 rounded-xl object-cover shrink-0"
              />
            ) : (
              <div className="h-9 w-9 rounded-xl bg-[var(--brand-primary)] shrink-0" />
            )}
            <div className="min-w-0">
              <p className="font-bold text-sm truncate">{restaurant.name}</p>
              <Badge variant="outline" className="text-[10px] capitalize mt-0.5">
                {role.replace("_", " ")}
              </Badge>
            </div>
          </div>
          <div className="md:hidden flex items-center gap-2">
            <ThemeToggle />
          </div>
        </div>

        <nav className="p-2.5 flex md:flex-col gap-1 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex flex-col gap-2 p-4 mt-auto border-t border-border">
          <p className="text-xs text-muted-foreground truncate">{auth.user.email}</p>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <SignOutButton />
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-4 sm:p-6">
        <RealtimeAlertProvider
          restaurantId={restaurant.id}
          slug={slug}
          currency={restaurant.currency}
        >
          {children}
        </RealtimeAlertProvider>
      </main>
    </div>
  );
}
