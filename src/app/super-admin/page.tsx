import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { getAuthContext } from "@/lib/auth/session";
import {
  createAdminSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { SuperAdminClient } from "@/components/admin/super-admin-client";
import type { Restaurant } from "@/types/database";

export default async function SuperAdminPage() {
  if (!isSupabaseConfigured()) {
    redirect("/admin");
  }

  const auth = await getAuthContext();
  if (!auth) {
    redirect("/login?next=/super-admin");
  }

  if (!auth.isPlatformAdmin) {
    redirect("/admin?error=forbidden");
  }

  const admin = createAdminSupabaseClient();
  const { data: restaurants } = await admin
    .from("restaurants")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                Platform Super-Admin
              </h1>
              <p className="text-sm text-muted-foreground">
                Multi-tenant onboarding, branding &amp; subscription management
              </p>
            </div>
          </div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Venues
          </Link>
        </div>

        <SuperAdminClient
          initialRestaurants={(restaurants ?? []) as Restaurant[]}
        />
      </div>
    </div>
  );
}
