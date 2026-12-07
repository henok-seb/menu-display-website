import { describe, expect, it } from "vitest";
import { itemCreateSchema, categoryCreateSchema } from "@/lib/validations/menu";
import { parseCsvMenu, serializeMenuToCsv } from "@/lib/data/menu-csv";
import { DEMO_VENUES } from "@/lib/data/demo-seed";

describe("Phase 2 menu schemas, CSV, and seed validation", () => {
  it("validates category creation schema", () => {
    const valid = categoryCreateSchema.safeParse({
      menu_type: "food",
      name_i18n: { en: "Breakfast", am: "ቁርስ" },
    });
    expect(valid.success).toBe(true);
  });

  it("enforces maximum 2 images per menu item", () => {
    const tooManyImages = itemCreateSchema.safeParse({
      category_id: "ac000000-0000-0000-0000-000000000001",
      name_i18n: { en: "Chechebsa" },
      description_i18n: { en: "Warm spiced flatbread" },
      price: 340,
      images: [
        { storage_path: "a", url: "/a.webp", sort_order: 0 },
        { storage_path: "b", url: "/b.webp", sort_order: 1 },
        { storage_path: "c", url: "/c.webp", sort_order: 1 },
      ],
    });
    expect(tooManyImages.success).toBe(false);
  });

  it("roundtrips menu items through CSV serialization and parsing", () => {
    const kaffa = DEMO_VENUES["kaffa-house-cafe"];
    const csv = serializeMenuToCsv(kaffa.categories, kaffa.items);
    const parsed = parseCsvMenu(csv);
    expect(parsed.length).toBe(kaffa.items.length);
    expect(parsed[0].name_en).toBe("Artisan Chechebsa");
    expect(parsed[0].price).toBe(340);
  });
});
