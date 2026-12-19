import type {
  Aisle,
  GroceryItem,
  GroceryListResult,
  IngredientItem,
  InstacartCartStub,
  UserProfile,
  WalmartCartStub,
  WeeklyPlanResult,
} from "./types";

const AISLE_ORDER: Aisle[] = [
  "Meat & Seafood",
  "Produce",
  "Grains & Bakery",
  "Sauces & Pantry",
];

function formatQuantity(grams: number, unitLabel: string): string {
  if (unitLabel === "lb") {
    const lbs = Math.max(0.25, Math.round((grams / 453.592) * 4) / 4);
    return `${lbs} lb (${grams}g)`;
  }
  if (grams >= 1000) {
    return `${(grams / 1000).toFixed(2)} kg`;
  }
  return `${grams} g`;
}

export function buildGroceryList(
  plan: WeeklyPlanResult,
  profile: UserProfile
): GroceryListResult {
  const household = Math.max(1, Math.min(8, Math.round(profile.householdSize || 1)));
  const totals = new Map<string, { item: IngredientItem; grams: number }>();

  const add = (item: IngredientItem, grams: number) => {
    const scaled = grams * household;
    const existing = totals.get(item.id);
    if (existing) {
      existing.grams += scaled;
    } else {
      totals.set(item.id, { item, grams: scaled });
    }
  };

  for (const meal of plan.meals) {
    add(meal.protein.item, meal.protein.grams);
    add(meal.veggie.item, meal.veggie.grams);
    add(meal.carb.item, meal.carb.grams);
    add(meal.sauce.item, meal.sauce.grams);
  }

  const byAisle: Record<Aisle, GroceryItem[]> = {
    "Meat & Seafood": [],
    Produce: [],
    "Grains & Bakery": [],
    "Sauces & Pantry": [],
  };

  const items: GroceryItem[] = [];
  let estimatedTotalUsd = 0;
  let skippedPantryCount = 0;

  for (const { item, grams } of totals.values()) {
    const skippedAsPantryStaple =
      profile.pantryStaplesOwned && item.isPantryStaple;
    const cost = Number(((grams / 100) * item.costPer100gUsd).toFixed(2));

    if (skippedAsPantryStaple) {
      skippedPantryCount += 1;
    } else {
      estimatedTotalUsd += cost;
    }

    const groceryItem: GroceryItem = {
      ingredientId: item.id,
      name: item.name,
      aisle: item.aisle,
      totalGrams: Math.round(grams),
      displayQuantity: formatQuantity(Math.round(grams), item.unitLabel),
      estimatedCostUsd: skippedAsPantryStaple ? 0 : cost,
      skippedAsPantryStaple,
    };

    items.push(groceryItem);
    byAisle[item.aisle].push(groceryItem);
  }

  for (const aisle of AISLE_ORDER) {
    byAisle[aisle].sort((a, b) => b.estimatedCostUsd - a.estimatedCostUsd);
  }
  items.sort(
    (a, b) =>
      AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle) ||
      b.estimatedCostUsd - a.estimatedCostUsd
  );

  const roundedTotal = Number(estimatedTotalUsd.toFixed(2));
  const totalServings = plan.meals.length * household;
  const estimatedCostPerMealUsd =
    totalServings > 0 ? Number((roundedTotal / totalServings).toFixed(2)) : 0;
  const withinBudget = roundedTotal <= profile.weeklyBudgetUsd;
  const overBudgetByUsd = withinBudget
    ? 0
    : Number((roundedTotal - profile.weeklyBudgetUsd).toFixed(2));

  return {
    items,
    byAisle,
    activeItemCount: items.length - skippedPantryCount,
    skippedPantryCount,
    estimatedTotalUsd: roundedTotal,
    estimatedCostPerMealUsd,
    weeklyBudgetUsd: profile.weeklyBudgetUsd,
    withinBudget,
    overBudgetByUsd,
    householdSize: household,
    totalServings,
  };
}

/**
 * Instacart Developer Platform Stub
 * Endpoint: POST https://connect.instacart.com/idp/v1/products/products_link
 * Docs: https://docs.instacart.com/developer_platform_api/api/products/create_shopping_list_page
 * Replace stub dispatch with server-side fetch using INSTACART_API_KEY once partner access is approved.
 */
export function buildInstacartCartStub(
  groceryList: GroceryListResult,
  profile: UserProfile
): InstacartCartStub {
  const activeItems = groceryList.items.filter((i) => !i.skippedAsPantryStaple);
  const line_items = activeItems.map((item) => ({
    name: item.name,
    quantity: Math.max(1, Math.round(item.totalGrams / 100) / 10),
    unit: "kg",
    display_text: `${item.name} — ${item.displayQuantity}`,
  }));

  return {
    provider: "instacart",
    stubStatus: "READY_FOR_PARTNER_API_KEY",
    endpoint: "https://connect.instacart.com/idp/v1/products/products_link",
    method: "POST",
    authHeaderNote: "Authorization: Bearer <INSTACART_IDP_API_KEY> (server-side proxy)",
    payload: {
      title: `Diet Pilot 0 — Weekly Macro Cart (${profile.mealsPerWeek} meals · ${groceryList.householdSize}x)`,
      link_type: "shopping_list",
      instructions: [
        "Pre-filled macro-matched weekly basket from Diet Pilot 0.",
        "Review quantities and tap Checkout on Instacart — no blind auto-charges.",
      ],
      line_items,
      landing_page_configuration: {
        partner_linkback_url: "https://dietpilot0.app/cart-return",
        enable_pantry_items: !profile.pantryStaplesOwned,
      },
    },
    previewUrl: `https://www.instacart.com/store/s?k=${encodeURIComponent(
      activeItems
        .slice(0, 3)
        .map((i) => i.name.split(" / ")[0])
        .join(", ")
    )}`,
  };
}

/**
 * Walmart Recipe / Affiliate Cart API Stub
 * Endpoint: POST https://developer.api.walmart.com/api-proxy/service/affil/cart/v1/items
 * Replace stub dispatch with signed Walmart I/O partner credentials on your backend.
 */
export function buildWalmartCartStub(
  groceryList: GroceryListResult,
  profile: UserProfile
): WalmartCartStub {
  const activeItems = groceryList.items.filter((i) => !i.skippedAsPantryStaple);

  return {
    provider: "walmart",
    stubStatus: "READY_FOR_PARTNER_API_KEY",
    endpoint: "https://developer.api.walmart.com/api-proxy/service/affil/cart/v1/items",
    method: "POST",
    authHeaderNote: "WM_SEC.KEY_VERSION + WM_CONSUMER.ID signature (server-side proxy)",
    payload: {
      cartName: `Diet Pilot 0 Weekly Basket (${profile.mealsPerWeek} meals)`,
      fulfillmentType: "DELIVERY",
      servingsMultiplier: groceryList.householdSize,
      items: activeItems.map((i) => ({
        query: i.name,
        quantityGrams: i.totalGrams,
        displayQuantity: i.displayQuantity,
        estimatedUsd: i.estimatedCostUsd,
      })),
      estimatedSubtotalUsd: groceryList.estimatedTotalUsd,
    },
    previewUrl: `https://www.walmart.com/search?q=${encodeURIComponent(
      activeItems[0]?.name.split(" / ")[0] ?? "chicken breast"
    )}`,
  };
}
