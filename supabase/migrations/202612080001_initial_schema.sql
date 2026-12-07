-- BistroFlow Multi-Tenant QR Menu & Table Ordering Schema
-- PostgreSQL / Supabase Migration 0001

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. ENUMS
-- ============================================================================
CREATE TYPE staff_role AS ENUM ('owner', 'manager', 'staff');
CREATE TYPE subscription_status AS ENUM ('trial', 'active', 'past_due', 'suspended');
CREATE TYPE menu_type AS ENUM ('food', 'drink');
CREATE TYPE macro_level AS ENUM ('low', 'med', 'high');
CREATE TYPE drink_type AS ENUM ('soft', 'hard_alcoholic', 'hot', 'cold');
CREATE TYPE caffeine_level AS ENUM ('none', 'low', 'med', 'high');
CREATE TYPE order_status AS ENUM ('new', 'accepted', 'preparing', 'ready', 'served', 'completed', 'cancelled');
CREATE TYPE payment_method AS ENUM ('pay_at_table', 'cash', 'mobile_money', 'card');
CREATE TYPE payment_status AS ENUM ('unpaid', 'pending', 'paid', 'refunded');
CREATE TYPE service_request_type AS ENUM ('call_waiter', 'request_bill');
CREATE TYPE service_request_status AS ENUM ('pending', 'acknowledged', 'resolved');

-- ============================================================================
-- 2. TABLES
-- ============================================================================

-- Restaurants (Tenants)
CREATE TABLE restaurants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  name text NOT NULL,
  description_i18n jsonb NOT NULL DEFAULT '{"en": ""}'::jsonb,
  logo_url text,
  brand_color text NOT NULL DEFAULT '#0F766E',
  currency text NOT NULL DEFAULT 'ETB',
  tax_rate numeric(5,4) NOT NULL DEFAULT 0.1500 CHECK (tax_rate >= 0 AND tax_rate <= 1),
  service_charge_rate numeric(5,4) NOT NULL DEFAULT 0.1000 CHECK (service_charge_rate >= 0 AND service_charge_rate <= 1),
  opening_hours jsonb NOT NULL DEFAULT '{
    "mon": {"open": "08:00", "close": "22:00", "closed": false},
    "tue": {"open": "08:00", "close": "22:00", "closed": false},
    "wed": {"open": "08:00", "close": "22:00", "closed": false},
    "thu": {"open": "08:00", "close": "22:00", "closed": false},
    "fri": {"open": "08:00", "close": "23:00", "closed": false},
    "sat": {"open": "08:00", "close": "23:00", "closed": false},
    "sun": {"open": "09:00", "close": "22:00", "closed": false}
  }'::jsonb,
  default_locale text NOT NULL DEFAULT 'en',
  supported_locales text[] NOT NULL DEFAULT ARRAY['en', 'am'],
  allow_pay_at_table boolean NOT NULL DEFAULT true,
  notification_prefs jsonb NOT NULL DEFAULT '{"sound_enabled": true, "web_push_enabled": true, "telegram_enabled": false}'::jsonb,
  telegram_chat_id text,
  subscription_status subscription_status NOT NULL DEFAULT 'active',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Platform Super-Admins (Global multi-tenant operators)
CREATE TABLE platform_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  display_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Restaurant Members (Staff, Managers, Owners)
CREATE TABLE restaurant_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role staff_role NOT NULL DEFAULT 'staff',
  display_name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, user_id)
);

-- Tables (With cryptographic QR token)
CREATE TABLE tables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  table_number text NOT NULL,
  label text,
  zone text DEFAULT 'Main Floor',
  capacity integer NOT NULL DEFAULT 4 CHECK (capacity > 0),
  qr_token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  token_version integer NOT NULL DEFAULT 1,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, table_number)
);

-- Table Sessions (Supports adding multiple orders in one dining visit)
CREATE TABLE table_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  table_id uuid NOT NULL REFERENCES tables(id) ON DELETE CASCADE,
  session_token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed')),
  opened_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz
);

-- Categories
CREATE TABLE categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  menu_type menu_type NOT NULL DEFAULT 'food',
  slug text NOT NULL,
  name_i18n jsonb NOT NULL DEFAULT '{"en": ""}'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  is_visible boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, slug)
);

