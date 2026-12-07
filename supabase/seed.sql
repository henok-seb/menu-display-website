-- BistroFlow Seed Data
-- Includes: Global Allergens, Dietary Tags, Demo Cafe (Kaffa House Cafe),
-- Demo Restaurant (Zoma Bistro & Grill), Tables, Categories, Items (2 images each),
-- Nutrition Info, Pairings, Reviews, and Sample Orders.

-- ============================================================================
-- 1. GLOBAL ALLERGENS
-- ============================================================================
INSERT INTO allergens (id, code, name_i18n, icon_key) VALUES
  ('10000000-0000-0000-0000-000000000001', 'gluten',    '{"en": "Gluten", "am": "ግሉተን"}', 'wheat'),
  ('10000000-0000-0000-0000-000000000002', 'dairy',     '{"en": "Dairy", "am": "የወተት ተዋጽኦ"}', 'milk'),
  ('10000000-0000-0000-0000-000000000003', 'nuts',      '{"en": "Tree Nuts", "am": "ለውዝ"}', 'nut'),
  ('10000000-0000-0000-0000-000000000004', 'eggs',      '{"en": "Eggs", "am": "እንቁላል"}', 'egg'),
  ('10000000-0000-0000-0000-000000000005', 'fish',      '{"en": "Fish", "am": "አሳ"}', 'fish'),
  ('10000000-0000-0000-0000-000000000006', 'shellfish', '{"en": "Shellfish", "am": "የባህር ዛጎል"}', 'shell'),
  ('10000000-0000-0000-0000-000000000007', 'soy',       '{"en": "Soy", "am": "አኩሪ አተር"}', 'bean'),
  ('10000000-0000-0000-0000-000000000008', 'sesame',    '{"en": "Sesame", "am": "ሰሊጥ"}', 'sparkles')
ON CONFLICT (code) DO NOTHING;

-- ============================================================================
-- 2. GLOBAL DIETARY TAGS
-- ============================================================================
INSERT INTO tags (id, restaurant_id, code, name_i18n, color) VALUES
  ('20000000-0000-0000-0000-000000000001', NULL, 'vegan',       '{"en": "Vegan", "am": "ቪጋን"}', '#16A34A'),
  ('20000000-0000-0000-0000-000000000002', NULL, 'vegetarian',  '{"en": "Vegetarian", "am": "የፆም/አትክልት"}', '#22C55E'),
  ('20000000-0000-0000-0000-000000000003', NULL, 'halal',       '{"en": "Halal", "am": "ሃላል"}', '#0D9488'),
  ('20000000-0000-0000-0000-000000000004', NULL, 'gluten-free', '{"en": "Gluten-Free", "am": "ግሉተን-ነጻ"}', '#CA8A04'),
  ('20000000-0000-0000-0000-000000000005', NULL, 'fasting',     '{"en": "Fasting", "am": "የፆም"}', '#059669')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- 3. RESTAURANTS (DEMO CAFE + DEMO RESTAURANT)
