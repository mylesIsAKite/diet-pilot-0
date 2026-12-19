# DIET PILOT 0

Pure monochrome nutrition, macro-matched grocery cart builder, and judgment-free beginner gym coaching web app — built with React, TypeScript, and Vite.

## Features

- **Pure Black-and-White Futuristic Monochrome UI:** `#000000` canvas, subtle geometric hairline grid, solid `#09090B` elevated surfaces, high-contrast `#E4E4E7`/`#D4D4D8` secondary typography, and minimal white glow accents — fully mobile-friendly.
- **60-Second Interactive Onboarding Quiz:** Choose Target Body Look (*Lean, Athletic, Muscular, Power/Strong, Just Active*), Preferred Workout Style (*Calisthenics, Beginner Gym Machines, Free Weights, Home Dumbbells, Mobility/Low-Impact*), and Pace (*Gentle, Steady, Aggressive*), then click **Adopt My Plan** to auto-configure macros, workout track, Beginner Mode (`Beginner: ON / OFF`), and weekly meal cart.
- **Rotating Meal Plan Generator (`src/lib/mealGenerator.ts`):**
  - 5 proteins × 8 vegetables × 6 carbs × 8 sauces = **1,920 base meals** × 3 formats (*Macro Bowl, Wrap/Tacos, Sheet-Pan/Skillet*) = **5,760 variations**.
  - **Smart Weekly Budget Basket** mode overlaps 1 bulk protein, 2 veggies, 2 carbs, and 3 sauces to minimize weekly grocery cost and waste; **Variety Mode** rotates across the full filtered library.
  - Filters out allergies (`dairy`, `gluten`, `nuts`, `shellfish`, `soy`), dislikes, diet styles (`standard`, `high_protein`, `keto`, `vegetarian`, `vegan`, `pescatarian`, `halal`, `kosher`), spice tolerance, and cooking skill; scales gram weights to hit daily macro targets.
- **Weekly Grocery Calculator & Cart Builder (`src/lib/groceryCart.ts`):**
  - Aggregates ingredients across household size/servings into an aisle-grouped, cost-estimated list with budget cap tracking and pantry-staple skipping.
  - Includes **1 rotating Weekly Healthy Dessert** per week (e.g., *Greek Yogurt Protein Cheesecake Cup*, *Dark Chocolate PB Protein Bites*, *Warm Berry Protein Crumble*, *60-Second Chocolate Protein Mug Cake*, *High-Protein Ice Cream Pint*) automatically added to the weekly grocery order.
  - Typed partner integration stubs for **Automatic Weekly Instacart & DoorDash Grocery Delivery** (link card once, groceries order automatically every week with no clicking required) — ready for server-side partner API keys.
- **Interactive Muscle Map & Beginner Tracks (`src/components/MuscleExplorer.tsx`):**
  - 9 clickable muscle groups (*Chest, Back, Shoulders, Biceps, Triceps, Abs & Core, Quads, Hamstrings, Glutes*) with **Beginner Mode (`Beginner: ON / OFF`)** prioritizing guided machines and low-attention stations, plus joint-safe mobility options and form cues.
- **Three-Tier Subscription & Gating Logic (`src/lib/tiers.ts`):**
  - **Free ($0/mo):** Workouts, interactive muscle map, basic macro plan & text-only grocery list.
  - **Pro ($14.99/mo):** Automatic weekly Instacart & DoorDash grocery delivery (link card once, zero clicking) up to **15 meals/week** + optional rotating Weekly Healthy Dessert & On-the-Go Snacks (Grab-and-Go + Quick Make-and-Take, toggleable ON/OFF) + full customization.
  - **Bulk Deal ($24.99/mo):** Triggered at **16–21 meals/week** (full-week coverage, bulkers, families).
  - **Premium ($79–$99/mo):** Full food ordering + 1-on-1 human coaching calls (weekly in Month 1, stepping down to biweekly/monthly after Month 1).
  - Includes a **Live Sandbox Tier Switcher** in the header to test every tier's gating and upsell prompts immediately.

## Local Development

```bash
npm install
npm run dev
```

## Testing & Production Build

```bash
npm test
npm run build
```

## Architecture Overview

```text
src/
├── data/
│   ├── ingredients.ts       # 5 proteins, 8 veggies, 6 carbs, 8 sauces, 3 formats
│   └── muscles.ts           # 9 muscle groups with beginner & mobility options
├── lib/
│   ├── types.ts             # Shared TypeScript interfaces
│   ├── tiers.ts             # Free / Pro / Bulk Deal (15-meal cutoff) / Premium gating
│   ├── mealGenerator.ts     # Macro calculator, dietary filter, budget/variety planner
│   ├── groceryCart.ts       # Aisle aggregator + Instacart IDP & DoorDash Auto-Weekly API stubs
│   └── __tests__/
│       └── dietPilot.test.ts
├── components/
│   ├── HeroLanding.tsx
│   ├── OnboardingQuiz.tsx
│   ├── CustomizationPanel.tsx
│   ├── MealPlanView.tsx
│   ├── GroceryCartView.tsx
│   ├── MuscleExplorer.tsx
│   └── CoachingPanel.tsx
├── App.tsx
└── styles.css
```

## Instacart & DoorDash Partner API Setup (Next Steps)

Both cart integrations are currently implemented as typed client-side stubs in `src/lib/groceryCart.ts` so you can inspect the exact request payloads without exposing credentials in the browser:

1. **Instacart Developer Platform (IDP):**
   - Apply for partner access at the Instacart Developer Platform and obtain `INSTACART_IDP_API_KEY`.
   - Add a small backend proxy route (e.g., `POST /api/cart/instacart`) that forwards `buildInstacartCartStub().payload` to `https://connect.instacart.com/idp/v1/products/products_link` with `Authorization: Bearer $INSTACART_IDP_API_KEY` and returns the hosted `products_link_url`.
2. **DoorDash Grocery / Drive Partner API:**
   - Obtain DoorDash partner JWT credentials (`DOORDASH_PARTNER_JWT`).
   - Forward `buildDoorDashCartStub().payload` through a scheduled server-side job / backend proxy route (`POST /api/cart/doordash`) for automatic weekly grocery delivery.
3. **Self-Hosting:**
   - Build static assets with `npm run build` and serve `dist/` on Vercel, Netlify, Cloudflare Pages, or any Node/static host.
