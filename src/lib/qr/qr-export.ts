import { encodeQrMatrix } from "@/lib/qr/qr-matrix";

export function buildTableQrUrl(
  baseUrl: string,
  slug: string,
  qrToken: string
): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  return `${cleanBase}/r/${slug}?t=${encodeURIComponent(qrToken)}`;
}

export async function generateQrSvgString(
  url: string,
  brandColor = "#111827"
): Promise<string> {
  const matrix = encodeQrMatrix(url);
  const quiet = 2;
  const total = matrix.length + quiet * 2;

  const rects: string[] = [];
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix.length; c++) {
      if (matrix[r][c]) {
        rects.push(
          `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1"/>`
        );
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="512" height="512" shape-rendering="crispEdges">
  <rect width="100%" height="100%" fill="#FFFFFF"/>
  <g fill="${brandColor || "#111827"}">${rects.join("")}</g>
</svg>`;
}

export async function generateQrDataUrl(
  url: string,
  brandColor = "#111827"
): Promise<string> {
  const svg = await generateQrSvgString(url, brandColor);
  if (typeof window !== "undefined") {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }
  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}

export async function svgStringToPngBlob(
  svgString: string,
  size = 640
): Promise<Blob> {
  const img = new Image();
  const svgBlob = new Blob([svgString], {
    type: "image/svg+xml;charset=utf-8",
  });
  const url = URL.createObjectURL(svgBlob);

  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Failed to rasterize QR SVG"));
      img.src = url;
    });

    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, 0, 0, size, size);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("PNG conversion failed"))),
        "image/png"
      );
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