-- ============================================================================
INSERT INTO restaurants (
  id, slug, name, description_i18n, logo_url, brand_color, currency,
  tax_rate, service_charge_rate, default_locale, supported_locales,
  allow_pay_at_table, subscription_status, is_active
) VALUES
(
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
  'kaffa-house-cafe',
  'Kaffa House Cafe',
  '{"en": "Single-origin Ethiopian specialty coffee, warm sourdough pastries, and all-day brunch.", "am": "ልዩ የኢትዮጵያ ቡና፣ ትኩስ ዳቦዎች እና የቀን ሙሉ ቁርስ።"}',
  '/seed/logo-kaffa.svg',
  '#B45309',
  'ETB',
  0.1500,
  0.0500,
  'en',
  ARRAY['en', 'am'],
  true,
  'active',
  true
),
(
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
  'zoma-bistro',
  'Zoma Bistro & Grill',
  '{"en": "Contemporary Addis dining blending charcoal-grilled classics, wood-fired plates, and craft cocktails.", "am": "ዘመናዊ የአዲስ አበባ ምግብ ቤት — ባህላዊ እና ዓለም አቀፍ ምግቦች።"}',
  '/seed/logo-zoma.svg',
  '#0F766E',
  'ETB',
  0.1500,
  0.1000,
  'en',
  ARRAY['en', 'am'],
  true,
  'active',
  true
)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- 4. TABLES (WITH DETERMINISTIC DEMO TOKENS FOR TESTING)
-- ============================================================================
INSERT INTO tables (id, restaurant_id, table_number, label, zone, capacity, qr_token, is_active) VALUES
  -- Kaffa House Cafe Tables
  ('a1000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '01', 'Window Bar 1', 'Front Patio', 2, 'kaffa_t01_9f8e7d6c5b4a3210fedcba98', true),
  ('a1000000-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '02', 'Window Bar 2', 'Front Patio', 2, 'kaffa_t02_8e7d6c5b4a3210fedcba9876', true),
  ('a1000000-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '03', 'Roastery Booth', 'Indoor Lounge', 4, 'kaffa_t03_7d6c5b4a3210fedcba987654', true),
  ('a1000000-0000-0000-0000-000000000004', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '04', 'Garden Table', 'Courtyard', 4, 'kaffa_t04_6c5b4a3210fedcba98765432', true),
  -- Zoma Bistro Tables
  ('b1000000-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '01', 'Main Hall 1', 'Main Floor', 4, 'zoma_t01_1a2b3c4d5e6f708192a3b4c5', true),
  ('b1000000-0000-0000-0000-000000000002', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '02', 'Main Hall 2', 'Main Floor', 4, 'zoma_t02_2b3c4d5e6f708192a3b4c5d6', true),
  ('b1000000-0000-0000-0000-000000000003', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '03', 'Terrace VIP', 'Terrace', 6, 'zoma_t03_3c4d5e6f708192a3b4c5d6e7', true),
  ('b1000000-0000-0000-0000-000000000004', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '04', 'Chef Counter', 'Open Kitchen', 2, 'zoma_t04_4d5e6f708192a3b4c5d6e7f8', true)
ON CONFLICT (qr_token) DO NOTHING;

-- ============================================================================
-- 5. CATEGORIES (ALL 13 FOOD + 6 DRINK FOR ZOMA, CURATED SET FOR KAFFA)
-- ============================================================================
INSERT INTO categories (id, restaurant_id, menu_type, slug, name_i18n, sort_order, is_visible) VALUES
  -- Kaffa House Cafe Categories
  ('ac000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'food',  'breakfast',           '{"en": "Breakfast", "am": "ቁርስ"}', 1, true),
  ('ac000000-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'food',  'burgers-sandwiches',  '{"en": "Burgers & Sandwiches", "am": "በርገር እና ሳንድዊች"}', 2, true),
  ('ac000000-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'food',  'desserts-pastries',   '{"en": "Desserts & Pastries", "am": "ጣፋጮች እና ኬኮች"}', 3, true),
  ('ac000000-0000-0000-0000-000000000004', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'drink', 'hot-drinks',          '{"en": "Hot Drinks", "am": "ትኩስ መጠጦች"}', 1, true),
  ('ac000000-0000-0000-0000-000000000005', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'drink', 'cold-drinks',         '{"en": "Cold Drinks", "am": "ቀዝቃዛ መጠጦች"}', 2, true),
  ('ac000000-0000-0000-0000-000000000006', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'drink', 'juices-smoothies',    '{"en": "Juices & Smoothies", "am": "ጁስ እና ስሙዚ"}', 3, true),
  ('ac000000-0000-0000-0000-000000000007', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'drink', 'water',               '{"en": "Water", "am": "ውሃ"}', 4, true),

  -- Zoma Bistro & Grill — Full 13 Food Categories
  ('bc000000-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food', 'breakfast',           '{"en": "Breakfast", "am": "ቁርስ"}', 1, true),
  ('bc000000-0000-0000-0000-000000000002', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food', 'starters-appetizers', '{"en": "Starters & Appetizers", "am": "መክሰስ እና አፔታይዘር"}', 2, true),
  ('bc000000-0000-0000-0000-000000000003', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food', 'soups',               '{"en": "Soups", "am": "ሾርባዎች"}', 3, true),
  ('bc000000-0000-0000-0000-000000000004', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food', 'salads',              '{"en": "Salads", "am": "ሰላጣዎች"}', 4, true),
  ('bc000000-0000-0000-0000-000000000005', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food', 'fish-seafood',        '{"en": "Fish & Seafood", "am": "አሳ እና የባህር ምግቦች"}', 5, true),
  ('bc000000-0000-0000-0000-000000000006', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food', 'meat-grill',          '{"en": "Meat & Grill", "am": "ስጋ እና ጥብስ"}', 6, true),
  ('bc000000-0000-0000-0000-000000000007', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food', 'poultry-chicken',     '{"en": "Poultry & Chicken", "am": "ዶሮ እና የዶሮ ምግቦች"}', 7, true),
  ('bc000000-0000-0000-0000-000000000008', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food', 'pasta-pizza',         '{"en": "Pasta & Pizza", "am": "ፓስታ እና ፒዛ"}', 8, true),
  ('bc000000-0000-0000-0000-000000000009', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food', 'burgers-sandwiches',  '{"en": "Burgers & Sandwiches", "am": "በርገር እና ሳንድዊች"}', 9, true),
  ('bc000000-0000-0000-0000-000000000010', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food', 'vegetarian-vegan',    '{"en": "Vegetarian & Vegan", "am": "የፆም እና አትክልት"}', 10, true),
  ('bc000000-0000-0000-0000-000000000011', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food', 'local-traditional',   '{"en": "Local & Traditional Dishes", "am": "ባህላዊ ምግቦች"}', 11, true),
  ('bc000000-0000-0000-0000-000000000012', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food', 'sides',               '{"en": "Sides", "am": "ተጨማሪ ምግቦች"}', 12, true),
  ('bc000000-0000-0000-0000-000000000013', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food', 'desserts-pastries',   '{"en": "Desserts & Pastries", "am": "ጣፋጮች እና ኬኮች"}', 13, true),
  -- Zoma Bistro & Grill — Full 6 Drink Categories
  ('bc000000-0000-0000-0000-000000000014', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'drink', 'hot-drinks',         '{"en": "Hot Drinks", "am": "ትኩስ መጠጦች"}', 1, true),
  ('bc000000-0000-0000-0000-000000000015', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'drink', 'cold-drinks',        '{"en": "Cold Drinks", "am": "ቀዝቃዛ መጠጦች"}', 2, true),
  ('bc000000-0000-0000-0000-000000000016', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'drink', 'juices-smoothies',   '{"en": "Juices & Smoothies", "am": "ጁስ እና ስሙዚ"}', 3, true),
  ('bc000000-0000-0000-0000-000000000017', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'drink', 'soft-drinks',        '{"en": "Soft Drinks", "am": "ለስላሳ መጠጦች"}', 4, true),
  ('bc000000-0000-0000-0000-000000000018', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'drink', 'alcoholic-drinks',   '{"en": "Alcoholic Drinks", "am": "አልኮል መጠጦች"}', 5, true),
  ('bc000000-0000-0000-0000-000000000019', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'drink', 'water',              '{"en": "Water", "am": "ውሃ"}', 6, true)
ON CONFLICT (restaurant_id, slug) DO NOTHING;

-- ============================================================================
-- 6. MENU ITEMS (KAFFA HOUSE CAFE + ZOMA BISTRO)
-- ============================================================================
INSERT INTO items (
  id, restaurant_id, category_id, name_i18n, description_i18n, price,
  is_available, is_sold_out, is_popular, is_chef_special, is_new, sort_order,
  modifiers, pairing_item_ids
) VALUES
-- Kaffa House Cafe Items
(
  'a2000000-0000-0000-0000-000000000001',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
  'ac000000-0000-0000-0000-000000000001',
  '{"en": "Artisan Chechebsa", "am": "ልዩ ጨጨብሳ"}',
  '{"en": "Warm torn flatbread glazed in spiced berbere niter kibbeh with wildflower honey and yogurt.", "am": "በቅቤ እና በበርበሬ የተሰራ ጨጨብሳ ከማር እና ከእርጎ ጋር።"}',
  340.00, true, false, true, true, false, 1,
  '[{"id":"g1","name_i18n":{"en":"Extras","am":"ተጨማሪ"},"required":false,"max_select":2,"options":[{"id":"o1","name_i18n":{"en":"Scrambled Egg","am":"የተጠበሰ እንቁላል"},"price_delta":90},{"id":"o2","name_i18n":{"en":"Extra Wildflower Honey","am":"ተጨማሪ ማር"},"price_delta":60}]}]'::jsonb,
  ARRAY['a2000000-0000-0000-0000-000000000005']::uuid[]
),
(
  'a2000000-0000-0000-0000-000000000002',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
  'ac000000-0000-0000-0000-000000000002',
  '{"en": "Sourdough Avocado Smash", "am": "አቮካዶ ቶስት"}',
  '{"en": "Toasted country sourdough, smashed hass avocado, dukkah dukka seeds, lime zest, and poached egg.", "am": "በተጠበሰ ዳቦ ላይ የበሰለ አቮካዶ፣ የሰሊጥ ቅመም እና እንቁላል።"}',
  420.00, true, false, true, false, true, 1,
  '[{"id":"g1","name_i18n":{"en":"Egg Style","am":"የእንቁላል አይነት"},"required":false,"max_select":1,"options":[{"id":"o1","name_i18n":{"en":"Poached","am":"የተቀቀለ"},"price_delta":0},{"id":"o2","name_i18n":{"en":"No Egg (Vegan)","am":"ያለ እንቁላል"},"price_delta":0}]}]'::jsonb,
  ARRAY['a2000000-0000-0000-0000-000000000006']::uuid[]
),
(
  'a2000000-0000-0000-0000-000000000003',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
  'ac000000-0000-0000-0000-000000000003',
  '{"en": "Flaky Butter Croissant", "am": "ክሮሳንት"}',
  '{"en": "French-laminated golden pastry baked fresh every morning with cultured butter.", "am": "በየቀኑ ጠዋት በንጹህ ቅቤ የሚጋገር ጣፋጭ ክሮሳንት።"}',
  240.00, true, false, false, false, false, 1,
  '[]'::jsonb,
  ARRAY['a2000000-0000-0000-0000-000000000005']::uuid[]
),
(
  'a2000000-0000-0000-0000-000000000004',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
  'ac000000-0000-0000-0000-000000000003',
  '{"en": "Macchiato Tiramisu", "am": "ማኪያቶ ቲራሚሱ"}',
  '{"en": "Espresso-soaked savoiardi layered with whipped mascarpone and Kaffa cocoa dusting.", "am": "በኢትዮጵያ ኤስፕሬሶ እና ማስካርፖኔ ክሬም የተዘጋጀ ቲራሚሱ።"}',
  380.00, true, false, false, true, true, 2,
  '[]'::jsonb,
  ARRAY[]::uuid[]
),
(
  'a2000000-0000-0000-0000-000000000005',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
  'ac000000-0000-0000-0000-000000000004',
  '{"en": "Yirgacheffe V60 Pour-Over", "am": "ይርጋጨፌ ቡና"}',
  '{"en": "Washed heirloom beans with jasmine aroma, bergamot brightness, and silky honey finish.", "am": "የይርጋጨፌ ልዩ ቡና የአበባ እና የማር ጣዕም ያለው።"}',
  180.00, true, false, true, true, false, 1,
  '[{"id":"g1","name_i18n":{"en":"Size","am":"መጠን"},"required":true,"max_select":1,"options":[{"id":"o1","name_i18n":{"en":"Single Cup (250ml)","am":"አንድ ሲኒ"},"price_delta":0},{"id":"o2","name_i18n":{"en":"Carafe for Two (500ml)","am":"ለሁለት ሰው"},"price_delta":140}]}]'::jsonb,
  ARRAY['a2000000-0000-0000-0000-000000000003']::uuid[]
),
(
  'a2000000-0000-0000-0000-000000000006',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
  'ac000000-0000-0000-0000-000000000005',
  '{"en": "Iced Spiced Macchiato", "am": "ቀዝቃዛ ማኪያቶ"}',
  '{"en": "Double shot Sidama espresso over oat or dairy milk with cardamom vanilla syrup.", "am": "ድርብ ኤስፕሬሶ ከቀዝቃዛ ወተት እና ካርዳሞም ሽሮፕ ጋር።"}',
  210.00, true, false, true, false, false, 1,
  '[{"id":"g1","name_i18n":{"en":"Milk Choice","am":"የወተት ምርጫ"},"required":true,"max_select":1,"options":[{"id":"o1","name_i18n":{"en":"Whole Dairy Milk","am":"መደበኛ ወተት"},"price_delta":0},{"id":"o2","name_i18n":{"en":"Oat Milk","am":"ኦት ወተት"},"price_delta":75}]}]'::jsonb,
  ARRAY[]::uuid[]
),
(
  'a2000000-0000-0000-0000-000000000007',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
  'ac000000-0000-0000-0000-000000000006',
  '{"en": "Mango Passion Smoothie", "am": "የማንጎ እና ፓሽን ስሙዚ"}',
  '{"en": "Fresh Arbaminch mango blended with passionfruit pulp, ginger, and chia seeds.", "am": "ትኩስ የአርባምንጭ ማንጎ ከፓሽን ፍሩት እና ዝንጅብል ጋር።"}',
  260.00, true, false, false, false, true, 1,
  '[]'::jsonb,
  ARRAY[]::uuid[]
),
(
  'a2000000-0000-0000-0000-000000000008',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
  'ac000000-0000-0000-0000-000000000007',
  '{"en": "Ambo Sparkling Mineral Water", "am": "አምቦ የማዕድን ውሃ"}',
  '{"en": "Chilled naturally carbonated Ethiopian highland spring water (500ml glass).", "am": "ቀዝቃዛ የአምቦ ተፈጥሯዊ ማዕድን ውሃ።"}',
  95.00, true, false, false, false, false, 1,
  '[]'::jsonb,
  ARRAY[]::uuid[]
),

-- Zoma Bistro & Grill Items (spanning Food & Drink categories)
(
  'b2000000-0000-0000-0000-000000000001',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
  'bc000000-0000-0000-0000-000000000002',
  '{"en": "Crispy Beef & Lentil Sambusa", "am": "ሳምቡሳ"}',
  '{"en": "Golden pastry triangles stuffed with spiced green lentils or minced beef, served with green chili dip.", "am": "በምስር ወይም በስጋ የተሞላ ጥብስ ሳምቡሳ ከቃሪያ መረቅ ጋር።"}',
  290.00, true, false, true, false, false, 1,
  '[{"id":"g1","name_i18n":{"en":"Filling","am":"ውስጥ"},"required":true,"max_select":1,"options":[{"id":"o1","name_i18n":{"en":"Spiced Lentils (Vegan)","am":"ምስር (የፆም)"},"price_delta":0},{"id":"o2","name_i18n":{"en":"Spiced Beef","am":"ስጋ"},"price_delta":40}]}]'::jsonb,
  ARRAY['b2000000-0000-0000-0000-000000000011']::uuid[]
),
(
  'b2000000-0000-0000-0000-000000000002',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
  'bc000000-0000-0000-0000-000000000003',
  '{"en": "Roasted Red Lentil Soup", "am": "የምስር ሾርባ"}',
  '{"en": "Velvety misir soup simmered with turmeric, ginger, roasted garlic, and warm injera crisps.", "am": "በዝንጅብል እና በእርድ የተሰራ ትኩስ የምስር ሾርባ።"}',
  275.00, true, false, false, false, false, 1,
  '[]'::jsonb,
  ARRAY[]::uuid[]
),
(
  'b2000000-0000-0000-0000-000000000003',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
  'bc000000-0000-0000-0000-000000000004',
  '{"en": "Teff & Quinoa Harvest Salad", "am": "የጤፍ እና ኪኖዋ ሰላጣ"}',
  '{"en": "Crisp baby kale, roasted sweet potato, avocado, toasted pumpkin seeds, and citrus dressing.", "am": "ትኩስ ሰላጣ ከስኳር ድንች፣ አቮካዶ እና ሎሚ ማጣፈጫ ጋር።"}',
  440.00, true, false, false, false, true, 1,
  '[]'::jsonb,
  ARRAY['b2000000-0000-0000-0000-000000000010']::uuid[]
),
(
  'b2000000-0000-0000-0000-000000000004',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
  'bc000000-0000-0000-0000-000000000005',
  '{"en": "Charcoal Grilled Lake Tilapia", "am": "የተጠበሰ አሳ"}',
  '{"en": "Whole Hawassa tilapia fillet marinated in garlic, lemon, rosemary, and mitmita butter.", "am": "በነጭ ሽንኩርት፣ ሎሚ እና ሮዝመሪ የተጠበሰ ትኩስ የሃዋሳ አሳ።"}',
  780.00, true, false, true, true, false, 1,
  '[{"id":"g1","name_i18n":{"en":"Side Choice","am":"ተጨማሪ"},"required":true,"max_select":1,"options":[{"id":"o1","name_i18n":{"en":"Rosemary Fries","am":"ጥብስ ድንች"},"price_delta":0},{"id":"o2","name_i18n":{"en":"Steamed Greens","am":"የተቀቀለ አትክልት"},"price_delta":0}]}]'::jsonb,
  ARRAY['b2000000-0000-0000-0000-000000000011']::uuid[]
),
(
  'b2000000-0000-0000-0000-000000000005',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
  'bc000000-0000-0000-0000-000000000006',
  '{"en": "Shekla Beef Tibs Platter", "am": "ሸክላ ጥብስ"}',
  '{"en": "Sizzling prime beef tenderloin seared in a clay vessel with onions, rosemary, and awaze.", "am": "በሸክላ ላይ የሚቀርብ ትኩስ የበሬ ጥብስ ከሽንኩርት እና አዋዜ ጋር።"}',
  890.00, true, false, true, true, false, 1,
  '[{"id":"g1","name_i18n":{"en":"Spice Level","am":"የቃሪያ መጠን"},"required":true,"max_select":1,"options":[{"id":"o1","name_i18n":{"en":"Mild","am":"ለስላሳ"},"price_delta":0},{"id":"o2","name_i18n":{"en":"Medium","am":"መካከለኛ"},"price_delta":0},{"id":"o3","name_i18n":{"en":"Extra Hot (Mitmita)","am":"በጣም የሚያቃጥል"},"price_delta":0}]}]'::jsonb,
  ARRAY['b2000000-0000-0000-0000-000000000012']::uuid[]
),
(
  'b2000000-0000-0000-0000-000000000006',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
  'bc000000-0000-0000-0000-000000000011',
  '{"en": "Royal Doro Wat", "am": "ዶሮ ወጥ"}',
  '{"en": "Slow-braised chicken drumstick in caramelized onion & berbere sauce, boiled egg, and ayib cheese.", "am": "በባህላዊ መንገድ የተሰራ ዶሮ ወጥ ከእንቁላል፣ አይብ እና ጤፍ እንጀራ ጋር።"}',
  850.00, true, false, true, true, false, 1,
  '[]'::jsonb,
  ARRAY['b2000000-0000-0000-0000-000000000012']::uuid[]
),
(
  'b2000000-0000-0000-0000-000000000007',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
  'bc000000-0000-0000-0000-000000000008',
  '{"en": "Wild Mushroom Truffle Pasta", "am": "የእንጉዳይ ፓስታ"}',
  '{"en": "Fresh tagliatelle tossed in roasted highland mushroom cream, aged parmesan, and black pepper.", "am": "ትኩስ ፓስታ ከእንጉዳይ ክሬም እና ፓርሜዛን ቺዝ ጋር።"}',
  640.00, true, false, false, false, true, 1,
  '[]'::jsonb,
  ARRAY[]::uuid[]
),
(
  'b2000000-0000-0000-0000-000000000008',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
  'bc000000-0000-0000-0000-000000000009',
  '{"en": "Berbere Smash Burger", "am": "በርገር"}',
  '{"en": "Double smashed dry-aged beef patty, smoked gouda, caramelized shallots, and berbere aioli.", "am": "ድርብ የበሬ በርገር ከቺዝ እና ልዩ የበርበሬ ሶስ ጋር።"}',
  690.00, true, false, true, false, false, 1,
  '[{"id":"g1","name_i18n":{"en":"Add-ons","am":"ተጨማሪ"},"required":false,"max_select":2,"options":[{"id":"o1","name_i18n":{"en":"Extra Cheese","am":"ተጨማሪ ቺዝ"},"price_delta":90},{"id":"o2","name_i18n":{"en":"Crispy Fries","am":"ጥብስ ድንች"},"price_delta":150}]}]'::jsonb,
  ARRAY['b2000000-0000-0000-0000-000000000011']::uuid[]
),
(
  'b2000000-0000-0000-0000-000000000009',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
  'bc000000-0000-0000-0000-000000000010',
  '{"en": "Grand Beyaynetu Fasting Platter", "am": "በያይነቱ"}',
  '{"en": "Seven vibrant plant-based stews — misir, kik alicha, gomen, shiro, beetroot, and azifa on 100% teff injera.", "am": "ምስር፣ ክክ፣ ጎመን፣ ሽሮ፣ ቀይ ስር እና አዚፋ በንጹህ ጤፍ እንጀራ ላይ።"}',
  540.00, true, false, true, true, false, 1,
  '[]'::jsonb,
  ARRAY['b2000000-0000-0000-0000-000000000011']::uuid[]
),
(
  'b2000000-0000-0000-0000-000000000010',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
  'bc000000-0000-0000-0000-000000000016',
  '{"en": "Avocado & Lime Detox Juice", "am": "የአቮካዶ እና ሎሚ ጁስ"}',
  '{"en": "Cold-pressed green apple, cucumber, mint, and fresh lime juice.", "am": "ትኩስ የአቮካዶ፣ ኪያር፣ ሚንት እና ሎሚ ጁስ።"}',
  220.00, true, false, false, false, false, 1,
  '[]'::jsonb,
  ARRAY[]::uuid[]
),
(
  'b2000000-0000-0000-0000-000000000011',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
  'bc000000-0000-0000-0000-000000000017',
  '{"en": "House Ginger Lime Fizz", "am": "የዝንጅብል እና ሎሚ ሶዳ"}',
  '{"en": "Pressed ginger root, sparkling Ambo water, cane syrup, and crushed mint.", "am": "ትኩስ ዝንጅብል ከአምቦ ውሃ እና ሎሚ ጋር።"}',
  190.00, true, false, true, false, true, 1,
  '[]'::jsonb,
  ARRAY[]::uuid[]
),
(
  'b2000000-0000-0000-0000-000000000012',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
  'bc000000-0000-0000-0000-000000000018',
  '{"en": "Ethiopian Honey Tej Spritz", "am": "የማር ጠጅ ስፕሪትዝ"}',
  '{"en": "Artisanal highland honey wine topped with dry sparkling prosecco and orange peel.", "am": "ንጹህ የማር ጠጅ ከብርቱካን ጣዕም ጋር።"}',
  480.00, true, false, true, true, true, 1,
  '[]'::jsonb,
  ARRAY[]::uuid[]
)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 7. ITEM IMAGES (2 IMAGES PER ITEM)
-- ============================================================================
INSERT INTO item_images (restaurant_id, item_id, storage_path, url, sort_order) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000001', 'seed/chechebsa-1.svg', '/seed/chechebsa-1.svg', 0),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000001', 'seed/chechebsa-2.svg', '/seed/chechebsa-2.svg', 1),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000002', 'seed/avocado-toast-1.svg', '/seed/avocado-toast-1.svg', 0),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000002', 'seed/avocado-toast-2.svg', '/seed/avocado-toast-2.svg', 1),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000003', 'seed/croissant-1.svg', '/seed/croissant-1.svg', 0),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000003', 'seed/croissant-2.svg', '/seed/croissant-2.svg', 1),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000004', 'seed/tiramisu-1.svg', '/seed/tiramisu-1.svg', 0),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000004', 'seed/tiramisu-2.svg', '/seed/tiramisu-2.svg', 1),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000005', 'seed/yirgacheffe-coffee-1.svg', '/seed/yirgacheffe-coffee-1.svg', 0),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000005', 'seed/yirgacheffe-coffee-2.svg', '/seed/yirgacheffe-coffee-2.svg', 1),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000006', 'seed/iced-macchiato-1.svg', '/seed/iced-macchiato-1.svg', 0),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000006', 'seed/iced-macchiato-2.svg', '/seed/iced-macchiato-2.svg', 1),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000007', 'seed/mango-smoothie-1.svg', '/seed/mango-smoothie-1.svg', 0),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000007', 'seed/mango-smoothie-2.svg', '/seed/mango-smoothie-2.svg', 1),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000008', 'seed/sparkling-water-1.svg', '/seed/sparkling-water-1.svg', 0),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000008', 'seed/sparkling-water-2.svg', '/seed/sparkling-water-2.svg', 1),

  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000001', 'seed/sambusa-1.svg', '/seed/sambusa-1.svg', 0),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000001', 'seed/sambusa-2.svg', '/seed/sambusa-2.svg', 1),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000002', 'seed/lentil-soup-1.svg', '/seed/lentil-soup-1.svg', 0),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000002', 'seed/lentil-soup-2.svg', '/seed/lentil-soup-2.svg', 1),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000003', 'seed/quinoa-salad-1.svg', '/seed/quinoa-salad-1.svg', 0),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000003', 'seed/quinoa-salad-2.svg', '/seed/quinoa-salad-2.svg', 1),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000004', 'seed/tilapia-grill-1.svg', '/seed/tilapia-grill-1.svg', 0),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000004', 'seed/tilapia-grill-2.svg', '/seed/tilapia-grill-2.svg', 1),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000005', 'seed/tibs-platter-1.svg', '/seed/tibs-platter-1.svg', 0),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000005', 'seed/tibs-platter-2.svg', '/seed/tibs-platter-2.svg', 1),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000006', 'seed/doro-wat-1.svg', '/seed/doro-wat-1.svg', 0),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000006', 'seed/doro-wat-2.svg', '/seed/doro-wat-2.svg', 1),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000007', 'seed/truffle-pasta-1.svg', '/seed/truffle-pasta-1.svg', 0),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000007', 'seed/truffle-pasta-2.svg', '/seed/truffle-pasta-2.svg', 1),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000008', 'seed/berbere-burger-1.svg', '/seed/berbere-burger-1.svg', 0),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000008', 'seed/berbere-burger-2.svg', '/seed/berbere-burger-2.svg', 1),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000009', 'seed/beyaynetu-1.svg', '/seed/beyaynetu-1.svg', 0),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000009', 'seed/beyaynetu-2.svg', '/seed/beyaynetu-2.svg', 1),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000010', 'seed/mango-smoothie-1.svg', '/seed/mango-smoothie-1.svg', 0),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000010', 'seed/mango-smoothie-2.svg', '/seed/mango-smoothie-2.svg', 1),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000011', 'seed/ginger-fizz-1.svg', '/seed/ginger-fizz-1.svg', 0),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000011', 'seed/ginger-fizz-2.svg', '/seed/ginger-fizz-2.svg', 1),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000012', 'seed/tej-spritz-1.svg', '/seed/tej-spritz-1.svg', 0),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000012', 'seed/tej-spritz-2.svg', '/seed/tej-spritz-2.svg', 1)
