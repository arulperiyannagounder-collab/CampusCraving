# CampusCraving MCP Server (`campus-craving-mcp`)

Model Context Protocol (MCP) server exposing Swiggy Campus Drop's **Campus Exclusives** workflows as structured tools for AI assistants.

## Setup

```bash
cd campus-craving-mcp
npm install
npm start
```

Set `CAMPUS_API_URL` (defaults to `http://localhost:5000`) to sync with the live Express + Supabase backend when available; all tools also maintain structured in-memory fallback state for instant hackathon demos.

## Available Tools & Example Prompts

### 1. Swiggy ParentWallet (`check_parent_wallet_balance`, `send_care_box`)
- *"Check the ParentWallet balance and healthy spending breakdown for student `24AD001`."*
- *"Send an `Exam Week Brain Fuel` care box to student `24AD001` from ParentWallet."*

### 2. Swiggy MessRescue (`list_rescue_bags`, `reserve_rescue_bag`)
- *"Show all MessRescue surplus grab bags available for tonight's 9:30 PM – 10:30 PM drop window."*
- *"Reserve the `bag-bakery` rescue bag for `Hostel A Gate` delivery."*

### 3. Swiggy MessPass Flex (`get_mess_credit_balance`, `skip_mess_meal`)
- *"Check my MessPass Flex Swiggy Money credit balance and food waste saved."*
- *"Skip `Lunch` on `Tomorrow` to swap it for ₹50 Swiggy Money credit."*

### 4. Swiggy FreshersGuide (`get_senior_playlists`, `order_from_playlist`)
- *"Show senior-curated food playlists in FreshersGuide."*
- *"Order `Masala Dosa` from the `guide-dosa` playlist and credit the senior curator reward."*
