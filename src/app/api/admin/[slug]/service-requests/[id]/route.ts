import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";

const schema = z.object({
  status: z.enum(["pending", "acknowledged", "resolved"]),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  const { slug, id } = await params;
  const auth = await authorizeRestaurantApi(slug);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const updates: Record<string, unknown> = { status: parsed.data.status };
  if (parsed.data.status === "resolved") {
    updates.resolved_at = new Date().toISOString();
    updates.resolved_by = auth.userId;
  }

  const { data, error } = await auth.admin
    .from("service_requests")
    .update(updates)
    .eq("id", id)
    .eq("restaurant_id", auth.restaurant.id)
    .select("*, table:tables(id, table_number, label, zone)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ serviceRequest: data });
}
