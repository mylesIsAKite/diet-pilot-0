import { describe, expect, it } from "vitest";
import { buildDoorDashCartStub, buildGroceryList, buildInstacartCartStub } from "../groceryCart";
import { calculateMacroTargets, filterLibrary, generateWeeklyPlan } from "../mealGenerator";
import { evaluateTierAccess, PRO_MEAL_LIMIT } from "../tiers";
import type { UserProfile } from "../types";

const BASE_PROFILE: UserProfile = {
  weightLbs: 180,
  goal: "muscle_gain",
  pace: "steady",
  dietStyle: "high_protein",
  allergies: [],
  dislikes: [],
  weeklyBudgetUsd: 95,
  cookingSkill: "under_30",
  householdSize: 1,
  spiceTolerance: "hot",
  mealsPerWeek: 10,
  budgetMode: true,
  pantryStaplesOwned: true,
  beginnerMode: true,
  includeWeeklyDessert: true,
  includeOnTheGoSnacks: true,
  preferredProvider: "instacart",
  activeTier: "pro",
};

describe("Meal variation library & generator", () => {
  it("reports exact 1,920 base variations and 5,760 format variations from starter slots", () => {
    const plan = generateWeeklyPlan(BASE_PROFILE);
    expect(plan.rawBaseVariations).toBe(1920);
    expect(plan.rawFormatVariations).toBe(5760);
    expect(plan.filteredBaseVariations).toBe(1920);
    expect(plan.meals).toHaveLength(10);
  });

  it("filters allergies, dislikes, diet styles, and spice tolerance accurately", () => {
    const profile: UserProfile = {
      ...BASE_PROFILE,
      dietStyle: "vegan",
      allergies: ["gluten"],
      dislikes: ["broccoli", "carrots"],
      spiceTolerance: "none",
    };

    const filtered = filterLibrary(profile);
    expect(filtered.proteins.every((p) => p.diets.includes("vegan"))).toBe(true);
    expect(filtered.carbs.every((c) => !c.allergens.includes("gluten"))).toBe(true);
    expect(filtered.veggies.some((v) => v.id === "broccoli" || v.id === "carrots")).toBe(false);
    expect(filtered.sauces.every((s) => s.spiceLevel === "none")).toBe(true);

    const plan = generateWeeklyPlan(profile);
    expect(plan.meals).toHaveLength(10);
    for (const meal of plan.meals) {
      expect(meal.carb.item.allergens).not.toContain("gluten");
      expect(meal.veggie.item.id).not.toBe("broccoli");
      expect(meal.sauce.item.spiceLevel).toBe("none");
    }
  });

  it("handles keto + gluten allergy cleanly via riced cauliflower fallback", () => {
    const ketoProfile: UserProfile = {
      ...BASE_PROFILE,
      dietStyle: "keto",
      allergies: ["gluten"],
    };
    const plan = generateWeeklyPlan(ketoProfile);
    expect(plan.macros.dailyCarbsG).toBe(35);
    expect(plan.meals[0].carb.item.id).toBe("cauliflower_rice");
    expect(plan.warnings.length).toBeGreaterThan(0);
  });

  it("scales macros differently for weight loss vs powerlifting", () => {
    const cut = calculateMacroTargets({ ...BASE_PROFILE, goal: "weight_loss", pace: "aggressive" });
    const bulk = calculateMacroTargets({ ...BASE_PROFILE, goal: "powerlifting", pace: "aggressive" });
    expect(bulk.dailyCalories).toBeGreaterThan(cut.dailyCalories + 800);
    expect(bulk.perMealProteinG).toBeGreaterThan(45);
  });

  it("constrains unique ingredients in budget mode compared to variety mode", () => {
    const budgetPlan = generateWeeklyPlan({ ...BASE_PROFILE, mealsPerWeek: 12, budgetMode: true });
    const varietyPlan = generateWeeklyPlan({ ...BASE_PROFILE, mealsPerWeek: 12, budgetMode: false });

    expect(budgetPlan.basketSummary.proteinsUsed.length).toBe(1);
    expect(budgetPlan.basketSummary.veggiesUsed.length).toBeLessThanOrEqual(2);
    expect(budgetPlan.basketSummary.carbsUsed.length).toBeLessThanOrEqual(2);
    expect(budgetPlan.basketSummary.saucesUsed.length).toBeLessThanOrEqual(3);
    expect(budgetPlan.basketSummary.uniqueIngredientCount).toBeLessThan(
      varietyPlan.basketSummary.uniqueIngredientCount
    );
  });
});

