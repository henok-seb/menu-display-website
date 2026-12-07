import {
  AlertTriangle,
  Bean,
  Egg,
  Fish,
  Milk,
  Nut,
  Shell,
  Sparkles,
  Wheat,
} from "lucide-react";
import type { Allergen } from "@/types/database";
import { getLocalizedText } from "@/lib/utils";

const ICON_MAP = {
  wheat: Wheat,
  milk: Milk,
  nut: Nut,
  egg: Egg,
  fish: Fish,
  shell: Shell,
  bean: Bean,
  sparkles: Sparkles,
} as const;

export function AllergenBadge({
  allergen,
  locale,
  compact = false,
}: {
  allergen: Allergen;
  locale: string;
  compact?: boolean;
}) {
  const Icon =
    ICON_MAP[allergen.icon_key as keyof typeof ICON_MAP] ?? AlertTriangle;
  const label = getLocalizedText(allergen.name_i18n, locale);

  return (
    <span
      title={label}
      className="inline-flex items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300"
    >
      <Icon className="h-3 w-3 shrink-0" />
      {!compact && <span>{label}</span>}
      {compact && <span className="sr-only">{label}</span>}
    </span>
  );
}
