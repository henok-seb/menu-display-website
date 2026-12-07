import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";

const tableUpdateSchema = z.object({
  table_number: z.string().trim().min(1).max(20).optional(),
  label: z.string().trim().max(60).nullable().optional(),
  zone: z.string().trim().max(60).nullable().optional(),
  capacity: z.number().int().min(1).max(50).optional(),
  is_active: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  const { slug, id } = await params;
  const auth = await authorizeRestaurantApi(slug, ["owner", "manager"]);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = tableUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  }

  const { data, error } = await auth.admin
    .from("tables")
    .update(parsed.data)
    .eq("id", id)
    .eq("restaurant_id", auth.restaurant.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ table: data });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  const { slug, id } = await params;
  const auth = await authorizeRestaurantApi(slug, ["owner", "manager"]);
  if (!auth.ok) return auth.response;

  const { error } = await auth.admin
    .from("tables")
    .delete()
    .eq("id", id)
    .eq("restaurant_id", auth.restaurant.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