-- Menu Items
CREATE TABLE items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name_i18n jsonb NOT NULL DEFAULT '{"en": ""}'::jsonb,
  description_i18n jsonb NOT NULL DEFAULT '{"en": ""}'::jsonb,
  price numeric(10,2) NOT NULL CHECK (price >= 0),
  is_available boolean NOT NULL DEFAULT true,
  is_sold_out boolean NOT NULL DEFAULT false,
  is_popular boolean NOT NULL DEFAULT false,
  is_chef_special boolean NOT NULL DEFAULT false,
  is_new boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  -- modifiers schema: [{ id, name_i18n, required, max_select, options: [{ id, name_i18n, price_delta }] }]
  modifiers jsonb NOT NULL DEFAULT '[]'::jsonb,
  pairing_item_ids uuid[] NOT NULL DEFAULT ARRAY[]::uuid[],
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Item Images (Max 2 per item enforced via sort_order IN (0, 1))
CREATE TABLE item_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  url text NOT NULL,
  blur_data_url text,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order IN (0, 1)),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (item_id, sort_order)
);

-- Nutrition Info (1:1 with items)
CREATE TABLE nutrition_info (
  item_id uuid PRIMARY KEY REFERENCES items(id) ON DELETE CASCADE,
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  item_kind menu_type NOT NULL DEFAULT 'food',
  -- Food fields
  carb_level macro_level,
  fat_level macro_level,
  protein_level macro_level,
  calories integer CHECK (calories IS NULL OR calories >= 0),
  spice_level integer DEFAULT 0 CHECK (spice_level >= 0 AND spice_level <= 3),
  prep_time_mins integer CHECK (prep_time_mins IS NULL OR prep_time_mins >= 0),
  -- Drink fields
  drink_type drink_type,
  sugar_level macro_level,
  caffeine_level caffeine_level,
  abv_percent numeric(4,2) CHECK (abv_percent IS NULL OR (abv_percent >= 0 AND abv_percent <= 100))
);

-- Allergens (Global dictionary)
CREATE TABLE allergens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name_i18n jsonb NOT NULL,
  icon_key text NOT NULL
);

CREATE TABLE item_allergens (
  item_id uuid NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  allergen_id uuid NOT NULL REFERENCES allergens(id) ON DELETE CASCADE,
  PRIMARY KEY (item_id, allergen_id)
);

-- Dietary & Custom Tags (Global defaults when restaurant_id IS NULL, or tenant-specific)
CREATE TABLE tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid REFERENCES restaurants(id) ON DELETE CASCADE,
  code text NOT NULL,
  name_i18n jsonb NOT NULL,
  color text NOT NULL DEFAULT '#16A34A',
  UNIQUE NULLS NOT DISTINCT (restaurant_id, code)
);

CREATE TABLE item_tags (
  item_id uuid NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (item_id, tag_id)
);

-- Orders
CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  table_id uuid NOT NULL REFERENCES tables(id) ON DELETE RESTRICT,
  session_id uuid REFERENCES table_sessions(id) ON DELETE SET NULL,
  order_number text NOT NULL,
  idempotency_key text NOT NULL,
  status order_status NOT NULL DEFAULT 'new',
  subtotal numeric(10,2) NOT NULL CHECK (subtotal >= 0),
  tax_amount numeric(10,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  service_charge_amount numeric(10,2) NOT NULL DEFAULT 0 CHECK (service_charge_amount >= 0),
  total_amount numeric(10,2) NOT NULL CHECK (total_amount >= 0),
  currency text NOT NULL DEFAULT 'ETB',
  customer_notes text,
  payment_method payment_method NOT NULL DEFAULT 'pay_at_table',
  payment_status payment_status NOT NULL DEFAULT 'unpaid',
  external_payment_ref text,
  created_at timestamptz NOT NULL DEFAULT now(),
  accepted_at timestamptz,
  ready_at timestamptz,
  served_at timestamptz,
  completed_at timestamptz,
  UNIQUE (restaurant_id, idempotency_key)
);

-- Order Items
CREATE TABLE order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  item_id uuid REFERENCES items(id) ON DELETE SET NULL,
  item_name_snapshot jsonb NOT NULL,
  unit_price numeric(10,2) NOT NULL CHECK (unit_price >= 0),
  quantity integer NOT NULL CHECK (quantity > 0),
  selected_modifiers jsonb NOT NULL DEFAULT '[]'::jsonb,
  line_total numeric(10,2) NOT NULL CHECK (line_total >= 0),
  notes text
);

-- Order Status History (Audit trail)
CREATE TABLE order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  from_status order_status,
  to_status order_status NOT NULL,
  changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Service Requests (Call Waiter / Request Bill)
