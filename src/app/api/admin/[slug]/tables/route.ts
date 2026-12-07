import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { z } from "zod";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";

const tableCreateSchema = z.object({
  table_number: z.string().trim().min(1).max(20),
  label: z.string().trim().max(60).optional().default(""),
  zone: z.string().trim().max(60).optional().default("Main Floor"),
  capacity: z.number().int().min(1).max(50).default(4),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.admin
    .from("tables")
    .select("*")
    .eq("restaurant_id", auth.restaurant.id)
    .order("table_number", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ tables: data ?? [] });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug, ["owner", "manager"]);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = tableCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid table data" },
      { status: 400 }
    );
  }

  const qrToken = crypto.randomBytes(24).toString("hex");

  const { data, error } = await auth.admin
    .from("tables")
    .insert({
      restaurant_id: auth.restaurant.id,
      table_number: parsed.data.table_number,
      label: parsed.data.label || null,
      zone: parsed.data.zone || "Main Floor",
      capacity: parsed.data.capacity,
      qr_token: qrToken,
      token_version: 1,
      is_active: true,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ table: data }, { status: 201 });
}
