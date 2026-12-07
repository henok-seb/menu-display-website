import { NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

const DEMO_ACCOUNTS = [
  {
    email: "owner@kaffa.demo",
    password: "DemoPassword123!",
    display_name: "Abebe Bikila (Owner)",
    restaurant_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1",
    role: "owner" as const,
  },
  {
    email: "manager@zoma.demo",
    password: "DemoPassword123!",
    display_name: "Sara Tadesse (Manager)",
    restaurant_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2",
    role: "manager" as const,
  },
  {
    email: "staff@zoma.demo",
    password: "DemoPassword123!",
    display_name: "Dawit Tesfaye (Kitchen/Waiter)",
    restaurant_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2",
    role: "staff" as const,
  },
  {
    email: "superadmin@bistroflow.app",
    password: "DemoPassword123!",
    display_name: "Platform Super-Admin",
    is_super_admin: true,
  },
];

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") {
    const setupSecret = process.env.DEMO_SETUP_SECRET;
    const headerSecret = request.headers.get("x-setup-secret");
    if (!setupSecret || headerSecret !== setupSecret) {
      return NextResponse.json(
        { error: "Demo setup is disabled in production." },
        { status: 403 }
      );
    }
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured." },
      { status: 400 }
    );
  }

  try {
    const admin = createAdminSupabaseClient();
    const results: Array<{ email: string; status: string }> = [];

    for (const account of DEMO_ACCOUNTS) {
      const { data: existingList } = await admin.auth.admin.listUsers();
      let userId = existingList?.users.find(
        (u) => u.email?.toLowerCase() === account.email.toLowerCase()
      )?.id;

      if (!userId) {
        const { data: created, error: createError } =
          await admin.auth.admin.createUser({
            email: account.email,
            password: account.password,
            email_confirm: true,
          });
        if (createError || !created.user) {
          results.push({
            email: account.email,
            status: `error: ${createError?.message ?? "unknown"}`,
          });
          continue;
        }
        userId = created.user.id;
      }

      if ("is_super_admin" in account && account.is_super_admin) {
        await admin.from("platform_admins").upsert({
          user_id: userId,
          email: account.email,
          display_name: account.display_name,
        });
      } else if ("restaurant_id" in account && account.restaurant_id) {
        await admin.from("restaurant_members").upsert(
          {
            restaurant_id: account.restaurant_id,
            user_id: userId,
            role: account.role,
            display_name: account.display_name,
            is_active: true,
          },
          { onConflict: "restaurant_id,user_id" }
        );
      }

      results.push({ email: account.email, status: "ready" });
    }

    return NextResponse.json({ ok: true, accounts: results });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to setup demo users" },
      { status: 500 }
    );
  }
}
