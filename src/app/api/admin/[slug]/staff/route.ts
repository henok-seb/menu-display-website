import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";

const addStaffSchema = z.object({
  email: z.string().email(),
  display_name: z.string().trim().min(2).max(80),
  role: z.enum(["owner", "manager", "staff"]),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug, ["owner", "manager"]);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.admin
    .from("restaurant_members")
    .select("*")
    .eq("restaurant_id", auth.restaurant.id)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ members: data ?? [] });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug, ["owner"]);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = addStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid staff member" },
      { status: 400 }
    );
  }

  const { data: userList } = await auth.admin.auth.admin.listUsers();
  let userId = userList?.users.find(
    (u) => u.email?.toLowerCase() === parsed.data.email.toLowerCase()
  )?.id;

  if (!userId) {
    const tempPass = crypto.randomUUID();
    const { data: created, error: createErr } =
      await auth.admin.auth.admin.createUser({
        email: parsed.data.email,
        password: tempPass,
        email_confirm: true,
      });
    if (createErr || !created.user) {
      return NextResponse.json(
        { error: createErr?.message ?? "Could not create user" },
        { status: 400 }
      );
    }
    userId = created.user.id;
  }

  const { data, error } = await auth.admin
    .from("restaurant_members")
    .upsert(
      {
        restaurant_id: auth.restaurant.id,
        user_id: userId,
        role: parsed.data.role,
        display_name: parsed.data.display_name,
        is_active: true,
      },
      { onConflict: "restaurant_id,user_id" }
    )
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ member: data }, { status: 201 });
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug, ["owner"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const memberId = searchParams.get("memberId");
  if (!memberId) {
    return NextResponse.json({ error: "memberId required" }, { status: 400 });
  }

  const { error } = await auth.admin
    .from("restaurant_members")
    .delete()
    .eq("id", memberId)
    .eq("restaurant_id", auth.restaurant.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
