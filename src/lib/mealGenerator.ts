import {
  CARBS,
  KETO_FALLBACK_CARB,
  MEAL_FORMATS,
  PROTEINS,
  SAUCES,
  VEGGIES,
  WEEKLY_DESSERTS,
  WEEKLY_SNACKS,
} from "../data/ingredients";
import type {
  GeneratedMeal,
  IngredientItem,
  MacroTargets,
  PortionedIngredient,
  SpiceTolerance,
  UserProfile,
  WeeklyPlanResult,
} from "./types";

const SPICE_RANK: Record<SpiceTolerance, number> = {
  none: 0,
  mild: 1,
  medium: 2,
  hot: 3,
};

export function calculateMacroTargets(profile: UserProfile): MacroTargets {
  const weight = Math.max(100, Math.min(500, profile.weightLbs || 175));
  const maintenance = weight * 14.5;

  const paceOffset =
    profile.pace === "gentle" ? 220 : profile.pace === "steady" ? 400 : 580;

  let dailyCalories = maintenance;
  switch (profile.goal) {
    case "weight_loss":
      dailyCalories = Math.max(1350, maintenance - paceOffset);
      break;
    case "muscle_gain":
      dailyCalories = maintenance + Math.round(paceOffset * 0.75);
      break;
    case "powerlifting":
      dailyCalories = maintenance + paceOffset;
      break;
    case "frail_injured":
      dailyCalories = maintenance + 100;
      break;
    case "calisthenics":
      dailyCalories = maintenance;
      break;
    case "stay_active":
    default:
      dailyCalories = maintenance;
      break;
  }

  dailyCalories = Math.round(dailyCalories / 10) * 10;

  // Protein grams per lb based on goal & diet style
  let proteinPerLb = 0.85;
  if (
    profile.goal === "muscle_gain" ||
    profile.goal === "powerlifting" ||
    profile.dietStyle === "high_protein"
  ) {
    proteinPerLb = 1.0;
  } else if (profile.goal === "weight_loss") {
    proteinPerLb = 0.95;
  } else if (profile.goal === "frail_injured") {
    proteinPerLb = 0.9;
  }

  const dailyProteinG = Math.round(weight * proteinPerLb);
  const proteinCals = dailyProteinG * 4;

  let dailyCarbsG: number;
  let dailyFatG: number;

  if (profile.dietStyle === "keto") {
    dailyCarbsG = 35;
    const remainingForFat = Math.max(360, dailyCalories - proteinCals - dailyCarbsG * 4);
    dailyFatG = Math.round(remainingForFat / 9);
  } else {
    const fatRatio = profile.goal === "weight_loss" ? 0.25 : 0.28;
    dailyFatG = Math.round((dailyCalories * fatRatio) / 9);
    const remainingForCarbs = Math.max(200, dailyCalories - proteinCals - dailyFatG * 9);
    dailyCarbsG = Math.round(remainingForCarbs / 4);
  }

  // Divide daily macros across 3 primary meals per day (each planned meal = 1/3 daily target)
  const divisor = 3;
  return {
    dailyCalories,
    dailyProteinG,
    dailyCarbsG,
    dailyFatG,
    perMealCalories: Math.round(dailyCalories / divisor),
    perMealProteinG: Math.round(dailyProteinG / divisor),
    perMealCarbsG: Math.round(dailyCarbsG / divisor),
    perMealFatG: Math.round(dailyFatG / divisor),
  };
}

function matchesProfile(item: IngredientItem, profile: UserProfile): boolean {
  if (!item.diets.includes(profile.dietStyle)) {
    return false;
  }
  for (const allergy of profile.allergies) {
    if (item.allergens.includes(allergy)) {
      return false;
    }
  }
  const normalizedDislikes = profile.dislikes
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
  const lowerName = item.name.toLowerCase();
  const lowerId = item.id.toLowerCase();
  for (const dislike of normalizedDislikes) {
    if (lowerName.includes(dislike) || lowerId.includes(dislike)) {
      return false;
    }
  }
  if (SPICE_RANK[item.spiceLevel] > SPICE_RANK[profile.spiceTolerance]) {
    return false;
  }
  if (profile.cookingSkill === "no_cook" && !item.noCookFriendly) {
    return false;
  }
  return true;
}

