import type { LocalizedText, MenuType } from "@/types/database";

export interface DefaultCategoryTemplate {
  menu_type: MenuType;
  slug: string;
  name_i18n: LocalizedText;
  sort_order: number;
}

export const DEFAULT_FOOD_CATEGORIES: DefaultCategoryTemplate[] = [
  { menu_type: "food", slug: "breakfast", name_i18n: { en: "Breakfast", am: "ቁርስ" }, sort_order: 1 },
  { menu_type: "food", slug: "starters-appetizers", name_i18n: { en: "Starters & Appetizers", am: "መክሰስ እና አፔታይዘር" }, sort_order: 2 },
  { menu_type: "food", slug: "soups", name_i18n: { en: "Soups", am: "ሾርባዎች" }, sort_order: 3 },
  { menu_type: "food", slug: "salads", name_i18n: { en: "Salads", am: "ሰላጣዎች" }, sort_order: 4 },
  { menu_type: "food", slug: "fish-seafood", name_i18n: { en: "Fish & Seafood", am: "አሳ እና የባህር ምግቦች" }, sort_order: 5 },
  { menu_type: "food", slug: "meat-grill", name_i18n: { en: "Meat & Grill", am: "ስጋ እና ጥብስ" }, sort_order: 6 },
  { menu_type: "food", slug: "poultry-chicken", name_i18n: { en: "Poultry & Chicken", am: "ዶሮ እና የዶሮ ምግቦች" }, sort_order: 7 },
  { menu_type: "food", slug: "pasta-pizza", name_i18n: { en: "Pasta & Pizza", am: "ፓስታ እና ፒዛ" }, sort_order: 8 },
  { menu_type: "food", slug: "burgers-sandwiches", name_i18n: { en: "Burgers & Sandwiches", am: "በርገር እና ሳንድዊች" }, sort_order: 9 },
  { menu_type: "food", slug: "vegetarian-vegan", name_i18n: { en: "Vegetarian & Vegan", am: "የፆም እና አትክልት" }, sort_order: 10 },
  { menu_type: "food", slug: "local-traditional", name_i18n: { en: "Local & Traditional Dishes", am: "ባህላዊ ምግቦች" }, sort_order: 11 },
  { menu_type: "food", slug: "sides", name_i18n: { en: "Sides", am: "ተጨማሪ ምግቦች" }, sort_order: 12 },
  { menu_type: "food", slug: "desserts-pastries", name_i18n: { en: "Desserts & Pastries", am: "ጣፋጮች እና ኬኮች" }, sort_order: 13 },
];

export const DEFAULT_DRINK_CATEGORIES: DefaultCategoryTemplate[] = [
  { menu_type: "drink", slug: "hot-drinks", name_i18n: { en: "Hot Drinks", am: "ትኩስ መጠጦች" }, sort_order: 1 },
  { menu_type: "drink", slug: "cold-drinks", name_i18n: { en: "Cold Drinks", am: "ቀዝቃዛ መጠጦች" }, sort_order: 2 },
  { menu_type: "drink", slug: "juices-smoothies", name_i18n: { en: "Juices & Smoothies", am: "ጁስ እና ስሙዚ" }, sort_order: 3 },
  { menu_type: "drink", slug: "soft-drinks", name_i18n: { en: "Soft Drinks", am: "ለስላሳ መጠጦች" }, sort_order: 4 },
  { menu_type: "drink", slug: "alcoholic-drinks", name_i18n: { en: "Alcoholic Drinks", am: "አልኮል መጠጦች" }, sort_order: 5 },
  { menu_type: "drink", slug: "water", name_i18n: { en: "Water", am: "ውሃ" }, sort_order: 6 },
];

export const ALL_DEFAULT_CATEGORIES: DefaultCategoryTemplate[] = [
  ...DEFAULT_FOOD_CATEGORIES,
  ...DEFAULT_DRINK_CATEGORIES,
];
