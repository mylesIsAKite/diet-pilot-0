import { describe, expect, it } from "vitest";
import {
  COMMON_FOODS,
  mergeFoodResults,
  normalizeBarcode,
  parseOffBarcodeResponse,
  parseOffProduct,
  parseOffSearchResponse,
  searchLocalFoods,
} from "../foodLookup";
import {
  buildDeliveredMealsForDay,
  deliveredEntryId,
  deliveredMealsToast,
  isDeliveredItemLogged,
  logDeliveredItems,
  planDayIndexForDate,
} from "../deliveredMeals";
import { createInitialCalorieTrackerState, getDayEntries, sumEntries } from "../calorieTracker";
import { generateWeeklyPlan } from "../mealGenerator";
import type { UserProfile } from "../types";

describe("Food search: built-in common foods", () => {
  it("has at least 30 everyday foods", () => {
    expect(COMMON_FOODS.length).toBeGreaterThanOrEqual(30);
  });

  it("finds common foods instantly by name or alias, case-insensitive", () => {
    expect(searchLocalFoods("greek yogurt")[0]?.name).toBe("Greek Yogurt");
    expect(searchLocalFoods("BANANA")[0]?.name).toBe("Banana");
    expect(searchLocalFoods("chicken breast")[0]?.name).toBe("Chicken Breast");
    expect(searchLocalFoods("fairlife shake")[0]?.name).toBe("Fairlife Protein Shake");
    expect(searchLocalFoods("")).toEqual([]);
    expect(searchLocalFoods("zzzzqqq")).toEqual([]);
  });

  it("returns calories and macros for local results", () => {
    const banana = searchLocalFoods("banana")[0];
    expect(banana.calories).toBe(105);
    expect(banana.proteinG).toBeGreaterThan(0);
    expect(banana.carbsG).toBe(27);
    expect(banana.source).toBe("local");
  });
});

describe("Food search: Open Food Facts parser", () => {
  const servingProduct = {
    code: "123",
    product_name: "Greek Yogurt",
    brands: "Fage, Other",
    serving_size: "170 g",
    nutriments: {
      "energy-kcal_serving": 120,
      proteins_serving: 17,
      carbohydrates_serving: 6,
      fat_serving: 3,
      "energy-kcal_100g": 70,
    },
  };

  it("prefers per-serving nutrition", () => {
    const item = parseOffProduct(servingProduct)!;
    expect(item.name).toBe("Fage Greek Yogurt");
    expect(item.calories).toBe(120);
    expect(item.proteinG).toBe(17);
    expect(item.carbsG).toBe(6);
    expect(item.fatG).toBe(3);
    expect(item.servingLabel).toContain("170 g");
    expect(item.source).toBe("openfoodfacts");
  });

  it("falls back to per 100 g and converts kJ when needed", () => {
    const item = parseOffProduct({
      product_name: "Oats",
      nutriments: { "energy-kcal_100g": 380, proteins_100g: 13, carbohydrates_100g: 60, fat_100g: 7 },
    })!;
    expect(item.calories).toBe(380);
    expect(item.servingLabel).toBe("100 g");
    const kj = parseOffProduct({ product_name: "Juice", nutriments: { energy_100g: 184, energy_unit: "kJ" } })!;
    expect(kj.calories).toBe(44);
  });

  it("skips products without a name or calories and de-duplicates search results", () => {
    expect(parseOffProduct({ nutriments: { "energy-kcal_100g": 10 } })).toBeNull();
    expect(parseOffProduct({ product_name: "No nutrition" })).toBeNull();
    const results = parseOffSearchResponse({
      products: [servingProduct, { ...servingProduct, code: "456" }, { product_name: "" }, null],
    });
    expect(results).toHaveLength(1);
    expect(parseOffSearchResponse("nope")).toEqual([]);
  });

  it("merges local results first without duplicate names", () => {
    const local = searchLocalFoods("banana");
    const online = parseOffSearchResponse({ products: [{ product_name: "Banana", nutriments: { "energy-kcal_100g": 89 } }, { product_name: "Banana Chips", nutriments: { "energy-kcal_100g": 519 } }] });
    const merged = mergeFoodResults(local, online);
    expect(merged[0].source).toBe("local");
    expect(merged.filter((m) => m.name.toLowerCase() === "banana")).toHaveLength(1);
    expect(merged.some((m) => m.name === "Banana Chips")).toBe(true);
  });
});