describe("Grocery list aggregator & cart stubs", () => {
  it("scales quantities by household size and respects pantry staples toggle", () => {
    const singlePlan = generateWeeklyPlan({ ...BASE_PROFILE, mealsPerWeek: 7, budgetMode: false });
    const singleList = buildGroceryList(singlePlan, {
      ...BASE_PROFILE,
      householdSize: 1,
      pantryStaplesOwned: false,
    });
    const familyList = buildGroceryList(singlePlan, {
      ...BASE_PROFILE,
      householdSize: 3,
      pantryStaplesOwned: false,
    });

    expect(familyList.totalServings).toBe(singleList.totalServings * 3);
    expect(familyList.estimatedTotalUsd).toBeGreaterThan(singleList.estimatedTotalUsd * 2.8);

    const pantrySkippedList = buildGroceryList(singlePlan, {
      ...BASE_PROFILE,
      householdSize: 1,
      pantryStaplesOwned: true,
    });
    expect(pantrySkippedList.skippedPantryCount).toBeGreaterThan(0);
    expect(pantrySkippedList.estimatedTotalUsd).toBeLessThan(singleList.estimatedTotalUsd);
  });

  it("rotates a Weekly Healthy Dessert and includes it in the grocery list respecting allergies", () => {
    const week1 = generateWeeklyPlan(BASE_PROFILE, 0);
    const week2 = generateWeeklyPlan(BASE_PROFILE, 1);
    expect(week1.weeklyDessert?.name).not.toBe(week2.weeklyDessert?.name);

    const list = buildGroceryList(week1, BASE_PROFILE);
    expect(list.byAisle["Healthy Desserts"]).toHaveLength(1);
    expect(list.byAisle["Healthy Desserts"][0].name).toContain("Weekly Healthy Dessert");

    const dairyNutFree = generateWeeklyPlan(
      { ...BASE_PROFILE, allergies: ["dairy", "nuts"] },
      0
    );
    expect(dairyNutFree.weeklyDessert?.allergens).not.toContain("dairy");
    expect(dairyNutFree.weeklyDessert?.allergens).not.toContain("nuts");
  });

  it("rotates Grab-and-Go and Make-and-Take On-the-Go Snacks and supports optional ON/OFF toggles", () => {
    const week1 = generateWeeklyPlan(BASE_PROFILE, 0);
    const week2 = generateWeeklyPlan(BASE_PROFILE, 1);

    expect(week1.weeklySnacks).toHaveLength(2);
    expect(week1.weeklySnacks.some((s) => s.kind === "grab_and_go")).toBe(true);
    expect(week1.weeklySnacks.some((s) => s.kind === "make_and_take")).toBe(true);
    expect(week1.weeklySnacks[0].id).not.toBe(week2.weeklySnacks[0].id);

    const listOn = buildGroceryList(week1, BASE_PROFILE);
    expect(listOn.byAisle["On-the-Go Snacks"]).toHaveLength(2);
    expect(listOn.byAisle["Healthy Desserts"]).toHaveLength(1);

    // Toggle both OFF -> excluded from plan and automatic grocery order
    const mealsOnlyProfile: UserProfile = {
      ...BASE_PROFILE,
      includeWeeklyDessert: false,
      includeOnTheGoSnacks: false,
    };
    const mealsOnlyPlan = generateWeeklyPlan(mealsOnlyProfile, 0);
    expect(mealsOnlyPlan.weeklyDessert).toBeNull();
    expect(mealsOnlyPlan.weeklySnacks).toHaveLength(0);

    const listOff = buildGroceryList(mealsOnlyPlan, mealsOnlyProfile);
    expect(listOff.byAisle["Healthy Desserts"]).toHaveLength(0);
    expect(listOff.byAisle["On-the-Go Snacks"]).toHaveLength(0);
    expect(listOff.estimatedTotalUsd).toBeLessThan(listOn.estimatedTotalUsd);

    const nutDairyFree = generateWeeklyPlan(
      { ...BASE_PROFILE, allergies: ["nuts", "dairy"] },
      0
    );
    for (const snack of nutDairyFree.weeklySnacks) {
      expect(snack.allergens).not.toContain("nuts");
      expect(snack.allergens).not.toContain("dairy");
    }
  });

  it("builds typed Instacart and DoorDash automatic weekly delivery stubs", () => {
    const plan = generateWeeklyPlan(BASE_PROFILE);
    const list = buildGroceryList(plan, BASE_PROFILE);

    const instacart = buildInstacartCartStub(list, BASE_PROFILE);
    expect(instacart.stubStatus).toBe("READY_FOR_PARTNER_API_KEY");
    expect(instacart.endpoint).toContain("/idp/v1/products/products_link");
    expect(instacart.payload.link_type).toBe("shopping_list");
    expect(instacart.payload.line_items.length).toBe(list.activeItemCount);

    const doorDash = buildDoorDashCartStub(list, BASE_PROFILE);
    expect(doorDash.stubStatus).toBe("READY_FOR_PARTNER_API_KEY");
    expect(doorDash.provider).toBe("doordash");
    expect(doorDash.payload.deliveryCadence).toBe("AUTOMATIC_WEEKLY");
    expect(doorDash.payload.autoOrderEnabled).toBe(true);
    expect(doorDash.payload.items.length).toBe(list.activeItemCount);
    expect(doorDash.payload.estimatedSubtotalUsd).toBe(list.estimatedTotalUsd);
  });
});