export function filterLibrary(profile: UserProfile) {
  const proteins = PROTEINS.filter((i) => matchesProfile(i, profile));
  const veggies = VEGGIES.filter((i) => matchesProfile(i, profile));
  const carbs = CARBS.filter((i) => matchesProfile(i, profile));
  const sauces = SAUCES.filter((i) => matchesProfile(i, profile));

  return { proteins, veggies, carbs, sauces };
}

function portionIngredient(item: IngredientItem, grams: number): PortionedIngredient {
  const safeGrams = Math.max(15, Math.round(grams / 5) * 5);
  const factor = safeGrams / 100;
  return {
    item,
    grams: safeGrams,
    calories: Math.round(item.kcalPer100g * factor),
    proteinG: Math.round(item.proteinPer100g * factor),
    carbsG: Math.round(item.carbsPer100g * factor),
    fatG: Math.round(item.fatPer100g * factor),
  };
}

function scaleMealToMacros(
  proteinItem: IngredientItem,
  veggieItem: IngredientItem,
  carbItem: IngredientItem,
  sauceItem: IngredientItem,
  macros: MacroTargets
) {
  // 1. Veggie fixed baseline around 130g for micronutrients & volume
  const veggie = portionIngredient(veggieItem, 130);

  // 2. Sauce portion (30g for oil-based sauces, 45g for lighter glazes/salsas)
  const sauceGrams = sauceItem.fatPer100g >= 25 ? 25 : 45;
  const sauce = portionIngredient(sauceItem, sauceGrams);

  // 3. Scale protein to cover ~85% of per-meal protein target (leaving room for carb/veg protein)
  const targetProteinFromMain = Math.max(18, macros.perMealProteinG - veggie.proteinG - sauce.proteinG - 4);
  const rawProteinGrams =
    proteinItem.proteinPer100g > 0
      ? (targetProteinFromMain / proteinItem.proteinPer100g) * 100
      : 160;
  const clampedProteinGrams = Math.max(110, Math.min(340, rawProteinGrams));
  const protein = portionIngredient(proteinItem, clampedProteinGrams);

  // 4. Scale carb to cover remaining per-meal carb target
  const remainingCarbs = Math.max(
    8,
    macros.perMealCarbsG - veggie.carbsG - sauce.carbsG - protein.carbsG
  );
  const rawCarbGrams =
    carbItem.carbsPer100g > 0 ? (remainingCarbs / carbItem.carbsPer100g) * 100 : 120;
  const clampedCarbGrams = Math.max(60, Math.min(380, rawCarbGrams));
  const carb = portionIngredient(carbItem, clampedCarbGrams);

  const totalCalories = protein.calories + veggie.calories + carb.calories + sauce.calories;
  const totalProteinG = protein.proteinG + veggie.proteinG + carb.proteinG + sauce.proteinG;
  const totalCarbsG = protein.carbsG + veggie.carbsG + carb.carbsG + sauce.carbsG;
  const totalFatG = protein.fatG + veggie.fatG + carb.fatG + sauce.fatG;

  const estimatedCostPerServingUsd = Number(
    (
      (protein.grams / 100) * proteinItem.costPer100gUsd +
      (veggie.grams / 100) * veggieItem.costPer100gUsd +
      (carb.grams / 100) * carbItem.costPer100gUsd +
      (sauce.grams / 100) * sauceItem.costPer100gUsd
    ).toFixed(2)
  );

  return {
    protein,
    veggie,
    carb,
    sauce,
    totalCalories,
    totalProteinG,
    totalCarbsG,
    totalFatG,
    estimatedCostPerServingUsd,
  };
}

