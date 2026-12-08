import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Building2, ShieldAlert } from "lucide-react";
import { getAuthContext } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function AdminIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  if (!isSupabaseConfigured()) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Supabase Configuration Required</CardTitle>
            <CardDescription>
              Add your hosted Supabase URL and keys to <code>.env.local</code> to
              enable staff authentication and restaurant dashboards.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white"
            >
              Go to Login
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const auth = await getAuthContext();
  if (!auth) {
    redirect("/login?next=/admin");
  }

  if (auth.memberships.length === 1 && !auth.isPlatformAdmin && !error) {
    redirect(`/admin/${auth.memberships[0].restaurant.slug}`);
  }

  return (
    <div className="min-h-screen bg-background px-4 py-12">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Select Venue</h1>
            <p className="text-sm text-muted-foreground">
              Signed in as {auth.user.email}
            </p>
          </div>
          {auth.isPlatformAdmin && (
            <Link
              href="/super-admin"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold hover:bg-muted"
            >
              Super-Admin Console
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        {error === "forbidden" && (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-700 dark:text-red-300">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            You do not have permission for that section or venue.
          </div>
        )}

        {auth.memberships.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>No Restaurant Assigned</CardTitle>
              <CardDescription>
                Your account is authenticated (User ID: <code>{auth.user.id}</code>),
                but it has not been linked to a restaurant in{" "}
                <code>restaurant_members</code> yet.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {auth.memberships.map((m) => (
              <Link
                key={m.id}
                href={`/admin/${m.restaurant.slug}`}
                className="group"
              >
                <Card className="h-full transition-colors group-hover:border-[var(--brand-primary)]">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <Building2 className="h-5 w-5 text-[var(--brand-primary)]" />
                        <CardTitle>{m.restaurant.name}</CardTitle>
                      </div>
                      <Badge variant="secondary" className="capitalize">
                        {m.role}
                      </Badge>
                    </div>
                    <CardDescription>/{m.restaurant.slug}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex items-center justify-between text-sm font-medium text-[var(--brand-primary)]">
                    <span>Open Dashboard</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
