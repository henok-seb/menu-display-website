import { describe, expect, it } from "vitest";
import { loadMenuBundleBySlug } from "@/lib/data/menu";
import { buildLineKey } from "@/store/cart-store";

describe("Phase 3 customer menu & QR token validation", () => {
  it("detects valid table token and rejects spoofed token", async () => {
    const validBundle = await loadMenuBundleBySlug("kaffa-house-cafe", {
      tableToken: "kaffa_t01_9f8e7d6c5b4a3210fedcba98",
    });
    expect(validBundle?.detectedTable?.table_number).toBe("01");

    const spoofedBundle = await loadMenuBundleBySlug("kaffa-house-cafe", {
      tableToken: "fake_table_01",
    });
    expect(spoofedBundle?.detectedTable).toBeNull();
  });

  it("builds stable cart line keys separating different modifiers and notes", () => {
    const k1 = buildLineKey("item-1", [], "no onions");
    const k2 = buildLineKey("item-1", [], "  NO ONIONS ");
    const k3 = buildLineKey("item-1", [], "extra spicy");
    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);
  });
});
