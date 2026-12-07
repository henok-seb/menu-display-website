import { NextResponse } from "next/server";
import { authorizeRestaurantApi } from "@/lib/auth/api-guard";

const ALLOWED_TYPES = new Set(["image/webp", "image/jpeg", "image/png", "image/avif"]);

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const auth = await authorizeRestaurantApi(slug, ["owner", "manager"]);
  if (!auth.ok) return auth.response;

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");
  const bucket = formData?.get("bucket") === "restaurant-logos"
    ? "restaurant-logos"
    : "menu-images";

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Image file is required" }, { status: 400 });
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Unsupported image format. Use WebP, JPEG, PNG, or AVIF." },
      { status: 400 }
    );
  }

  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json(
      { error: "File exceeds 5MB limit." },
      { status: 400 }
    );
  }

  const ext = file.type.split("/")[1] || "webp";
  const storagePath = `${auth.restaurant.id}/${crypto.randomUUID()}.${ext}`;
  const arrayBuffer = await file.arrayBuffer();

  const { error: uploadError } = await auth.admin.storage
    .from(bucket)
    .upload(storagePath, arrayBuffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const { data: publicUrlData } = auth.admin.storage
    .from(bucket)
    .getPublicUrl(storagePath);

  return NextResponse.json({
    storage_path: storagePath,
    url: publicUrlData.publicUrl,
  });
}
