import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";

const pushSubSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = pushSubSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid push subscription" }, { status: 400 });
  }

  const { error } = await auth.admin.from("push_subscriptions").upsert(
    {
      restaurant_id: auth.restaurant.id,
      user_id: auth.userId,
      endpoint: parsed.data.endpoint,
      p256dh: parsed.data.keys.p256dh,
      auth: parsed.data.keys.auth,
    },
    { onConflict: "endpoint" }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
