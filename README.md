# CampusCraving (Swiggy Campus Drop)

A hyperlocal campus food ordering, mess-credit, and multi-student group ordering platform built for hostel students. **CampusCraving** reduces hostel food waste, cuts delivery fees through scheduled batch drops, and integrates the **Swiggy Builders Club 7-tool Food MCP** flow alongside custom Campus Exclusives MCP tools.

**Live Links**
- **Frontend (Vercel):** https://campus-craving-frontend-mu.vercel.app
- **Backend API (Render):** https://campuscraving-1.onrender.com

---

## Key Features

### 1. Group Order (Batch Hostel Drops)
- Coordinate group orders across scheduled campus drop batches (up to 25 students).
- Add friends by Student ID, assign individual dishes, and split costs with a single shared batch delivery fee (₹20).
- Real-time invite notifications and confirmation sync (`Pending Confirmation` → `Confirmed`) backed by Supabase and Render.

### 2. MessPass Flex & Dual Streak Tracker
- Skip mess meals at least 4 hours in advance to convert them into Swiggy Money credits.
- 12-week LeetCode-style heatmap calendar tracking two streaks:
  - **Zero-Waste Streak:** 5 consecutive days unlocks ₹25 bonus Swiggy Money.
  - **Daily Campus Streak:** 5 consecutive days unlocks 1x Free Delivery.

### 3. Campus Exclusives
- **ParentWallet:** Monthly meal allowance top-ups, healthy-choice cashback nudges, and one-tap care boxes (e.g., Exam Week Brain Fuel, Hostel Immunity Kit).
- **MessRescue:** Heavily discounted rescue bags from surplus canteen food to prevent waste.
- **FreshersGuide:** Curated budget-friendly playlists (e.g., Top 5 Dosa Spots Under ₹80) with food thumbnails and one-tap add to cart.

### 4. Delivery Story Login Flow
- 3-stage minimalist delivery flow: full-screen intro ride to `TIFFIN EXPRESS` → login screen with parked delivery partner → post-login transition ride straight to campus.

---

## Swiggy MCP Integration (`campus-craving-mcp`)

Implements the **Swiggy Builders Club 7-Tool Food Ordering Recipe** (with live `SWIGGY_MCP_URL` support and graceful Supabase/local fallback):
- `get_addresses` — Resolve saved campus/hostel delivery addresses.
- `search_restaurants` — Filter strictly to `availabilityStatus === "OPEN"`.
- `get_restaurant_menu` — Dedicated menu lookup with `inStock` filtering.
- `update_food_cart` / `get_food_cart` — Single-restaurant cart management with subtotal, packaging, GST, delivery fee, and `to_pay` calculations.
- `fetch_food_coupons` / `apply_food_coupon` — COD-compatible coupon lookup and application.
- `place_food_order` — Enforces hard `to_pay <= 1000` INR cart cap and explicit `confirmed: true` Cash (COD) check.
- `track_food_order` — Live status/ETA tracking with a `>= 10s` polling interval guard (`429` on rapid polls).

**8 Custom Campus Exclusives MCP Tools:**
`check_parent_wallet_balance`, `send_care_box`, `list_rescue_bags`, `reserve_rescue_bag`, `get_mess_credit_balance`, `skip_mess_meal`, `get_senior_playlists`, `order_from_playlist`.

---

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Lucide React
- **Backend:** Node.js, Express.js (`campus-craving-backend/server.js`)
- **Database:** Supabase (PostgreSQL) — `notifications`, `order_members`, `mess_skips`, `parent_wallets`, `care_box_orders`, `rescue_bags`, `rescue_reservations`, `senior_rewards`, `food_items`
- **MCP Server:** `campus-craving-mcp` (`index.js` + `swiggyMcp.js`)
- **Deployment:** Vercel (Frontend), Render (Backend), GitHub auto-deploy CI/CD

---

## Local Setup

### 1. Frontend
```bash
npm install
npm run dev
