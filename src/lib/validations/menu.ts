import { z } from "zod";

export const localizedTextSchema = z.object({
  en: z.string().trim().min(1, "English name is required").max(160),
  am: z.string().trim().max(200).optional().default(""),
});

export const categoryCreateSchema = z.object({
  menu_type: z.enum(["food", "drink"]),
  name_i18n: localizedTextSchema,
  slug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens")
    .optional(),
  sort_order: z.number().int().min(0).optional(),
  is_visible: z.boolean().optional().default(true),
});

export const categoryUpdateSchema = categoryCreateSchema.partial();

export const reorderSchema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1),
});

export const modifierOptionSchema = z.object({
  id: z.string().min(1),
  name_i18n: localizedTextSchema,
  price_delta: z.number().min(0).max(100000),
});

export const modifierGroupSchema = z.object({
  id: z.string().min(1),
  name_i18n: localizedTextSchema,
  required: z.boolean().default(false),
  max_select: z.number().int().min(1).max(10).default(1),
  options: z.array(modifierOptionSchema).min(1),
});

export const nutritionSchema = z.object({
  item_kind: z.enum(["food", "drink"]),
  carb_level: z.enum(["low", "med", "high"]).nullable().optional(),
  fat_level: z.enum(["low", "med", "high"]).nullable().optional(),
  protein_level: z.enum(["low", "med", "high"]).nullable().optional(),
  calories: z.number().int().min(0).max(10000).nullable().optional(),
  spice_level: z.number().int().min(0).max(3).nullable().optional(),
  prep_time_mins: z.number().int().min(0).max(240).nullable().optional(),
  drink_type: z
    .enum(["soft", "hard_alcoholic", "hot", "cold"])
    .nullable()
    .optional(),
  sugar_level: z.enum(["low", "med", "high"]).nullable().optional(),
  caffeine_level: z.enum(["none", "low", "med", "high"]).nullable().optional(),
  abv_percent: z.number().min(0).max(100).nullable().optional(),
});

export const itemImageInputSchema = z.object({
  storage_path: z.string().min(1),
  url: z.string().min(1),
  blur_data_url: z.string().nullable().optional(),
  sort_order: z.union([z.literal(0), z.literal(1)]),
});

export const itemCreateSchema = z.object({
  category_id: z.string().uuid("Valid category is required"),
  name_i18n: localizedTextSchema,
  description_i18n: z.object({
    en: z.string().trim().max(600).default(""),
    am: z.string().trim().max(600).optional().default(""),
  }),
  price: z.number().min(0, "Price must be zero or positive").max(1000000),
  is_available: z.boolean().default(true),
  is_sold_out: z.boolean().default(false),
  is_popular: z.boolean().default(false),
  is_chef_special: z.boolean().default(false),
  is_new: z.boolean().default(false),
  sort_order: z.number().int().min(0).optional(),
  modifiers: z.array(modifierGroupSchema).default([]),
  pairing_item_ids: z.array(z.string().uuid()).default([]),
  images: z.array(itemImageInputSchema).max(2, "Maximum 2 images per item").default([]),
  nutrition: nutritionSchema.nullable().optional(),
  allergen_ids: z.array(z.string().uuid()).default([]),
  tag_ids: z.array(z.string().uuid()).default([]),
});

export const itemUpdateSchema = itemCreateSchema.partial();

export const customTagSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[a-z0-9-]+$/),
  name_i18n: localizedTextSchema,
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#0F766E"),
});
