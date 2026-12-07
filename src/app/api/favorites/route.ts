import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createAdminSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

const favoriteSchema = z.object({
  restaurant_id: z.string().uuid(),
  item_id: z.string().uuid(),
  device_token: z.string().min(8).max(120),
  liked: z.boolean(),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = favoriteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid favorite payload" }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "local" });
  }

  const admin = createAdminSupabaseClient();
  const { restaurant_id, item_id, device_token, liked } = parsed.data;

  if (liked) {
    await admin.from("favorites").upsert(
      { restaurant_id, item_id, device_token },
      { onConflict: "restaurant_id,item_id,device_token" }
    );
  } else {
    await admin
      .from("favorites")
      .delete()
      .eq("restaurant_id", restaurant_id)
      .eq("item_id", item_id)
      .eq("device_token", device_token);
  }

  return NextResponse.json({ ok: true });
}