CREATE TABLE service_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  table_id uuid NOT NULL REFERENCES tables(id) ON DELETE CASCADE,
  session_id uuid REFERENCES table_sessions(id) ON DELETE SET NULL,
  type service_request_type NOT NULL,
  status service_request_status NOT NULL DEFAULT 'pending',
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Reviews & Post-Order Feedback
CREATE TABLE reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  item_id uuid REFERENCES items(id) ON DELETE CASCADE,
  order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
  session_id uuid REFERENCES table_sessions(id) ON DELETE SET NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text,
  author_name text DEFAULT 'Guest',
  is_visible boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Customer Device Favorites
CREATE TABLE favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  device_token text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, item_id, device_token)
);

-- Web Push Subscriptions for Staff Alerts
CREATE TABLE push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 3. INDEXES
-- ============================================================================
CREATE INDEX idx_restaurants_slug ON restaurants(slug);
CREATE INDEX idx_restaurant_members_user ON restaurant_members(user_id, restaurant_id);
CREATE INDEX idx_tables_restaurant_token ON tables(restaurant_id, qr_token);
CREATE INDEX idx_table_sessions_table ON table_sessions(table_id, status);
CREATE INDEX idx_categories_restaurant_sort ON categories(restaurant_id, menu_type, sort_order);
CREATE INDEX idx_items_restaurant_cat_sort ON items(restaurant_id, category_id, sort_order);
CREATE INDEX idx_items_popular ON items(restaurant_id, is_popular) WHERE is_popular = true;
CREATE INDEX idx_item_images_item ON item_images(item_id, sort_order);
CREATE INDEX idx_orders_restaurant_status ON orders(restaurant_id, status, created_at DESC);
CREATE INDEX idx_orders_session ON orders(session_id, created_at DESC);
CREATE INDEX idx_orders_table ON orders(table_id, created_at DESC);
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_item ON order_items(item_id);
CREATE INDEX idx_order_history_order ON order_status_history(order_id, created_at ASC);
CREATE INDEX idx_service_requests_pending ON service_requests(restaurant_id, status, created_at DESC);
CREATE INDEX idx_reviews_item ON reviews(restaurant_id, item_id, created_at DESC);
CREATE INDEX idx_favorites_device ON favorites(restaurant_id, device_token);

-- ============================================================================
-- 4. TRIGGERS & HELPER FUNCTIONS
-- ============================================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_restaurants_updated_at
  BEFORE UPDATE ON restaurants
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_items_updated_at
  BEFORE UPDATE ON items
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Automatic Order Status History Audit
CREATE OR REPLACE FUNCTION log_order_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO order_status_history (restaurant_id, order_id, from_status, to_status, changed_by)
    VALUES (NEW.restaurant_id, NEW.id, NULL, NEW.status, auth.uid());
  ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO order_status_history (restaurant_id, order_id, from_status, to_status, changed_by)
    VALUES (NEW.restaurant_id, NEW.id, OLD.status, NEW.status, auth.uid());

    IF NEW.status = 'accepted' AND NEW.accepted_at IS NULL THEN
      NEW.accepted_at = now();
    ELSIF NEW.status = 'ready' AND NEW.ready_at IS NULL THEN
      NEW.ready_at = now();
    ELSIF NEW.status = 'served' AND NEW.served_at IS NULL THEN
      NEW.served_at = now();
    ELSIF NEW.status = 'completed' AND NEW.completed_at IS NULL THEN
      NEW.completed_at = now();
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_orders_status_audit
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION log_order_status_change();

CREATE TRIGGER trg_orders_insert_audit
  AFTER INSERT ON orders
  FOR EACH ROW EXECUTE FUNCTION log_order_status_change();

