import { describe, expect, it } from "vitest";
import {
  CARBS,
  KETO_FALLBACK_CARB,
  MEAL_FORMATS,
  PROTEINS,
  SAUCES,
  VEGGIES,
  WEEKLY_DESSERTS,
  WEEKLY_SNACKS,
} from "../../data/ingredients";
import { calculateMacroTargets, generateWeeklyPlan } from "../mealGenerator";
import {
  buildDessertRecipe,
  buildMealComponentsFromSlots,
  buildMealRecipe,
  buildSnackRecipe,
} from "../recipeGenerator";
import type { IngredientItem, MealFormat, UserProfile } from "../types";

const PROFILE: UserProfile = {
  weightLbs: 185,
  goal: "muscle_gain",
  pace: "steady",
  dietStyle: "standard",
  allergies: [],
  dislikes: [],
  weeklyBudgetUsd: 95,
  cookingSkill: "under_30",
  householdSize: 2,
  spiceTolerance: "medium",
  mealsPerWeek: 10,
  budgetMode: false,
  pantryStaplesOwned: true,
  beginnerMode: true,
  includeWeeklyDessert: true,
  includeOnTheGoSnacks: true,
  preferredProvider: "instacart",
  activeTier: "pro",
};

const MACROS = calculateMacroTargets(PROFILE);

function combo(
  protein: IngredientItem,
  veggie: IngredientItem,
  carb: IngredientItem,
  sauce: IngredientItem,
  format: { id: MealFormat; label: string }
) {
  return buildMealComponentsFromSlots(protein, veggie, carb, sauce, format, MACROS);
}

describe("Recipe generator: meals", () => {
  it("builds a complete recipe for every protein, veggie, carb, sauce, and format", () => {
    const carbs = [...CARBS, KETO_FALLBACK_CARB];
    let checked = 0;
    for (const p of PROTEINS) {
      for (const v of VEGGIES) {
        for (const c of carbs) {
          for (const s of SAUCES) {
            for (const f of MEAL_FORMATS) {
              const recipe = buildMealRecipe(combo(p, v, c, s, f), PROFILE);
              expect(recipe.ingredients.length).toBeGreaterThanOrEqual(4);
              const names = recipe.ingredients.map((i) => i.name);
              expect(names).toContain(p.name);
              expect(names).toContain(v.name);
              expect(names).toContain(c.name);
              expect(names).toContain(s.name);
              expect(recipe.prepMinutes).toBeGreaterThan(0);
              expect(recipe.cookMinutes).toBeGreaterThan(0);
              expect(recipe.totalMinutes).toBeGreaterThanOrEqual(
                recipe.prepMinutes + recipe.cookMinutes
              );
              expect(recipe.steps.length).toBeGreaterThanOrEqual(4);
              const allSteps = recipe.steps.join(" ");
              expect(allSteps).toContain(p.name);
              expect(allSteps).toContain(v.name);
              expect(allSteps).toContain(c.name);
              expect(allSteps).toContain(s.name);
              expect(recipe.equipment.length).toBeGreaterThan(0);
              expect(recipe.beginnerTip.length).toBeGreaterThan(0);
              expect(recipe.storageTip.length).toBeGreaterThan(0);
              expect(recipe.servings).toBe(2);
              checked++;
            }
          }
        }
      }
    }
    expect(checked).toBe(
      PROTEINS.length * VEGGIES.length * carbs.length * SAUCES.length * MEAL_FORMATS.length
    );
  });

  it("uses protein-specific cooking guidance", () => {
    const find = (id: string) => PROTEINS.find((p) => p.id === id)!;
    const bowl = MEAL_FORMATS[0];
    const text = (id: string) =>
      buildMealRecipe(combo(find(id), VEGGIES[0], CARBS[0], SAUCES[0], bowl), PROFILE).steps.join(" ");
    expect(text("chicken_breast")).toContain("165°F");
    expect(text("salmon_tilapia")).toContain("skin-side down");
    expect(text("ground_turkey_beef")).toContain("drain");
    expect(text("eggs_tofu")).toContain("press");
  });

  it("changes ingredients and instructions when a slot is swapped", () => {
    const bowl = MEAL_FORMATS[0];
    const a = buildMealRecipe(combo(PROTEINS[0], VEGGIES[0], CARBS[0], SAUCES[0], bowl), PROFILE);
    const b = buildMealRecipe(combo(PROTEINS[3], VEGGIES[3], CARBS[2], SAUCES[2], bowl), PROFILE);
    expect(a.id).not.toBe(b.id);
    expect(a.ingredients.map((i) => i.name)).not.toEqual(b.ingredients.map((i) => i.name));
    expect(a.steps.join(" ")).not.toBe(b.steps.join(" "));
    expect(b.ingredients.map((i) => i.name)).toContain(PROTEINS[3].name);
    expect(b.steps.join(" ")).toContain(SAUCES[2].name);

    const wrap = buildMealRecipe(
      combo(PROTEINS[0], VEGGIES[0], CARBS[0], SAUCES[0], MEAL_FORMATS[1]),
      PROFILE
    );
    expect(wrap.steps.join(" ")).toContain("wrap");
    const sheet = buildMealRecipe(
      combo(PROTEINS[0], VEGGIES[0], CARBS[0], SAUCES[0], MEAL_FORMATS[2]),
      PROFILE
    );
    expect(sheet.steps.join(" ")).toContain("sheet pan");
  });

  it("works for meals from the generated weekly plan", () => {
    const plan = generateWeeklyPlan(PROFILE, 0);
    for (const meal of plan.meals) {
      const recipe = buildMealRecipe(meal, PROFILE);
      expect(recipe.title).toBe(meal.title);
      expect(recipe.macrosPerServing.calories).toBe(meal.totalCalories);
      expect(recipe.steps.length).toBeGreaterThanOrEqual(4);
    }
    const single = buildMealRecipe(plan.meals[0], { ...PROFILE, householdSize: 1 });
    const family = buildMealRecipe(plan.meals[0], { ...PROFILE, householdSize: 4 });
    expect(single.ingredients[0].amount).not.toBe(family.ingredients[0].amount);
  });
});

describe("Recipe generator: desserts & snacks", () => {
  it("returns valid steps for every weekly healthy dessert", () => {
    for (const d of WEEKLY_DESSERTS) {
      const recipe = buildDessertRecipe(d, 1, { beginnerMode: true });
      expect(recipe.kind).toBe("dessert");
      expect(recipe.title).toBe(d.name);
      expect(recipe.steps.length).toBeGreaterThanOrEqual(4);
      expect(recipe.ingredients.length).toBeGreaterThan(0);
      expect(recipe.macrosPerServing.calories).toBe(d.calories);
    }
  });

  it("returns valid steps for every on-the-go snack, including make-and-take", () => {
    const makeAndTake = WEEKLY_SNACKS.filter((s) => s.kind === "make_and_take");
    expect(makeAndTake.length).toBeGreaterThanOrEqual(3);
    for (const s of WEEKLY_SNACKS) {
      const recipe = buildSnackRecipe(s, 2);
      expect(recipe.kind).toBe("snack");
      expect(recipe.steps.length).toBeGreaterThanOrEqual(4);
      expect(recipe.ingredients.length).toBeGreaterThan(0);
    }
  });
});