const SLOT_LABELS = ["Lunch", "Dinner", "Meal 3"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function generateWeeklyPlan(
  profile: UserProfile,
  rotationOffset = 0
): WeeklyPlanResult {
  const macros = calculateMacroTargets(profile);
  const rawBaseVariations = PROTEINS.length * VEGGIES.length * CARBS.length * SAUCES.length;
  const rawFormatVariations = rawBaseVariations * MEAL_FORMATS.length;

  const filtered = filterLibrary(profile);
  const warnings: string[] = [];

  let proteins = filtered.proteins;
  let veggies = filtered.veggies;
  let carbs = filtered.carbs;
  let sauces = filtered.sauces;

  if (proteins.length === 0) {
    warnings.push(
      "Your strict allergy + diet filters removed all starter proteins. Relaxing no-cook filter to keep your plan valid."
    );
    proteins = PROTEINS.filter(
      (p) =>
        p.diets.includes(profile.dietStyle) &&
        !profile.allergies.some((a) => p.allergens.includes(a))
    );
    if (proteins.length === 0) {
      proteins = [PROTEINS[0]];
      warnings.push("Fallback protein applied — customize dislikes or allergies to expand options.");
    }
  }

  if (veggies.length === 0) {
    veggies = [VEGGIES[0], VEGGIES[4]];
    warnings.push("No veggies matched all dislikes; restored Broccoli & Spinach as safe defaults.");
  }

  if (carbs.length === 0) {
    carbs = [KETO_FALLBACK_CARB];
    warnings.push(
      profile.dietStyle === "keto"
        ? "Keto + allergy filter active: automatically switched carb base to Riced Cauliflower."
        : "No starter carbs matched all filters; substituted Riced Cauliflower."
    );
  }

  if (sauces.length === 0) {
    sauces = [SAUCES[3]]; // Garlic Herb + Olive Oil
    warnings.push("No sauces matched spice/allergy filters; defaulted to Garlic Herb + Olive Oil.");
  }

  const filteredBaseVariations =
    proteins.length * veggies.length * carbs.length * sauces.length;
  const filteredFormatVariations = filteredBaseVariations * MEAL_FORMATS.length;

  // Smart Weekly Basket in Budget Mode: 1 bulk protein, 2 veggies, 2 carbs, 3 sauces
  // (Expands to 2 proteins if >12 meals so heavy weeks stay fresh without blowing up cart size)
  const rotate = <T,>(arr: T[], offset: number): T[] => {
    if (arr.length === 0) return arr;
    const shift = ((offset % arr.length) + arr.length) % arr.length;
    return [...arr.slice(shift), ...arr.slice(0, shift)];
  };

  const orderedProteins = rotate(proteins, rotationOffset);
  const orderedVeggies = rotate(veggies, rotationOffset);
  const orderedCarbs = rotate(carbs, rotationOffset);
  const orderedSauces = rotate(sauces, rotationOffset);

  const basketProteins = profile.budgetMode
    ? orderedProteins.slice(0, profile.mealsPerWeek > 12 ? 2 : 1)
    : orderedProteins;
  const basketVeggies = profile.budgetMode
    ? orderedVeggies.slice(0, 2)
    : orderedVeggies;
  const basketCarbs = profile.budgetMode
    ? orderedCarbs.slice(0, 2)
    : orderedCarbs;
  const basketSauces = profile.budgetMode
    ? orderedSauces.slice(0, 3)
    : orderedSauces;

  const mealsCount = Math.max(1, Math.min(21, Math.round(profile.mealsPerWeek)));
  const meals: GeneratedMeal[] = [];
  const usedProteins = new Set<string>();
  const usedVeggies = new Set<string>();
  const usedCarbs = new Set<string>();
  const usedSauces = new Set<string>();

  const availableFormats =
    profile.cookingSkill === "no_cook"
      ? MEAL_FORMATS.filter((f) => f.id !== "sheet_pan")
      : MEAL_FORMATS;

  for (let i = 0; i < mealsCount; i++) {
    const p = basketProteins[i % basketProteins.length];
    const v = basketVeggies[Math.floor(i / 1) % basketVeggies.length];
    const c = basketCarbs[Math.floor(i / 2) % basketCarbs.length];
    const s = basketSauces[(i + Math.floor(i / 3)) % basketSauces.length];
    const fmt = availableFormats[i % availableFormats.length];

    usedProteins.add(p.name);
    usedVeggies.add(v.name);
    usedCarbs.add(c.name);
    usedSauces.add(s.name);

    const scaled = scaleMealToMacros(p, v, c, s, macros);
    const dayIndex = i % 7;
    const slotIndex = Math.floor(i / 7) % SLOT_LABELS.length;

    const shortProtein = p.name.split(" / ")[0].replace(" (Boneless Skinless)", "");
    const shortSauce = s.name.split(" / ")[0].replace(" + Olive Oil", "").replace(" + Salsa", "");

    const prepMinutes =
      profile.cookingSkill === "no_cook"
        ? 5
        : profile.cookingSkill === "under_15"
          ? Math.min(14, fmt.prepMinutes)
          : profile.cookingSkill === "batch_prep"
            ? 8
            : fmt.prepMinutes;

    meals.push({
      id: `meal-${i + 1}-${p.id}-${s.id}`,
      dayIndex,
      mealSlotLabel: `${DAYS[dayIndex]} · ${SLOT_LABELS[slotIndex]}`,
      title: `${shortSauce} ${shortProtein} ${fmt.label}`,
      format: fmt.id,
      formatLabel: fmt.label,
      ...scaled,
      prepMinutes,
    });
  }

  const uniqueIngredientCount =
    usedProteins.size + usedVeggies.size + usedCarbs.size + usedSauces.size;

  let weeklyDessert = null;
  if (profile.includeWeeklyDessert) {
    const eligibleDesserts = WEEKLY_DESSERTS.filter(
      (d) =>
        d.diets.includes(profile.dietStyle) &&
        !profile.allergies.some((a) => d.allergens.includes(a))
    );
    const dessertPool =
      eligibleDesserts.length > 0 ? eligibleDesserts : [WEEKLY_DESSERTS[2]];
    weeklyDessert =
      dessertPool[((rotationOffset % dessertPool.length) + dessertPool.length) % dessertPool.length];
  }

  const weeklySnacks = [];
  if (profile.includeOnTheGoSnacks) {
    const filterSnacks = (kind: "grab_and_go" | "make_and_take") =>
      WEEKLY_SNACKS.filter(
        (s) =>
          s.kind === kind &&
          s.diets.includes(profile.dietStyle) &&
          !profile.allergies.some((a) => s.allergens.includes(a))
      );

    const grabPool = filterSnacks("grab_and_go");
    const makePool = filterSnacks("make_and_take");
    const fallbackGrab =
      WEEKLY_SNACKS.find((s) => s.kind === "grab_and_go" && s.allergens.length === 0) ??
      WEEKLY_SNACKS[0];
    const fallbackMake =
      WEEKLY_SNACKS.find((s) => s.kind === "make_and_take" && s.allergens.length === 0) ??
      WEEKLY_SNACKS[7];

    const grabChoice =
      grabPool.length > 0
        ? grabPool[((rotationOffset % grabPool.length) + grabPool.length) % grabPool.length]
        : fallbackGrab;
    const makeChoice =
      makePool.length > 0
        ? makePool[((rotationOffset % makePool.length) + makePool.length) % makePool.length]
        : fallbackMake;
    weeklySnacks.push(grabChoice, makeChoice);
  }

  return {
    macros,
    rawBaseVariations,
    rawFormatVariations,
    filteredBaseVariations,
    filteredFormatVariations,
    basketSummary: {
      mode: profile.budgetMode ? "budget" : "variety",
      proteinsUsed: Array.from(usedProteins),
      veggiesUsed: Array.from(usedVeggies),
      carbsUsed: Array.from(usedCarbs),
      saucesUsed: Array.from(usedSauces),
      uniqueIngredientCount,
    },
    meals,
    weeklyDessert,
    weeklySnacks,
    warnings,
  };
}
