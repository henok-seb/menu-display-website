import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createAdminSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

const reviewSchema = z.object({
  restaurant_id: z.string().uuid(),
  item_id: z.string().uuid().nullable().optional(),
  order_id: z.string().uuid().nullable().optional(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional().default(""),
  author_name: z.string().trim().max(80).optional().default("Guest"),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid review" },
      { status: 400 }
    );
  }

  const d = parsed.data;

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        review: {
          id: crypto.randomUUID(),
          restaurant_id: d.restaurant_id,
          item_id: d.item_id ?? null,
          order_id: d.order_id ?? null,
          session_id: null,
          rating: d.rating,
          comment: d.comment || null,
          author_name: d.author_name || "Guest",
          is_visible: true,
          created_at: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  }

  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("reviews")
    .insert({
      restaurant_id: d.restaurant_id,
      item_id: d.item_id ?? null,
      order_id: d.order_id ?? null,
      rating: d.rating,
      comment: d.comment || null,
      author_name: d.author_name || "Guest",
      is_visible: true,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ review: data }, { status: 201 });
}
