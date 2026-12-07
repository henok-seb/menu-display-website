import { Clock, Coffee, Droplets, Flame, Wine } from "lucide-react";
import type { MacroLevel, NutritionInfo } from "@/types/database";

const LEVEL_SHORT: Record<MacroLevel, string> = {
  low: "Low",
  med: "Med",
  high: "High",
};

const DRINK_TYPE_LABELS: Record<string, string> = {
  hot: "Hot",
  cold: "Cold",
  soft: "Soft",
  hard_alcoholic: "Alcoholic",
};

export function NutritionBadges({
  nutrition,
  detailed = false,
}: {
  nutrition: NutritionInfo | null | undefined;
  detailed?: boolean;
}) {
  if (!nutrition) return null;

  if (nutrition.item_kind === "food") {
    return (
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        {nutrition.carb_level && (
          <span className="rounded-md bg-muted px-2 py-0.5 font-medium text-muted-foreground">
            Carbs: <strong className="text-foreground">{LEVEL_SHORT[nutrition.carb_level]}</strong>
          </span>
        )}
        {nutrition.fat_level && (
          <span className="rounded-md bg-muted px-2 py-0.5 font-medium text-muted-foreground">
            Fat: <strong className="text-foreground">{LEVEL_SHORT[nutrition.fat_level]}</strong>
          </span>
        )}
        {nutrition.protein_level && (
          <span className="rounded-md bg-muted px-2 py-0.5 font-medium text-muted-foreground">
            Protein: <strong className="text-foreground">{LEVEL_SHORT[nutrition.protein_level]}</strong>
          </span>
        )}
        {detailed && nutrition.calories != null && (
          <span className="rounded-md bg-muted px-2 py-0.5 font-medium text-foreground">
            {nutrition.calories} kcal
          </span>
        )}
        {nutrition.spice_level != null && nutrition.spice_level > 0 && (
          <span
            className="inline-flex items-center gap-0.5 rounded-md bg-red-500/10 px-2 py-0.5 font-medium text-red-600 dark:text-red-300"
            aria-label={`Spice level ${nutrition.spice_level} of 3`}
          >
            {Array.from({ length: nutrition.spice_level }).map((_, i) => (
              <Flame key={i} className="h-3 w-3 fill-current" />
            ))}
          </span>
        )}
        {nutrition.prep_time_mins != null && (
          <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-muted-foreground">
            <Clock className="h-3 w-3" />
            {nutrition.prep_time_mins}m
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
      {nutrition.drink_type && (
        <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 font-semibold text-foreground">
          {nutrition.drink_type === "hard_alcoholic" ? (
            <Wine className="h-3 w-3 text-purple-500" />
          ) : (
            <Coffee className="h-3 w-3 text-amber-600" />
          )}
          {DRINK_TYPE_LABELS[nutrition.drink_type] ?? nutrition.drink_type}
        </span>
      )}
      {nutrition.sugar_level && (
        <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-muted-foreground">
          <Droplets className="h-3 w-3" />
          Sugar: <strong className="text-foreground">{LEVEL_SHORT[nutrition.sugar_level]}</strong>
        </span>
      )}
      {nutrition.caffeine_level && nutrition.caffeine_level !== "none" && (
        <span className="rounded-md bg-muted px-2 py-0.5 text-muted-foreground">
          Caffeine: <strong className="text-foreground capitalize">{nutrition.caffeine_level}</strong>
        </span>
      )}
      {nutrition.abv_percent != null && nutrition.abv_percent > 0 && (
        <span className="rounded-md bg-purple-500/15 px-2 py-0.5 font-semibold text-purple-700 dark:text-purple-300">
          {nutrition.abv_percent}% ABV
        </span>
      )}
    </div>
  );
}