-- Role-checking helper functions for RLS
CREATE OR REPLACE FUNCTION is_platform_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM platform_admins WHERE user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION has_restaurant_role(rid uuid, allowed_roles staff_role[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT is_platform_admin() OR EXISTS (
    SELECT 1 FROM restaurant_members
    WHERE restaurant_id = rid
      AND user_id = auth.uid()
      AND is_active = true
      AND role = ANY(allowed_roles)
  );
$$;

CREATE OR REPLACE FUNCTION is_restaurant_member(rid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT has_restaurant_role(rid, ARRAY['owner'::staff_role, 'manager'::staff_role, 'staff'::staff_role]);
$$;

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurant_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE table_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE nutrition_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE allergens ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_allergens ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Restaurants: Public can read active venues; owners/super-admins manage
CREATE POLICY "Public read active restaurants" ON restaurants
  FOR SELECT USING (is_active = true AND subscription_status <> 'suspended');
CREATE POLICY "Members read own restaurant" ON restaurants
  FOR SELECT USING (is_restaurant_member(id));
CREATE POLICY "Owners and platform admins update restaurant" ON restaurants
  FOR UPDATE USING (has_restaurant_role(id, ARRAY['owner'::staff_role, 'manager'::staff_role]));
CREATE POLICY "Platform admins insert/delete restaurants" ON restaurants
  FOR ALL USING (is_platform_admin()) WITH CHECK (is_platform_admin());

-- Platform admins
CREATE POLICY "Platform admins read self" ON platform_admins
  FOR SELECT USING (user_id = auth.uid() OR is_platform_admin());

-- Restaurant members
CREATE POLICY "Members read own team" ON restaurant_members
  FOR SELECT USING (user_id = auth.uid() OR is_restaurant_member(restaurant_id));
CREATE POLICY "Owners manage team" ON restaurant_members
  FOR ALL USING (has_restaurant_role(restaurant_id, ARRAY['owner'::staff_role]))
  WITH CHECK (has_restaurant_role(restaurant_id, ARRAY['owner'::staff_role]));

-- Tables: Public cannot list all tables (protects qr_token enumeration);
-- server API verifies qr_token via service role. Members can read/manage.
CREATE POLICY "Members read tables" ON tables
  FOR SELECT USING (is_restaurant_member(restaurant_id));
CREATE POLICY "Managers manage tables" ON tables
  FOR ALL USING (has_restaurant_role(restaurant_id, ARRAY['owner'::staff_role, 'manager'::staff_role]))
  WITH CHECK (has_restaurant_role(restaurant_id, ARRAY['owner'::staff_role, 'manager'::staff_role]));

-- Table sessions
CREATE POLICY "Members read sessions" ON table_sessions
  FOR SELECT USING (is_restaurant_member(restaurant_id));
CREATE POLICY "Members update sessions" ON table_sessions
  FOR UPDATE USING (is_restaurant_member(restaurant_id));

-- Categories
CREATE POLICY "Public read visible categories" ON categories
  FOR SELECT USING (
    is_visible = true AND EXISTS (
      SELECT 1 FROM restaurants r WHERE r.id = restaurant_id AND r.is_active = true
    )
  );
CREATE POLICY "Members read all categories" ON categories
  FOR SELECT USING (is_restaurant_member(restaurant_id));
CREATE POLICY "Managers manage categories" ON categories
  FOR ALL USING (has_restaurant_role(restaurant_id, ARRAY['owner'::staff_role, 'manager'::staff_role]))
  WITH CHECK (has_restaurant_role(restaurant_id, ARRAY['owner'::staff_role, 'manager'::staff_role]));

-- Items
CREATE POLICY "Public read available items" ON items
  FOR SELECT USING (
    is_available = true AND EXISTS (
      SELECT 1 FROM restaurants r WHERE r.id = restaurant_id AND r.is_active = true
    )
  );
CREATE POLICY "Members read all items" ON items
  FOR SELECT USING (is_restaurant_member(restaurant_id));
CREATE POLICY "Members update item availability" ON items
  FOR UPDATE USING (is_restaurant_member(restaurant_id));
CREATE POLICY "Managers insert/delete items" ON items
  FOR INSERT WITH CHECK (has_restaurant_role(restaurant_id, ARRAY['owner'::staff_role, 'manager'::staff_role]));
CREATE POLICY "Managers delete items" ON items
  FOR DELETE USING (has_restaurant_role(restaurant_id, ARRAY['owner'::staff_role, 'manager'::staff_role]));

-- Item Images
CREATE POLICY "Public read item images" ON item_images
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM items i WHERE i.id = item_id AND i.is_available = true)
  );
CREATE POLICY "Members read all item images" ON item_images
  FOR SELECT USING (is_restaurant_member(restaurant_id));
CREATE POLICY "Managers manage item images" ON item_images
  FOR ALL USING (has_restaurant_role(restaurant_id, ARRAY['owner'::staff_role, 'manager'::staff_role]))
  WITH CHECK (has_restaurant_role(restaurant_id, ARRAY['owner'::staff_role, 'manager'::staff_role]));

-- Nutrition Info
CREATE POLICY "Public read nutrition info" ON nutrition_info
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM items i WHERE i.id = item_id AND i.is_available = true)
  );
