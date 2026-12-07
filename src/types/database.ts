export type StaffRole = "owner" | "manager" | "staff";
export type SubscriptionStatus = "trial" | "active" | "past_due" | "suspended";
export type MenuType = "food" | "drink";
export type MacroLevel = "low" | "med" | "high";
export type DrinkType = "soft" | "hard_alcoholic" | "hot" | "cold";
export type CaffeineLevel = "none" | "low" | "med" | "high";
export type OrderStatus =
  | "new"
  | "accepted"
  | "preparing"
  | "ready"
  | "served"
  | "completed"
  | "cancelled";
export type PaymentMethod = "pay_at_table" | "cash" | "mobile_money" | "card";
export type PaymentStatus = "unpaid" | "pending" | "paid" | "refunded";
export type ServiceRequestType = "call_waiter" | "request_bill";
export type ServiceRequestStatus = "pending" | "acknowledged" | "resolved";

export type LocalizedText = {
  en: string;
  am?: string;
  [locale: string]: string | undefined;
};

export interface OpeningHourDay {
  open: string;
  close: string;
  closed: boolean;
}

export interface NotificationPrefs {
  sound_enabled: boolean;
  web_push_enabled: boolean;
  telegram_enabled: boolean;
}

export interface Restaurant {
  id: string;
  slug: string;
  name: string;
  description_i18n: LocalizedText;
  logo_url: string | null;
  brand_color: string;
  currency: string;
  tax_rate: number;
  service_charge_rate: number;
  opening_hours: Record<string, OpeningHourDay>;
  default_locale: string;
  supported_locales: string[];
  allow_pay_at_table: boolean;
  notification_prefs: NotificationPrefs;
  telegram_chat_id: string | null;
  subscription_status: SubscriptionStatus;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RestaurantMember {
  id: string;
  restaurant_id: string;
  user_id: string;
  role: StaffRole;
  display_name: string;
  is_active: boolean;
  created_at: string;
}

export interface TableRecord {
  id: string;
  restaurant_id: string;
  table_number: string;
  label: string | null;
  zone: string | null;
  capacity: number;
  qr_token: string;
  token_version: number;
  is_active: boolean;
  created_at: string;
}

export interface TableSession {
  id: string;
  restaurant_id: string;
  table_id: string;
  session_token: string;
  status: "active" | "closed";
  opened_at: string;
  closed_at: string | null;
}

export interface Category {
  id: string;
  restaurant_id: string;
  menu_type: MenuType;
  slug: string;
  name_i18n: LocalizedText;
  sort_order: number;
  is_visible: boolean;
  created_at: string;
}

export interface ItemModifierOption {
  id: string;
  name_i18n: LocalizedText;
  price_delta: number;
}

export interface ItemModifierGroup {
  id: string;
  name_i18n: LocalizedText;
  required: boolean;
  max_select: number;
  options: ItemModifierOption[];
}

export interface ItemImage {
  id: string;
  restaurant_id: string;
  item_id: string;
  storage_path: string;
  url: string;
  blur_data_url: string | null;
  sort_order: 0 | 1;
}

export interface NutritionInfo {
  item_id: string;
  restaurant_id: string;
  item_kind: MenuType;
  carb_level: MacroLevel | null;
  fat_level: MacroLevel | null;
  protein_level: MacroLevel | null;
  calories: number | null;
  spice_level: number | null;
  prep_time_mins: number | null;
  drink_type: DrinkType | null;
  sugar_level: MacroLevel | null;
  caffeine_level: CaffeineLevel | null;
  abv_percent: number | null;
}

export interface Allergen {
  id: string;
  code: string;
  name_i18n: LocalizedText;
  icon_key: string;
}

export interface Tag {
  id: string;
  restaurant_id: string | null;
  code: string;
  name_i18n: LocalizedText;
  color: string;
}

export interface MenuItem {
  id: string;
  restaurant_id: string;
  category_id: string;
  name_i18n: LocalizedText;
  description_i18n: LocalizedText;
  price: number;
  is_available: boolean;
  is_sold_out: boolean;
  is_popular: boolean;
  is_chef_special: boolean;
  is_new: boolean;
  sort_order: number;
  modifiers: ItemModifierGroup[];
  pairing_item_ids: string[];
  created_at: string;
  updated_at: string;
  // Hydrated relations
  images?: ItemImage[];
  nutrition?: NutritionInfo | null;
  allergens?: Allergen[];
  tags?: Tag[];
  avg_rating?: number;
  review_count?: number;
}

export interface SelectedModifier {
  group_id: string;
  group_name: LocalizedText;
  option_id: string;
  option_name: LocalizedText;
  price_delta: number;
}

export interface OrderItem {
  id: string;
  restaurant_id: string;
  order_id: string;
  item_id: string | null;
  item_name_snapshot: LocalizedText;
  unit_price: number;
  quantity: number;
  selected_modifiers: SelectedModifier[];
  line_total: number;
  notes: string | null;
}

export interface Order {
  id: string;
  restaurant_id: string;
  table_id: string;
  session_id: string | null;
  order_number: string;
  idempotency_key: string;
  status: OrderStatus;
  subtotal: number;
  tax_amount: number;
  service_charge_amount: number;
  total_amount: number;
  currency: string;
  customer_notes: string | null;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  external_payment_ref: string | null;
  created_at: string;
  accepted_at: string | null;
  ready_at: string | null;
  served_at: string | null;
  completed_at: string | null;
  // Hydrated relations
  table?: Pick<TableRecord, "id" | "table_number" | "label" | "zone">;
  items?: OrderItem[];
}

export interface ServiceRequest {
  id: string;
  restaurant_id: string;
  table_id: string;
  session_id: string | null;
  type: ServiceRequestType;
  status: ServiceRequestStatus;
  note: string | null;
  created_at: string;
  resolved_at: string | null;
  resolved_by: string | null;
  table?: Pick<TableRecord, "id" | "table_number" | "label" | "zone">;
}

export interface Review {
  id: string;
  restaurant_id: string;
  item_id: string | null;
  order_id: string | null;
  session_id: string | null;
  rating: number;
  comment: string | null;
  author_name: string | null;
  is_visible: boolean;
  created_at: string;
}
