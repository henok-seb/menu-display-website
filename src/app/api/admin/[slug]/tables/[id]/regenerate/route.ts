import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  const { slug, id } = await params;
  const auth = await authorizeRestaurantApi(slug, ["owner", "manager"]);
  if (!auth.ok) return auth.response;

  const { data: existing } = await auth.admin
    .from("tables")
    .select("token_version")
    .eq("id", id)
    .eq("restaurant_id", auth.restaurant.id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }

  const nextToken = crypto.randomBytes(24).toString("hex");
  const { data, error } = await auth.admin
    .from("tables")
    .update({
      qr_token: nextToken,
      token_version: (existing.token_version ?? 1) + 1,
    })
    .eq("id", id)
    .eq("restaurant_id", auth.restaurant.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ table: data });
}
