import type {
  Aisle,
  DoorDashCartStub,
  GroceryItem,
  GroceryListResult,
  IngredientItem,
  InstacartCartStub,
  UserProfile,
  WeeklyPlanResult,
} from "./types";

const AISLE_ORDER: Aisle[] = [
  "Meat & Seafood",
  "Produce",
  "Grains & Bakery",
  "Sauces & Pantry",
  "Healthy Desserts",
  "On-the-Go Snacks",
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
    "Healthy Desserts": [],
    "On-the-Go Snacks": [],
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

  // Include 1 Weekly Healthy Dessert when enabled (scaled by household servings)
  if (profile.includeWeeklyDessert && plan.weeklyDessert) {
    const dessert = plan.weeklyDessert;
    const dessertCost = Number(
      (dessert.estimatedCostPerServingUsd * household).toFixed(2)
    );
    const dessertGrams = dessert.gramsPerServing * household;
    const dessertItem: GroceryItem = {
      ingredientId: `dessert_${dessert.id}`,
      name: `Weekly Healthy Dessert: ${dessert.groceryItemName}`,
      aisle: "Healthy Desserts",
      totalGrams: dessertGrams,
      displayQuantity: `${household}× ${dessert.servingLabel}`,
      estimatedCostUsd: dessertCost,
      skippedAsPantryStaple: false,
    };
    estimatedTotalUsd += dessertCost;
    items.push(dessertItem);
    byAisle["Healthy Desserts"].push(dessertItem);
  }

  // Include rotating On-the-Go Snacks when enabled (Grab-and-Go + Quick Make-and-Take)
  if (profile.includeOnTheGoSnacks && plan.weeklySnacks.length > 0) {
    for (const snack of plan.weeklySnacks) {
      const snackCost = Number((snack.estimatedCostPerServingUsd * household).toFixed(2));
      const snackGrams = snack.gramsPerServing * household;
      const kindTag = snack.kind === "grab_and_go" ? "Grab-and-Go" : "Make-and-Take";
      const snackItem: GroceryItem = {
        ingredientId: `snack_${snack.id}`,
        name: `${kindTag}: ${snack.groceryItemName}`,
        aisle: "On-the-Go Snacks",
        totalGrams: snackGrams,
        displayQuantity: `${household}× ${snack.servingLabel}`,
        estimatedCostUsd: snackCost,
        skippedAsPantryStaple: false,
      };
      estimatedTotalUsd += snackCost;
      items.push(snackItem);
      byAisle["On-the-Go Snacks"].push(snackItem);
    }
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
 * Instacart Developer Platform Stub (Automatic Weekly Delivery)
 * Endpoint: POST https://connect.instacart.com/idp/v1/products/products_link
 * Replace stub dispatch with server-side fetch using INSTACART_IDP_API_KEY once partner access is approved.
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
      title: `Diet Pilot 0 — Automatic Weekly Instacart Delivery (${profile.mealsPerWeek} meals + 1 dessert · ${groceryList.householdSize}×)`,
      link_type: "shopping_list",
      instructions: [
        "Automatic weekly Instacart grocery delivery from Diet Pilot 0.",
        "Link your card once — macro-matched groceries and your weekly healthy dessert order automatically every week with no clicking required.",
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
 * DoorDash Grocery / Drive Partner API Stub (Automatic Weekly Delivery)
 * Endpoint: POST https://openapi.doordash.com/drive/v2/deliveries
 * Replace stub dispatch with signed DoorDash partner JWT credentials on your backend.
 */
export function buildDoorDashCartStub(
  groceryList: GroceryListResult,
  profile: UserProfile
): DoorDashCartStub {
  const activeItems = groceryList.items.filter((i) => !i.skippedAsPantryStaple);

  return {
    provider: "doordash",
    stubStatus: "READY_FOR_PARTNER_API_KEY",
    endpoint: "https://openapi.doordash.com/drive/v2/deliveries",
    method: "POST",
    authHeaderNote: "Authorization: Bearer <DOORDASH_PARTNER_JWT> (server-side proxy)",
    payload: {
      orderName: `Diet Pilot 0 — Automatic Weekly DoorDash Delivery (${profile.mealsPerWeek} meals + 1 dessert)`,
      deliveryCadence: "AUTOMATIC_WEEKLY",
      autoOrderEnabled: true,
      servingsMultiplier: groceryList.householdSize,
      items: activeItems.map((i) => ({
        query: i.name,
        quantityGrams: i.totalGrams,
        displayQuantity: i.displayQuantity,
        estimatedUsd: i.estimatedCostUsd,
      })),
      estimatedSubtotalUsd: groceryList.estimatedTotalUsd,
    },
    previewUrl: `https://www.doordash.com/search/store/${encodeURIComponent(
      activeItems[0]?.name.split(" / ")[0] ?? "groceries"
    )}/`,
  };
}
