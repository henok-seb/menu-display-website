import { describe, expect, it } from "vitest";
import { formatCurrency, getLocalizedText, slugify } from "@/lib/utils";
import {
  DEFAULT_DRINK_CATEGORIES,
  DEFAULT_FOOD_CATEGORIES,
} from "@/lib/constants/default-categories";

describe("Phase 1 core utilities & defaults", () => {
  it("formats ETB currency consistently", () => {
    expect(formatCurrency(450, "ETB")).toBe("ETB 450.00");
    expect(formatCurrency(1250.5, "ETB")).toBe("ETB 1,250.50");
  });

  it("resolves localized text with English fallback", () => {
    const label = { en: "Breakfast", am: "ቁርስ" };
    expect(getLocalizedText(label, "am")).toBe("ቁርስ");
    expect(getLocalizedText(label, "fr")).toBe("Breakfast");
  });

  it("slugifies category and restaurant names cleanly", () => {
    expect(slugify("Kaffa House Cafe!")).toBe("kaffa-house-cafe");
  });

  it("provides all 13 default food categories and 6 default drink categories", () => {
    expect(DEFAULT_FOOD_CATEGORIES).toHaveLength(13);
    expect(DEFAULT_DRINK_CATEGORIES).toHaveLength(6);
  });
});
