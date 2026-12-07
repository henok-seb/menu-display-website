import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { LocalizedText } from "@/types/database";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(
  amount: number,
  currency = "ETB",
  locale = "en-US"
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    if (currency === "ETB") {
      return `ETB ${safeAmount.toLocaleString(locale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    }
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeAmount);
  } catch {
    return `${currency} ${safeAmount.toFixed(2)}`;
  }
}

export function getLocalizedText(
  text: LocalizedText | string | null | undefined,
  locale = "en"
): string {
  if (!text) return "";
  if (typeof text === "string") return text;
  return text[locale] || text.en || Object.values(text).find(Boolean) || "";
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
