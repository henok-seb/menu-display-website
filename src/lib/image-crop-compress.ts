export interface ProcessedImageResult {
  blob: Blob;
  previewUrl: string;
  blurDataUrl: string;
  width: number;
  height: number;
}

/**
 * Crops an uploaded image file to 4:3 (with optional zoom & pan offset),
 * resizes to max 960x720, compresses to WebP, and creates a tiny blur placeholder.
 */
export async function cropAndCompressImage(
  file: File,
  options: {
    aspectRatio?: number;
    maxWidth?: number;
    quality?: number;
    zoom?: number;
    offsetX?: number; // -1 to 1
    offsetY?: number; // -1 to 1
  } = {}
): Promise<ProcessedImageResult> {
  const {
    aspectRatio = 4 / 3,
    maxWidth = 960,
    quality = 0.82,
    zoom = 1,
    offsetX = 0,
    offsetY = 0,
  } = options;

  const img = await loadImageFromFile(file);

  const srcRatio = img.width / img.height;
  let cropW = img.width;
  let cropH = img.height;

  if (srcRatio > aspectRatio) {
    cropW = img.height * aspectRatio;
  } else {
    cropH = img.width / aspectRatio;
  }

  const zoomedW = cropW / Math.max(1, zoom);
  const zoomedH = cropH / Math.max(1, zoom);

  const maxShiftX = Math.max(0, (img.width - zoomedW) / 2);
  const maxShiftY = Math.max(0, (img.height - zoomedH) / 2);

  const sx = (img.width - zoomedW) / 2 + offsetX * maxShiftX;
  const sy = (img.height - zoomedH) / 2 + offsetY * maxShiftY;

  const targetW = Math.min(maxWidth, Math.round(zoomedW));
  const targetH = Math.round(targetW / aspectRatio);

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is unavailable.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, sx, sy, zoomedW, zoomedH, 0, 0, targetW, targetH);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("WebP encoding failed"))),
      "image/webp",
      quality
    );
  });

  // Generate 16x12 tiny blur data URL
  const blurCanvas = document.createElement("canvas");
  blurCanvas.width = 16;
  blurCanvas.height = 12;
  const blurCtx = blurCanvas.getContext("2d");
  blurCtx?.drawImage(canvas, 0, 0, 16, 12);
  const blurDataUrl = blurCanvas.toDataURL("image/webp", 0.5);

  const previewUrl = URL.createObjectURL(blob);

  return {
    blob,
    previewUrl,
    blurDataUrl,
    width: targetW,
    height: targetH,
  };
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read image file."));
    };
    img.src = objectUrl;
  });
}
