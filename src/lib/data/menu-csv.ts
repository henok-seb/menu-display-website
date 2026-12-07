import type { Category, MenuItem } from "@/types/database";

export interface CsvMenuRow {
  category_slug: string;
  category_name_en: string;
  menu_type: "food" | "drink";
  name_en: string;
  name_am: string;
  description_en: string;
  description_am: string;
  price: number;
  is_sold_out: boolean;
  is_popular: boolean;
  is_chef_special: boolean;
  is_new: boolean;
}

const CSV_HEADERS = [
  "category_slug",
  "category_name_en",
  "menu_type",
  "name_en",
  "name_am",
  "description_en",
  "description_am",
  "price",
  "is_sold_out",
  "is_popular",
  "is_chef_special",
  "is_new",
] as const;

function escapeCsvCell(value: string | number | boolean): string {
  const s = String(value ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function serializeMenuToCsv(
  categories: Category[],
  items: MenuItem[]
): string {
  const catById = new Map(categories.map((c) => [c.id, c]));
  const lines: string[] = [CSV_HEADERS.join(",")];

  for (const item of items) {
    const cat = catById.get(item.category_id);
    const row = [
      cat?.slug ?? "uncategorized",
      cat?.name_i18n.en ?? "Uncategorized",
      cat?.menu_type ?? "food",
      item.name_i18n.en ?? "",
      item.name_i18n.am ?? "",
      item.description_i18n.en ?? "",
      item.description_i18n.am ?? "",
      item.price.toFixed(2),
      item.is_sold_out,
      item.is_popular,
      item.is_chef_special,
      item.is_new,
    ];
    lines.push(row.map(escapeCsvCell).join(","));
  }

  return lines.join("\n");
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        current += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current);
  return result.map((s) => s.trim());
}

export function parseCsvMenu(csvText: string): CsvMenuRow[] {
  const rawLines = csvText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (rawLines.length < 2) {
    throw new Error("CSV must include a header row and at least one item row.");
  }

  const headers = parseCsvLine(rawLines[0]).map((h) => h.toLowerCase());
  const indexOf = (name: string) => headers.indexOf(name);

  if (indexOf("name_en") === -1 || indexOf("price") === -1) {
    throw new Error("CSV must include at least 'name_en' and 'price' columns.");
  }

  const rows: CsvMenuRow[] = [];
  for (let i = 1; i < rawLines.length; i++) {
    const cols = parseCsvLine(rawLines[i]);
    const get = (col: string, fallback = "") => {
      const idx = indexOf(col);
      return idx >= 0 && cols[idx] !== undefined ? cols[idx] : fallback;
    };

    const nameEn = get("name_en");
    if (!nameEn) continue;

    const price = Number.parseFloat(get("price", "0"));
    if (!Number.isFinite(price) || price < 0) {
      throw new Error(`Invalid price on CSV line ${i + 1}`);
    }

    const menuTypeRaw = get("menu_type", "food").toLowerCase();
    const menuType: "food" | "drink" = menuTypeRaw === "drink" ? "drink" : "food";

    rows.push({
      category_slug: get("category_slug", "starters-appetizers") || "starters-appetizers",
      category_name_en: get("category_name_en", "Menu"),
      menu_type: menuType,
      name_en: nameEn,
      name_am: get("name_am"),
      description_en: get("description_en"),
      description_am: get("description_am"),
      price,
      is_sold_out: get("is_sold_out").toLowerCase() === "true",
      is_popular: get("is_popular").toLowerCase() === "true",
      is_chef_special: get("is_chef_special").toLowerCase() === "true",
      is_new: get("is_new").toLowerCase() === "true",
    });
  }

  return rows;
}
