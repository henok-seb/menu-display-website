import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";

const openingDaySchema = z.object({
  open: z.string(),
  close: z.string(),
  closed: z.boolean(),
});

const settingsSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description_i18n: z.object({
    en: z.string().max(400).default(""),
    am: z.string().max(400).optional().default(""),
  }),
  logo_url: z.string().nullable().optional(),
  brand_color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  currency: z.string().trim().min(3).max(6).toUpperCase(),
  tax_rate: z.number().min(0).max(1),
  service_charge_rate: z.number().min(0).max(1),
  allow_pay_at_table: z.boolean(),
  default_locale: z.string().min(2).max(8),
  supported_locales: z.array(z.string().min(2).max(8)).min(1),
  opening_hours: z.record(z.string(), openingDaySchema).optional(),
  notification_prefs: z
    .object({
      sound_enabled: z.boolean(),
      web_push_enabled: z.boolean(),
      telegram_enabled: z.boolean(),
    })
    .optional(),
  telegram_chat_id: z.string().trim().max(80).nullable().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug, ["owner", "manager"]);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid settings" },
      { status: 400 }
    );
  }

  const { data, error } = await auth.admin
    .from("restaurants")
    .update(parsed.data)
    .eq("id", auth.restaurant.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ restaurant: data });
}