describe("Three-tier subscription & 15-meal Bulk Deal gating", () => {
  it("blocks grocery ordering on Free tier and suggests Pro or Bulk Deal", () => {
    const free10 = evaluateTierAccess("free", 10);
    expect(free10.canUseGroceryCart).toBe(false);
    expect(free10.canOrderSelectedMeals).toBe(false);
    expect(free10.recommendedTier).toBe("pro");

    const free18 = evaluateTierAccess("free", 18);
    expect(free18.recommendedTier).toBe("bulk");
  });

  it("allows Pro up to 15 meals/week and triggers Bulk Deal at 16+ meals", () => {
    const pro15 = evaluateTierAccess("pro", PRO_MEAL_LIMIT);
    expect(pro15.canUseGroceryCart).toBe(true);
    expect(pro15.canOrderSelectedMeals).toBe(true);
    expect(pro15.requiresBulkUpgrade).toBe(false);

    const pro16 = evaluateTierAccess("pro", PRO_MEAL_LIMIT + 1);
    expect(pro16.canUseGroceryCart).toBe(true);
    expect(pro16.canOrderSelectedMeals).toBe(false);
    expect(pro16.requiresBulkUpgrade).toBe(true);
    expect(pro16.recommendedTier).toBe("bulk");
    expect(pro16.upsellReason).toContain("Bulk Deal");
  });

  it("unlocks 21 meals on Bulk Deal and adds human coaching cadence on Premium", () => {
    const bulk21 = evaluateTierAccess("bulk", 21);
    expect(bulk21.canOrderSelectedMeals).toBe(true);
    expect(bulk21.hasCoaching).toBe(false);

    const premium21 = evaluateTierAccess("premium", 21);
    expect(premium21.canOrderSelectedMeals).toBe(true);
    expect(premium21.hasCoaching).toBe(true);
    expect(premium21.coachingCadence).toContain("Month 1");
  });
});
