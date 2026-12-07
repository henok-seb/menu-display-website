import { NextResponse } from "next/server";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";
import { customTagSchema } from "@/lib/validations/menu";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.admin
    .from("tags")
    .select("*")
    .or(`restaurant_id.is.null,restaurant_id.eq.${auth.restaurant.id}`)
    .order("code", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ tags: data });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug, ["owner", "manager"]);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = customTagSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid tag" },
      { status: 400 }
    );
  }

  const { data, error } = await auth.admin
    .from("tags")
    .insert({
      restaurant_id: auth.restaurant.id,
      code: parsed.data.code,
      name_i18n: parsed.data.name_i18n,
      color: parsed.data.color,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ tag: data }, { status: 201 });
}