ON CONFLICT (item_id, sort_order) DO NOTHING;

-- ============================================================================
-- 8. NUTRITION INFO
-- ============================================================================
INSERT INTO nutrition_info (
  item_id, restaurant_id, item_kind, carb_level, fat_level, protein_level,
  calories, spice_level, prep_time_mins, drink_type, sugar_level, caffeine_level, abv_percent
) VALUES
  ('a2000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'food',  'high', 'med', 'med', 520, 1, 10, NULL, NULL, NULL, NULL),
  ('a2000000-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'food',  'med',  'med', 'med', 410, 0, 8,  NULL, NULL, NULL, NULL),
  ('a2000000-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'food',  'high', 'high','low', 360, 0, 3,  NULL, NULL, NULL, NULL),
  ('a2000000-0000-0000-0000-000000000004', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'food',  'high', 'med', 'low', 440, 0, 5,  NULL, NULL, NULL, NULL),
  ('a2000000-0000-0000-0000-000000000005', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'drink', NULL,   NULL,  NULL, 5,  0, 4,  'hot', 'low', 'high', NULL),
  ('a2000000-0000-0000-0000-000000000006', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'drink', NULL,   NULL,  NULL, 140,0, 4,  'cold', 'med', 'high', NULL),
  ('a2000000-0000-0000-0000-000000000007', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'drink', NULL,   NULL,  NULL, 210,0, 5,  'cold', 'med', 'none', NULL),
  ('a2000000-0000-0000-0000-000000000008', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'drink', NULL,   NULL,  NULL, 0,  0, 1,  'soft', 'low', 'none', NULL),

  ('b2000000-0000-0000-0000-000000000001', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food',  'med',  'med', 'med', 320, 1, 10, NULL, NULL, NULL, NULL),
  ('b2000000-0000-0000-0000-000000000002', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food',  'med',  'low', 'med', 240, 1, 8,  NULL, NULL, NULL, NULL),
  ('b2000000-0000-0000-0000-000000000003', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food',  'med',  'low', 'med', 380, 0, 10, NULL, NULL, NULL, NULL),
  ('b2000000-0000-0000-0000-000000000004', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food',  'low',  'med', 'high',490, 1, 18, NULL, NULL, NULL, NULL),
  ('b2000000-0000-0000-0000-000000000005', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food',  'low',  'med', 'high',640, 2, 16, NULL, NULL, NULL, NULL),
  ('b2000000-0000-0000-0000-000000000006', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food',  'med',  'med', 'high',720, 3, 20, NULL, NULL, NULL, NULL),
  ('b2000000-0000-0000-0000-000000000007', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food',  'high', 'med', 'med', 610, 0, 15, NULL, NULL, NULL, NULL),
  ('b2000000-0000-0000-0000-000000000008', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food',  'med',  'high','high',780, 2, 14, NULL, NULL, NULL, NULL),
  ('b2000000-0000-0000-0000-000000000009', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'food',  'high', 'low', 'med', 560, 1, 12, NULL, NULL, NULL, NULL),
  ('b2000000-0000-0000-0000-000000000010', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'drink', NULL,   NULL,  NULL, 180,0, 4,  'cold', 'low', 'none', NULL),
  ('b2000000-0000-0000-0000-000000000011', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'drink', NULL,   NULL,  NULL, 95, 0, 3,  'soft', 'low', 'none', NULL),
  ('b2000000-0000-0000-0000-000000000012', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'drink', NULL,   NULL,  NULL, 165,0, 4,  'hard_alcoholic', 'med', 'none', 11.50)
ON CONFLICT (item_id) DO NOTHING;

-- ============================================================================
-- 9. ALLERGEN & TAG LINKS
-- ============================================================================
INSERT INTO item_allergens (item_id, allergen_id) VALUES
  ('a2000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001'), -- gluten
  ('a2000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002'), -- dairy
  ('a2000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001'),
  ('a2000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000004'),
  ('a2000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000008'),
  ('a2000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001'),
  ('a2000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002'),
  ('a2000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001'),
  ('a2000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000002'),
  ('a2000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000004'),
  ('b2000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000005'), -- fish
  ('b2000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000002'),
  ('b2000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000004'),
  ('b2000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000001'),
  ('b2000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000002'),
  ('b2000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000001'),
  ('b2000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000002')
ON CONFLICT DO NOTHING;

INSERT INTO item_tags (item_id, tag_id) VALUES
  ('a2000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002'),
  ('a2000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000001'),
  ('a2000000-0000-0000-0000-000000000007', '20000000-0000-0000-0000-000000000001'),
  ('a2000000-0000-0000-0000-000000000007', '20000000-0000-0000-0000-000000000004'),
  ('b2000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001'),
  ('b2000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000004'),
  ('b2000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001'),
  ('b2000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000004'),
  ('b2000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000003'),
  ('b2000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000004'),
  ('b2000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000003'),
  ('b2000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000004'),
  ('b2000000-0000-0000-0000-000000000009', '20000000-0000-0000-0000-000000000001'),
  ('b2000000-0000-0000-0000-000000000009', '20000000-0000-0000-0000-000000000004'),
  ('b2000000-0000-0000-0000-000000000009', '20000000-0000-0000-0000-000000000005')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- 10. SAMPLE REVIEWS
-- ============================================================================
INSERT INTO reviews (id, restaurant_id, item_id, rating, comment, author_name, is_visible) VALUES
  ('c1000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000001', 5, 'Warm, aromatic kibbeh and generous honey!', 'Selamawit K.', true),
  ('c1000000-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'a2000000-0000-0000-0000-000000000005', 5, 'Floral Yirgacheffe bloomed perfectly.', 'Dawit M.', true),
  ('c1000000-0000-0000-0000-000000000003', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000005', 5, 'Came out sizzling in the clay pot — huge flavor.', 'Hanna T.', true),
  ('c1000000-0000-0000-0000-000000000004', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'b2000000-0000-0000-0000-000000000009', 5, 'Best Beyaynetu platter in Bole!', 'Yonas B.', true)
ON CONFLICT (id) DO NOTHING;
