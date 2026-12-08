"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { LocalizedText, SelectedModifier } from "@/types/database";

export interface CartLine {
  lineKey: string;
  restaurantSlug: string;
  itemId: string;
  name_i18n: LocalizedText;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  selectedModifiers: SelectedModifier[];
  notes: string;
}

export const EMPTY_CART: CartLine[] = [];

interface CartState {
  itemsBySlug: Record<string, CartLine[]>;
  customerNotesBySlug: Record<string, string>;
  addItem: (line: Omit<CartLine, "lineKey">) => void;
  updateQuantity: (slug: string, lineKey: string, delta: number) => void;
  removeLine: (slug: string, lineKey: string) => void;
  setCustomerNotes: (slug: string, notes: string) => void;
  clearCart: (slug: string) => void;
}

export function buildLineKey(
  itemId: string,
  modifiers: SelectedModifier[],
  notes: string
): string {
  const modIds = modifiers
    .map((m) => `${m.group_id}:${m.option_id}`)
    .sort()
    .join("|");
  return `${itemId}__${modIds}__${notes.trim().toLowerCase()}`;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      itemsBySlug: {},
      customerNotesBySlug: {},
      addItem: (line) =>
        set((state) => {
          const current = state.itemsBySlug[line.restaurantSlug] ?? [];
          const lineKey = buildLineKey(
            line.itemId,
            line.selectedModifiers,
            line.notes
          );
          const existingIdx = current.findIndex((c) => c.lineKey === lineKey);
          let next: CartLine[];
          if (existingIdx >= 0) {
            next = current.map((c, idx) =>
              idx === existingIdx
                ? { ...c, quantity: c.quantity + line.quantity }
                : c
            );
          } else {
            next = [...current, { ...line, lineKey }];
          }
          return {
            itemsBySlug: {
              ...state.itemsBySlug,
              [line.restaurantSlug]: next,
            },
          };
        }),
      updateQuantity: (slug, lineKey, delta) =>
        set((state) => {
          const current = state.itemsBySlug[slug] ?? [];
          const next = current
            .map((c) =>
              c.lineKey === lineKey ? { ...c, quantity: c.quantity + delta } : c
            )
            .filter((c) => c.quantity > 0);
          return {
            itemsBySlug: {
              ...state.itemsBySlug,
              [slug]: next,
            },
          };
        }),
      removeLine: (slug, lineKey) =>
        set((state) => {
          const current = state.itemsBySlug[slug] ?? [];
          return {
            itemsBySlug: {
              ...state.itemsBySlug,
              [slug]: current.filter((c) => c.lineKey !== lineKey),
            },
          };
        }),
      setCustomerNotes: (slug, notes) =>
        set((state) => ({
          customerNotesBySlug: {
            ...state.customerNotesBySlug,
            [slug]: notes,
          },
        })),
      clearCart: (slug) =>
        set((state) => ({
          itemsBySlug: {
            ...state.itemsBySlug,
            [slug]: [],
          },
          customerNotesBySlug: {
            ...state.customerNotesBySlug,
            [slug]: "",
          },
        })),
    }),
    {
      name: "bistroflow-cart-v1",
    }
  )
);
