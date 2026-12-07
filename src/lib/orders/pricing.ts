import type {
  LocalizedText,
  MenuItem,
  SelectedModifier,
} from "@/types/database";

export interface OrderLineInput {
  item_id: string;
  quantity: number;
  selected_option_ids: Array<{ group_id: string; option_id: string }>;
  notes?: string;
}

export interface ComputedOrderLine {
  item_id: string;
  item_name_snapshot: LocalizedText;
  unit_price: number;
  quantity: number;
  selected_modifiers: SelectedModifier[];
  line_total: number;
  notes: string | null;
}

export interface ComputedOrderTotals {
  lines: ComputedOrderLine[];
  subtotal: number;
  tax_amount: number;
  service_charge_amount: number;
  total_amount: number;
}

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

export function computeServerOrderTotals(
  catalogItems: MenuItem[],
  requestedLines: OrderLineInput[],
  taxRate: number,
  serviceChargeRate: number
): ComputedOrderTotals {
  const itemMap = new Map(catalogItems.map((i) => [i.id, i]));
  const computedLines: ComputedOrderLine[] = [];

  for (const reqLine of requestedLines) {
    const dbItem = itemMap.get(reqLine.item_id);
    if (!dbItem) {
      throw new Error(`Item not found: ${reqLine.item_id}`);
    }
    if (!dbItem.is_available || dbItem.is_sold_out) {
      throw new Error(`Item "${dbItem.name_i18n.en}" is currently sold out.`);
    }

    const selectedModifiers: SelectedModifier[] = [];
    const groups = dbItem.modifiers ?? [];

    for (const reqMod of reqLine.selected_option_ids) {
      const group = groups.find((g) => g.id === reqMod.group_id);
      if (!group) continue;
      const opt = group.options.find((o) => o.id === reqMod.option_id);
      if (!opt) continue;
      selectedModifiers.push({
        group_id: group.id,
        group_name: group.name_i18n,
        option_id: opt.id,
        option_name: opt.name_i18n,
        price_delta: Number(opt.price_delta),
      });
    }

    for (const group of groups) {
      if (group.required) {
        const count = selectedModifiers.filter(
          (m) => m.group_id === group.id
        ).length;
        if (count === 0) {
          throw new Error(
            `Please select an option for "${group.name_i18n.en}" on ${dbItem.name_i18n.en}.`
          );
        }
      }
    }

    const modDelta = selectedModifiers.reduce((s, m) => s + m.price_delta, 0);
    const unitPrice = roundMoney(Number(dbItem.price) + modDelta);
    const lineTotal = roundMoney(unitPrice * reqLine.quantity);

    computedLines.push({
      item_id: dbItem.id,
      item_name_snapshot: dbItem.name_i18n,
      unit_price: unitPrice,
      quantity: reqLine.quantity,
      selected_modifiers: selectedModifiers,
      line_total: lineTotal,
      notes: reqLine.notes?.trim() || null,
    });
  }

  const subtotal = roundMoney(
    computedLines.reduce((sum, l) => sum + l.line_total, 0)
  );
  const tax_amount = roundMoney(subtotal * Math.max(0, taxRate));
  const service_charge_amount = roundMoney(
    subtotal * Math.max(0, serviceChargeRate)
  );
  const total_amount = roundMoney(
    subtotal + tax_amount + service_charge_amount
  );

  return {
    lines: computedLines,
    subtotal,
    tax_amount,
    service_charge_amount,
    total_amount,
  };
}