CREATE POLICY "Members read nutrition info" ON nutrition_info
  FOR SELECT USING (is_restaurant_member(restaurant_id));
CREATE POLICY "Managers manage nutrition info" ON nutrition_info
  FOR ALL USING (has_restaurant_role(restaurant_id, ARRAY['owner'::staff_role, 'manager'::staff_role]))
  WITH CHECK (has_restaurant_role(restaurant_id, ARRAY['owner'::staff_role, 'manager'::staff_role]));

-- Allergens (Global read)
CREATE POLICY "Public read allergens" ON allergens FOR SELECT USING (true);
CREATE POLICY "Platform admins manage allergens" ON allergens
  FOR ALL USING (is_platform_admin()) WITH CHECK (is_platform_admin());

CREATE POLICY "Public read item allergens" ON item_allergens FOR SELECT USING (true);
CREATE POLICY "Managers manage item allergens" ON item_allergens
  FOR ALL USING (
    EXISTS (SELECT 1 FROM items i WHERE i.id = item_id AND has_restaurant_role(i.restaurant_id, ARRAY['owner'::staff_role, 'manager'::staff_role]))
  );

-- Tags
CREATE POLICY "Public read tags" ON tags FOR SELECT USING (true);
CREATE POLICY "Managers manage custom tags" ON tags
  FOR ALL USING (restaurant_id IS NOT NULL AND has_restaurant_role(restaurant_id, ARRAY['owner'::staff_role, 'manager'::staff_role]))
  WITH CHECK (restaurant_id IS NOT NULL AND has_restaurant_role(restaurant_id, ARRAY['owner'::staff_role, 'manager'::staff_role]));

CREATE POLICY "Public read item tags" ON item_tags FOR SELECT USING (true);
CREATE POLICY "Managers manage item tags" ON item_tags
  FOR ALL USING (
    EXISTS (SELECT 1 FROM items i WHERE i.id = item_id AND has_restaurant_role(i.restaurant_id, ARRAY['owner'::staff_role, 'manager'::staff_role]))
  );

-- Orders & Order Items & History
-- Staff/Managers/Owners read & update orders for their restaurant.
-- Customers read their own session's orders via session_token-verified API or Realtime channel scoped to session_id.
CREATE POLICY "Members read restaurant orders" ON orders
  FOR SELECT USING (is_restaurant_member(restaurant_id));
CREATE POLICY "Members update restaurant orders" ON orders
  FOR UPDATE USING (is_restaurant_member(restaurant_id));

CREATE POLICY "Members read order items" ON order_items
  FOR SELECT USING (is_restaurant_member(restaurant_id));

CREATE POLICY "Members read order status history" ON order_status_history
  FOR SELECT USING (is_restaurant_member(restaurant_id));

-- Service requests
CREATE POLICY "Members read service requests" ON service_requests
  FOR SELECT USING (is_restaurant_member(restaurant_id));
CREATE POLICY "Members update service requests" ON service_requests
  FOR UPDATE USING (is_restaurant_member(restaurant_id));

-- Reviews: Public reads visible reviews; members manage visibility
CREATE POLICY "Public read visible reviews" ON reviews
  FOR SELECT USING (is_visible = true);
CREATE POLICY "Managers manage reviews" ON reviews
  FOR ALL USING (has_restaurant_role(restaurant_id, ARRAY['owner'::staff_role, 'manager'::staff_role]));

-- Favorites (managed via server API / device_token)
CREATE POLICY "Members read favorites analytics" ON favorites
  FOR SELECT USING (is_restaurant_member(restaurant_id));

-- Push subscriptions
CREATE POLICY "Members manage own push subscriptions" ON push_subscriptions
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- 6. REALTIME PUBLICATION & STORAGE BUCKETS
-- ============================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
ALTER PUBLICATION supabase_realtime ADD TABLE order_status_history;
ALTER PUBLICATION supabase_realtime ADD TABLE service_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE items;

-- Storage buckets (safe idempotent insert)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('menu-images', 'menu-images', true, 5242880, ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif']),
  ('restaurant-logos', 'restaurant-logos', true, 2097152, ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/svg+xml'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read menu images storage" ON storage.objects
  FOR SELECT USING (bucket_id IN ('menu-images', 'restaurant-logos'));

CREATE POLICY "Authenticated staff upload menu images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id IN ('menu-images', 'restaurant-logos'));

CREATE POLICY "Authenticated staff update/delete menu images" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id IN ('menu-images', 'restaurant-logos'));
