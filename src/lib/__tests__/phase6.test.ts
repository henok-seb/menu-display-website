import { describe, expect, it } from "vitest";
import {
  buildTableQrUrl,
  generateQrDataUrl,
  generateQrSvgString,
} from "@/lib/qr/qr-export";
import { encodeQrMatrix } from "@/lib/qr/qr-matrix";

describe("Phase 6 table QR generation", () => {
  it("builds secure table QR URL with token", () => {
    expect(
      buildTableQrUrl("https://bistroflow.app/", "zoma-bistro", "tok_abc123")
    ).toBe("https://bistroflow.app/r/zoma-bistro?t=tok_abc123");
  });

  it("encodes valid ISO/IEC 18004 QR matrix with finder patterns", () => {
    const url = buildTableQrUrl(
      "http://localhost:3000",
      "kaffa-house-cafe",
      "kaffa_t01_9f8e7d6c5b4a3210fedcba98"
    );
    const matrix = encodeQrMatrix(url);
    const n = matrix.length;
    expect(n).toBeGreaterThanOrEqual(21);
    // Top-left 7x7 finder outer ring corners must be dark
    expect(matrix[0][0]).toBe(true);
    expect(matrix[0][6]).toBe(true);
    expect(matrix[6][0]).toBe(true);
    expect(matrix[3][3]).toBe(true);
    // Top-right finder
    expect(matrix[0][n - 1]).toBe(true);
    // Bottom-left finder
    expect(matrix[n - 1][0]).toBe(true);
  });

  it("renders valid SVG string and data URL for table QR", async () => {
    const url = buildTableQrUrl(
      "http://localhost:3000",
      "kaffa-house-cafe",
      "kaffa_t01_9f8e7d6c5b4a3210fedcba98"
    );
    const dataUrl = await generateQrDataUrl(url, "#B45309");
    expect(dataUrl.startsWith("data:image/svg+xml")).toBe(true);

    const svg = await generateQrSvgString(url, "#B45309");
    expect(svg).toContain("<svg");
    expect(svg).toContain("</svg>");
    expect(svg).toContain("#B45309");
  });
});
