# BistroFlow — Multi-Tenant QR Menu & Table Ordering

A production-ready, multi-tenant **QR Menu & Table Ordering** web application for restaurants, hotels, cafes, and coffee shops, built with **Next.js App Router, TypeScript, Tailwind CSS, Zustand, Zod, `next-intl`, and Supabase (PostgreSQL, Auth, Realtime, Storage)**.

---

## Architecture Overview

- **Multi-Tenant Path Routing:**
  - Customer Menu: `/r/[restaurant-slug]?t=[table-token]`
  - Staff & Kitchen Dashboard: `/admin/[restaurant-slug]/orders`, `/menu`, `/tables`, `/analytics`, `/history`, `/settings`
  - Platform Super-Admin Console: `/super-admin`
- **Why Supabase:**
  - Normalized PostgreSQL schema with Row Level Security (`restaurant_id` isolation & role checks)
  - Realtime `postgres_changes` pushing new orders & service requests to staff and order status back to tables
  - Auth for `owner`, `manager`, `staff`, and global `platform_admins`
  - Storage buckets (`menu-images`, `restaurant-logos`)
- **Security & Reliability:**
  - Cryptographic 48-char table `qr_token` (token rotation immediately invalidates old printed QR codes)
  - Server-side price, modifier, tax, and service charge calculation (never trusts client prices)
  - Idempotent order submission (`idempotency_key`) + per-table sliding-window rate limiting
  - PWA Service Worker (`public/sw.js`) for offline menu browsing + queued order auto-retry

---

## Local Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your hosted Supabase credentials:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Optional Web Push & Telegram notifications
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:admin@bistroflow.app
TELEGRAM_BOT_TOKEN=
```

### 3. Run Supabase Migrations & Seed Data
In your Supabase Dashboard **SQL Editor** (or via Supabase CLI `supabase db push`):
1. Execute `supabase/migrations/202612080001_initial_schema.sql`
2. Execute `supabase/seed.sql` (seeds **Kaffa House Cafe** and **Zoma Bistro & Grill** with tables, categories, 2-image items, nutrition info, allergens, tags, and reviews)

### 4. Start Development Server & Initialize Demo Staff
```bash
npm run dev
```
Visit `http://localhost:3000/login` and click **Initialize Demo Staff Accounts** (in development) to provision:
- `owner@kaffa.demo` / `DemoPassword123!` (Kaffa House Cafe Owner)
- `manager@zoma.demo` / `DemoPassword123!` (Zoma Bistro Manager)
- `staff@zoma.demo` / `DemoPassword123!` (Zoma Bistro Kitchen/Waiter)
- `superadmin@bistroflow.app` / `DemoPassword123!` (Platform Super-Admin)

### 5. Run Verification Commands
```bash
npm run typecheck
npm run test
npm run build
```

---

## Deploying to Vercel + Supabase

1. Push your repository to GitHub and import into **Vercel**.
2. Add all variables from `.env.example` in Vercel **Project Settings → Environment Variables** (set `NEXT_PUBLIC_APP_URL` to your production URL).
3. Ensure `supabase/migrations/202612080001_initial_schema.sql` is applied to your production Supabase project and Realtime is enabled on `orders`, `order_status_history`, `service_requests`, and `items`.
4. Deploy.

---

## Admin User Guide

1. **Live Orders Board (`/admin/[slug]/orders`):**
   - When a customer places an order, a popup + repeating two-tone chime alerts staff until accepted.
   - Drag/advance tickets across **New → Accepted → Preparing → Ready → Served → Paid/Completed** with live elapsed timers and table filters.
   - Use the **Table Service Requests** bar at the top to acknowledge/resolve **Call Waiter** and **Request Bill** requests.
   - Click **KOT / Bill** on any ticket for an 80mm thermal/A4 printable kitchen ticket or customer receipt.
2. **Menu Studio (`/admin/[slug]/menu`):**
   - Switch between **Food** and **Drinks**, click **Seed 19 Default Categories** for standard hospitality categories, or add/rename/hide categories.
   - Drag and drop items to reorder, toggle **Sold Out** in one click, upload up to 2 photos per item (auto-cropped to 4:3 and compressed to WebP), configure nutrition/allergens/modifiers/pairings, and bulk import/export CSV.
3. **Tables & QR Studio (`/admin/[slug]/tables`):**
   - Add dining tables, download individual **PNG/SVG** QR codes, click **Print-Ready A4 QR Sheet / PDF** to print branded table cards, or **Rotate Token** to invalidate compromised QR codes.
4. **Analytics & History (`/admin/[slug]/analytics`, `/history`):**
   - Filter by date range to inspect today's revenue, period revenue, AOV, peak ordering hours, top dishes, table volume, and ratings summary.
5. **Settings & Super-Admin (`/admin/[slug]/settings`, `/super-admin`):**
   - Customize brand color, logo, currency (default `ETB`), tax/service charge %, opening hours, languages (`EN`, `AM`, `AR`), Telegram forwarding, and staff roles. Super-Admins can onboard new venues and manage subscription statuses from `/super-admin`.