describe("Barcode lookup parser", () => {
  it("normalizes typed or scanned barcodes", () => {
    expect(normalizeBarcode("0 12345 67890 5")).toBe("012345678905");
    expect(normalizeBarcode("3017620422003")).toBe("3017620422003");
    expect(normalizeBarcode("123")).toBeNull();
    expect(normalizeBarcode("")).toBeNull();
  });

  it("parses a found product", () => {
    const res = parseOffBarcodeResponse(
      {
        status: 1,
        product: {
          product_name: "Nutella",
          serving_size: "15 g",
          nutriments: { "energy-kcal_serving": 80, proteins_serving: 0.9, carbohydrates_serving: 8.6, fat_serving: 4.6 },
        },
      },
      "3017620422003"
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.item.name).toBe("Nutella");
      expect(res.item.calories).toBe(80);
      expect(res.item.barcode).toBe("3017620422003");
    }
  });

  it("reports not found and missing nutrition", () => {
    expect(parseOffBarcodeResponse({ status: 0 }, "00000000")).toEqual({ ok: false, reason: "not_found" });
    expect(parseOffBarcodeResponse(null, "00000000")).toEqual({ ok: false, reason: "not_found" });
    expect(parseOffBarcodeResponse({ status: 1, product: { product_name: "Mystery" } }, "00000000")).toEqual({
      ok: false,
      reason: "no_nutrition",
    });
  });
});

const PROFILE: UserProfile = {
  weightLbs: 175,
  goal: "muscle_gain",
  pace: "steady",
  dietStyle: "high_protein",
  allergies: [],
  dislikes: [],
  weeklyBudgetUsd: 95,
  cookingSkill: "under_30",
  householdSize: 1,
  spiceTolerance: "medium",
  mealsPerWeek: 10,
  budgetMode: true,
  pantryStaplesOwned: true,
  beginnerMode: true,
  includeWeeklyDessert: true,
  includeOnTheGoSnacks: true,
  preferredProvider: "instacart",
  activeTier: "pro",
};

describe("Log delivered meals", () => {
  const plan = generateWeeklyPlan(PROFILE, 0);
  // Wednesday Dec 30, 2026
  const wednesday = new Date(2026, 11, 30);
  const sunday = new Date(2026, 11, 27);

  it("maps weekdays to plan day indexes (Monday = 0)", () => {
    expect(planDayIndexForDate(sunday)).toBe(6);
    expect(planDayIndexForDate(wednesday)).toBe(2);
  });

  it("builds today's delivered meals plus snack and dessert when toggles are on", () => {
    const items = buildDeliveredMealsForDay(plan, PROFILE, wednesday);
    const meals = items.filter((i) => i.kind === "meal");
    expect(meals.length).toBe(plan.meals.filter((m) => m.dayIndex === 2).length);
    expect(meals.length).toBeGreaterThan(0);
    expect(items.some((i) => i.kind === "snack")).toBe(plan.weeklySnacks.length > 0);
    expect(items.some((i) => i.kind === "dessert")).toBe(plan.weeklyDessert !== null);
    for (const item of items) expect(item.calories).toBeGreaterThan(0);
  });

  it("leaves out snacks and dessert when those toggles are off", () => {
    const items = buildDeliveredMealsForDay(
      plan,
      { includeOnTheGoSnacks: false, includeWeeklyDessert: false },
      wednesday
    );
    expect(items.every((i) => i.kind === "meal")).toBe(true);
  });

  it("logs all of today's delivered meals in one tap and blocks duplicates", () => {
    const key = "2026-12-30";
    const items = buildDeliveredMealsForDay(plan, PROFILE, wednesday);
    const first = logDeliveredItems(createInitialCalorieTrackerState(), key, items);
    expect(first.added).toHaveLength(items.length);
    const entries = getDayEntries(first.state, key);
    expect(entries).toHaveLength(items.length);
    expect(entries[0].id).toBe(deliveredEntryId(key, items[0].key));
    expect(sumEntries(entries).calories).toBe(items.reduce((n, i) => n + i.calories, 0));
    expect(deliveredMealsToast(first)).toMatch(/Added \d+ delivered meals? from your weekly box!/);

    const second = logDeliveredItems(first.state, key, items);
    expect(second.added).toHaveLength(0);
    expect(second.alreadyLogged).toHaveLength(items.length);
    expect(getDayEntries(second.state, key)).toHaveLength(items.length);
    expect(deliveredMealsToast(second)).toContain("already");
  });

  it("logs one delivered meal at a time, then the rest", () => {
    const key = "2026-12-30";
    const items = buildDeliveredMealsForDay(plan, PROFILE, wednesday);
    const one = logDeliveredItems(createInitialCalorieTrackerState(), key, [items[0]]);
    expect(getDayEntries(one.state, key)).toHaveLength(1);
    expect(isDeliveredItemLogged(one.state, key, items[0])).toBe(true);
    const rest = logDeliveredItems(one.state, key, items);
    expect(rest.added).toHaveLength(items.length - 1);
    expect(getDayEntries(rest.state, key)).toHaveLength(items.length);
  });
});
