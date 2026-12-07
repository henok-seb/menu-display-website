import { NextResponse } from "next/server";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";
import { reorderSchema } from "@/lib/validations/menu";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug, ["owner", "manager"]);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = reorderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid orderedIds" }, { status: 400 });
  }

  await Promise.all(
    parsed.data.orderedIds.map((id, index) =>
      auth.admin
        .from("categories")
        .update({ sort_order: index + 1 })
        .eq("id", id)
        .eq("restaurant_id", auth.restaurant.id)
    )
  );

  return NextResponse.json({ ok: true });
}
