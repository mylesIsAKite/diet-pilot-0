import type {
  GeneratedMeal,
  IngredientItem,
  MacroTargets,
  MealFormat,
  PortionedIngredient,
  UserProfile,
  WeeklyDessert,
  WeeklySnack,
} from "./types";

// ==========================================================================
// TYPES
// ==========================================================================

export type RecipeKind = "meal" | "dessert" | "snack";

export interface RecipeIngredientLine {
  name: string;
  amount: string;
  group: string;
}

export interface RecipeMacros {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface RecipeGuide {
  id: string;
  kind: RecipeKind;
  eyebrow: string;
  title: string;
  subtitle: string;
  servings: number;
  servingsLabel: string;
  prepMinutes: number;
  cookMinutes: number;
  totalMinutes: number;
  equipment: string[];
  ingredients: RecipeIngredientLine[];
  steps: string[];
  macrosPerServing: RecipeMacros;
  beginnerTip: string;
  storageTip: string;
  showBeginnerTip: boolean;
}

export interface MealComponents {
  protein: PortionedIngredient;
  veggie: PortionedIngredient;
  carb: PortionedIngredient;
  sauce: PortionedIngredient;
  format: MealFormat;
  formatLabel: string;
  title?: string;
}

// ==========================================================================
// HELPERS
// ==========================================================================

function portion(item: IngredientItem, grams: number): PortionedIngredient {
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

/** Same macro-scaling math the weekly meal generator uses, for live slot-swap combos. */
export function buildMealComponentsFromSlots(
  proteinItem: IngredientItem,
  veggieItem: IngredientItem,
  carbItem: IngredientItem,
  sauceItem: IngredientItem,
  format: { id: MealFormat; label: string },
  macros: MacroTargets
): MealComponents & { totalCalories: number; totalProteinG: number; totalCarbsG: number; totalFatG: number } {
  const veggie = portion(veggieItem, 130);
  const sauce = portion(sauceItem, sauceItem.fatPer100g >= 25 ? 25 : 45);
  const targetProteinFromMain = Math.max(
    18,
    macros.perMealProteinG - veggie.proteinG - sauce.proteinG - 4
  );
  const rawProtein =
    proteinItem.proteinPer100g > 0
      ? (targetProteinFromMain / proteinItem.proteinPer100g) * 100
      : 160;
  const protein = portion(proteinItem, Math.max(110, Math.min(340, rawProtein)));
  const remainingCarbs = Math.max(
    8,
    macros.perMealCarbsG - veggie.carbsG - sauce.carbsG - protein.carbsG
  );
  const rawCarb =
    carbItem.carbsPer100g > 0 ? (remainingCarbs / carbItem.carbsPer100g) * 100 : 120;
  const carb = portion(carbItem, Math.max(60, Math.min(380, rawCarb)));

  return {
    protein,
    veggie,
    carb,
    sauce,
    format: format.id,
    formatLabel: format.label,
    title: `${sauceItem.name.split(" / ")[0]} ${proteinItem.name.split(" / ")[0]} ${format.label}`,
    totalCalories: protein.calories + veggie.calories + carb.calories + sauce.calories,
    totalProteinG: protein.proteinG + veggie.proteinG + carb.proteinG + sauce.proteinG,
    totalCarbsG: protein.carbsG + veggie.carbsG + carb.carbsG + sauce.carbsG,
    totalFatG: protein.fatG + veggie.fatG + carb.fatG + sauce.fatG,
  };
}

function householdServings(profile?: Pick<UserProfile, "householdSize"> | null): number {
  const n = profile?.householdSize ?? 1;
  return Math.max(1, Math.min(12, Math.round(n)));
}

/** Grams for the whole household batch, with a friendly kitchen measure. */
function amountLabel(grams: number, servings: number, kind: "protein" | "veggie" | "carb" | "sauce" | "other"): string {
  const total = Math.round(grams * servings);
  const oz = total / 28.3495;
  if (kind === "sauce") {
    const tbsp = total / 15;
    return `${total}g (~${tbsp < 1.25 ? "1" : Math.round(tbsp * 2) / 2} tbsp)`;
  }
  if (oz >= 16) {
    return `${total}g (~${(oz / 16).toFixed(1)} lb)`;
  }
  return `${total}g (~${oz.toFixed(1)} oz)`;
}

function tsp(servings: number, base: number): string {
  const v = Math.round(base * servings * 4) / 4;
  const whole = Math.floor(v);
  const frac = v - whole;
  const fracLabel = frac === 0.25 ? "¼" : frac === 0.5 ? "½" : frac === 0.75 ? "¾" : "";
  const label = `${whole > 0 ? whole : ""}${fracLabel}` || "¼";
  return `${label} tsp`;
}

function tbsp(servings: number, base: number): string {
  const v = Math.round(base * servings * 2) / 2;
  return `${v} tbsp`;
}

function count(servings: number, base: number): number {
  return Math.max(1, Math.round(base * servings));
}

// ==========================================================================
// PROTEIN COOKING PROFILES
// ==========================================================================

interface ProteinProfile {
  prep: string;
  cook: string;
  done: string;
  sheetPan: string;
  cookMinutes: number;
  equipment: string[];
  tip: string;
  reheat: string;
}

const PROTEINS_GUIDE: Record<string, ProteinProfile> = {
  chicken_breast: {
    prep: "Pat the chicken dry with paper towels, slice any thick pieces in half horizontally so every piece is about ¾-inch thick, and season both sides with salt and pepper.",
    cook: "Heat 1 tsp olive oil in a skillet over medium heat. Cook the chicken 5–6 minutes per side without moving it, until the outside is golden and the thickest part reaches 165°F on a meat thermometer.",
    done: "Move the chicken to a cutting board, rest it 3 minutes (this keeps it juicy), then slice into strips.",
    sheetPan: "Toss the chicken with 1 tsp olive oil, salt and pepper, and spread it on the lined sheet pan. Roast at 425°F for 18–22 minutes, until the thickest piece reads 165°F.",
    cookMinutes: 14,
    equipment: ["Large skillet", "Meat thermometer (optional)"],
    tip: "Chicken breast dries out when overcooked. Pull it off the heat the moment it hits 165°F, and slicing it thin before cooking helps it cook evenly.",
    reheat: "Reheat chicken with a splash of water, covered, for 60–90 seconds in the microwave so it stays moist.",
  },
  chicken_thighs: {
    prep: "Pat the chicken thighs dry and trim any large pieces of fat. Season both sides with salt and pepper.",
    cook: "Heat 1 tsp olive oil in a skillet over medium heat. Cook the thighs 6–7 minutes on the first side, flip, and cook 5–6 minutes more, until the center reaches 165°F (175°F is even more tender for thighs).",
    done: "Rest the thighs 3 minutes, then slice or chop into bite-size pieces.",
    sheetPan: "Toss the thighs with 1 tsp olive oil, salt and pepper, and place them on the lined sheet pan. Roast at 425°F for 22–25 minutes, until the center reaches 175°F.",
    cookMinutes: 15,
    equipment: ["Large skillet", "Meat thermometer (optional)"],
    tip: "Thighs are very forgiving — they stay juicy even a little past 165°F, which makes them great for beginners.",
    reheat: "Reheat thighs covered with a splash of water for 1–2 minutes in the microwave.",
  },
  ground_turkey_beef: {
    prep: "Open the package and have a wooden spoon or spatula ready to break the meat apart. Season with salt and pepper.",
    cook: "Heat a skillet over medium-high heat. Add the ground meat and break it into small crumbles. Cook 6–8 minutes, stirring often, until no pink remains and it reaches 160°F.",
    done: "If there is a lot of rendered fat, carefully tilt the pan and spoon or drain it off, then season to taste.",
    sheetPan: "Press the seasoned ground meat into small, flat ½-inch patties or loose crumbles on the sheet pan. Bake at 425°F for 12–15 minutes, breaking it apart halfway, until no pink remains (160°F).",
    cookMinutes: 10,
    equipment: ["Large skillet", "Wooden spoon or spatula"],
    tip: "Break the meat up while it is still cold-ish in the first 2 minutes — once it browns it clumps and is harder to crumble.",
    reheat: "Reheat ground meat covered for 60–90 seconds in the microwave, stirring halfway.",
  },
  salmon_tilapia: {
    prep: "Pat the fish fillets dry with paper towels (dry fish sears better and won't stick). Season both sides with salt and pepper.",
    cook: "Heat 1 tsp olive oil in a non-stick skillet over medium-high heat. Place salmon skin-side down (tilapia either side down) and cook 4 minutes without moving it. Flip gently and cook 2–3 minutes more, until the fish flakes easily with a fork and reaches 145°F.",
    done: "Lift the fish out carefully with a wide spatula. If the skin stuck, leave it in the pan.",
    sheetPan: "Place the fillets on the lined sheet pan, drizzle with 1 tsp olive oil, and season. Bake at 400°F for 10–12 minutes, until the fish flakes easily and reaches 145°F.",
    cookMinutes: 12,
    equipment: ["Non-stick skillet", "Wide spatula"],
    tip: "Don't flip fish too early. It releases from the pan on its own once the bottom is seared.",
    reheat: "Fish is best reheated gently: microwave at 50% power for 60–90 seconds, or eat it cold over greens.",
  },
  eggs_tofu: {
    prep: "For tofu: wrap the block in paper towels or a clean kitchen towel, set a plate on top, and press for 10 minutes to remove water. Cut into ¾-inch cubes and pat dry. For egg whites: whisk them with a pinch of salt.",
    cook: "For tofu: heat 1 tsp olive oil in a non-stick skillet over medium-high heat and cook the cubes 8–10 minutes, turning every 2 minutes, until golden and crisp on most sides. For egg whites: use medium-low heat and stir gently 3–4 minutes until just set.",
    done: "Season the tofu or eggs with a pinch of salt and set aside.",
    sheetPan: "Spread the pressed tofu cubes on the lined sheet pan, toss with 1 tsp olive oil and a pinch of salt, and bake at 425°F for 20–25 minutes, flipping halfway, until golden and crisp.",
    cookMinutes: 12,
    equipment: ["Non-stick skillet", "Paper towels or kitchen towel"],
    tip: "Pressing tofu is the secret to crisp tofu — wet tofu steams instead of browning.",
    reheat: "Reheat tofu in a skillet for 2–3 minutes to bring back the crisp edges; reheat eggs gently for 45–60 seconds.",
  },
};

const DEFAULT_PROTEIN: ProteinProfile = {
  prep: "Pat the protein dry and season with salt and pepper.",
  cook: "Cook in a skillet over medium heat until fully cooked through.",
  done: "Rest for 3 minutes, then slice.",
  sheetPan: "Roast on the lined sheet pan at 425°F until fully cooked.",
  cookMinutes: 14,
  equipment: ["Large skillet"],
  tip: "Use a meat thermometer when you can — it's the easiest way to know food is safely cooked.",
  reheat: "Reheat covered with a splash of water for 1–2 minutes.",
};

// ==========================================================================
// VEGGIE PROFILES
// ==========================================================================

interface VeggieProfile {
  prep: string;
  cook: string;
  sheetPan: string;
  cookMinutes: number;
  tip?: string;
}

const VEGGIES_GUIDE: Record<string, VeggieProfile> = {
  broccoli: {
    prep: "Cut the broccoli into bite-size florets.",
    cook: "Steam the broccoli in a covered saucepan with 1 inch of water for 4–5 minutes, or sauté it in a skillet with 1 tsp olive oil for 5–6 minutes, until bright green and tender-crisp.",
    sheetPan: "Toss the florets with 1 tsp olive oil, salt and pepper.",
    cookMinutes: 6,
  },
  green_beans: {
    prep: "Trim the stem ends off the green beans.",
    cook: "Sauté the green beans in a skillet with 1 tsp olive oil over medium heat for 6–8 minutes, or steam them covered for 5–6 minutes, until tender-crisp.",
    sheetPan: "Toss the green beans with 1 tsp olive oil, salt and pepper.",
    cookMinutes: 8,
  },
  bell_peppers_onions: {
    prep: "Slice the bell peppers and onions into thin strips.",
    cook: "Sauté the peppers and onions in a skillet with 1 tsp olive oil over medium heat for 6–7 minutes, stirring often, until soft and lightly browned at the edges.",
    sheetPan: "Toss the pepper and onion strips with 1 tsp olive oil, salt and pepper.",
    cookMinutes: 7,
  },
  asparagus: {
    prep: "Snap or cut off the woody bottom 1 inch of each asparagus spear.",
    cook: "Sauté the asparagus in a skillet with 1 tsp olive oil over medium-high heat for 4–6 minutes, turning occasionally, until tender-crisp with a few browned spots.",
    sheetPan: "Toss the asparagus spears with 1 tsp olive oil, salt and pepper.",
    cookMinutes: 6,
  },
  spinach_greens: {
    prep: "Rinse the spinach or greens and shake off extra water.",
    cook: "Warm a skillet over medium heat and add the spinach with 1 tsp olive oil. Stir for 1–2 minutes until just wilted, then remove from the heat.",
    sheetPan: "Keep the spinach raw — add it fresh on top after roasting so it doesn't burn.",
    cookMinutes: 2,
  },
  zucchini: {
    prep: "Slice the zucchini into half-moons about ½-inch thick.",
    cook: "Sauté the zucchini in a skillet with 1 tsp olive oil over medium-high heat for 4–5 minutes, until tender with golden edges.",
    sheetPan: "Toss the zucchini slices with 1 tsp olive oil, salt and pepper.",
    cookMinutes: 5,
  },
  carrots: {
    prep: "If using whole carrots, slice them into thin coins.",
    cook: "Steam the carrots covered in a saucepan for 6–8 minutes, or sauté with 1 tsp olive oil and 2 tbsp water, covered, for 7–8 minutes, until fork-tender.",
    sheetPan: "Toss the carrots with 1 tsp olive oil, salt and pepper.",
    cookMinutes: 8,
  },
  stir_fry_mix: {
    prep: "No chopping needed — frozen stir-fry veg goes straight into the pan (no need to thaw).",
    cook: "Heat a skillet over medium-high heat with 1 tsp olive oil. Add the frozen stir-fry mix and cook 5–7 minutes, stirring often, until hot and any liquid has cooked off.",
    sheetPan: "Spread the frozen stir-fry mix on the sheet pan and toss with 1 tsp olive oil, salt and pepper.",
    cookMinutes: 7,
  },
};

const DEFAULT_VEGGIE: VeggieProfile = {
  prep: "Rinse and chop the vegetables into bite-size pieces.",
  cook: "Sauté the vegetables in a skillet with 1 tsp olive oil over medium heat for 5–7 minutes, until tender-crisp.",
  sheetPan: "Toss the vegetables with 1 tsp olive oil, salt and pepper.",
  cookMinutes: 7,
};

// ==========================================================================
// CARB PROFILES
// ==========================================================================

interface CarbProfile {
  prep: string;
  cook: string;
  cookMinutes: number;
  equipment: string[];
  wrapNote?: string;
}

const CARBS_GUIDE: Record<string, CarbProfile> = {
  jasmine_rice: {
    prep: "Rinse the rice in a strainer until the water runs mostly clear.",
    cook: "Combine the rice with 1½ times as much water in a saucepan. Bring to a boil, cover, and simmer on low for 15 minutes. Turn off the heat and let it steam, still covered, for 5 minutes, then fluff with a fork.",
    cookMinutes: 20,
    equipment: ["Saucepan with lid or rice cooker"],
  },
  brown_rice_quinoa: {
    prep: "Rinse the brown rice or quinoa in a strainer.",
    cook: "For brown rice: use 2 cups water per 1 cup rice, simmer covered 40–45 minutes. For quinoa: use 2 cups water per 1 cup quinoa, simmer covered 15 minutes. Let it steam 5 minutes, then fluff with a fork.",
    cookMinutes: 25,
    equipment: ["Saucepan with lid or rice cooker"],
  },
  sweet_potatoes: {
    prep: "Scrub the sweet potatoes and cut them into ¾-inch cubes (leave the skin on for extra fiber).",
    cook: "Toss the cubes with 1 tsp olive oil, salt and pepper. Roast on a sheet pan at 425°F for 22–25 minutes, flipping halfway, until fork-tender and caramelized.",
    cookMinutes: 25,
    equipment: ["Baking sheet", "Parchment paper or foil"],
  },
  yukon_potatoes: {
    prep: "Scrub the potatoes and cut them into ¾-inch cubes.",
    cook: "Toss the cubes with 1 tsp olive oil, salt and pepper. Roast on a sheet pan at 425°F for 25–30 minutes, flipping halfway, until golden and fork-tender.",
    cookMinutes: 30,
    equipment: ["Baking sheet", "Parchment paper or foil"],
  },
  protein_pasta: {
    prep: "Fill a large saucepan with water and add a pinch of salt.",
    cook: "Bring the water to a boil, add the protein pasta, and cook 8–10 minutes (check the package), stirring once or twice, until tender but firm. Drain and toss with ½ tsp olive oil so it doesn't stick.",
    cookMinutes: 12,
    equipment: ["Large saucepan", "Strainer"],
  },
  tortillas_wraps: {
    prep: "Keep the tortillas wrapped until you're ready so they stay soft.",
    cook: "Warm each tortilla in a dry skillet over medium heat for 20–30 seconds per side, until soft and flexible.",
    cookMinutes: 2,
    equipment: ["Skillet or microwave-safe plate"],
    wrapNote: "Warm tortillas bend without cracking — cold ones split when you roll them.",
  },
  cauliflower_rice: {
    prep: "If frozen, no thawing is needed.",
    cook: "Heat a skillet over medium heat with 1 tsp olive oil. Add the riced cauliflower and cook 5–6 minutes, stirring often, until hot and tender. Season with salt and pepper.",
    cookMinutes: 6,
    equipment: ["Skillet"],
  },
};

const DEFAULT_CARB: CarbProfile = {
  prep: "Prepare the carb base according to its package.",
  cook: "Cook the carb base until tender and season with a pinch of salt.",
  cookMinutes: 15,
  equipment: ["Saucepan"],
};

// ==========================================================================
// SAUCE PROFILES
// ==========================================================================

interface SauceProfile {
  apply: string;
  duringCook?: string;
}

const SAUCES_GUIDE: Record<string, SauceProfile> = {
  teriyaki: {
    apply: "In the last 2 minutes of cooking the protein, pour the teriyaki glaze into the pan and toss until everything is shiny and coated. Let it bubble 30–60 seconds to thicken.",
  },
  taco_salsa: {
    apply: "Sprinkle the taco/fajita seasoning over the protein during the last 2 minutes of cooking with 1 tbsp water, toss, then spoon the salsa on top just before serving.",
  },
  buffalo: {
    apply: "Take the pan off the heat, pour the buffalo sauce over the cooked protein, and toss until evenly coated.",
  },
  garlic_herb_olive_oil: {
    apply: "Drizzle the garlic herb olive oil over the protein and veggies right before serving, then add a pinch of the herbs on top.",
  },
  lemon_pepper: {
    apply: "Season the protein with lemon pepper while it cooks, then finish with a squeeze of lemon and a drizzle of olive oil before serving.",
  },
  low_sugar_bbq: {
    apply: "Brush or spoon the BBQ sauce over the protein during the last 2–3 minutes of cooking so it caramelizes without burning, then add a little more on top to serve.",
  },
  honey_mustard: {
    apply: "Drizzle the honey mustard over the sliced protein and veggies right before serving (adding it at the end keeps it creamy).",
  },
  marinara_italian: {
    apply: "Warm the marinara in a small saucepan or in the microwave for 45 seconds, then spoon it over the protein and carb. Finish with Italian herbs.",
  },
};

const DEFAULT_SAUCE: SauceProfile = {
  apply: "Add the sauce to the protein and veggies right before serving.",
};

// ==========================================================================
// MEAL RECIPE
// ==========================================================================

function unique(list: string[]): string[] {
  return Array.from(new Set(list.filter(Boolean)));
}

export function buildMealRecipe(
  meal: GeneratedMeal | MealComponents,
  profile?: Pick<UserProfile, "householdSize" | "beginnerMode" | "cookingSkill"> | null
): RecipeGuide {
  const servings = householdServings(profile);
  const p = PROTEINS_GUIDE[meal.protein.item.id] ?? DEFAULT_PROTEIN;
  const v = VEGGIES_GUIDE[meal.veggie.item.id] ?? DEFAULT_VEGGIE;
  const c = CARBS_GUIDE[meal.carb.item.id] ?? DEFAULT_CARB;
  const s = SAUCES_GUIDE[meal.sauce.item.id] ?? DEFAULT_SAUCE;
  const format = meal.format;
  const isSheetPan = format === "sheet_pan";
  const isWrap = format === "wrap";
  const carbIsWrap = meal.carb.item.id === "tortillas_wraps";

  const proteinName = meal.protein.item.name;
  const veggieName = meal.veggie.item.name;
  const carbName = meal.carb.item.name;
  const sauceName = meal.sauce.item.name;

  const steps: string[] = [];

  // 1. Setup
  steps.push(
    isSheetPan
      ? `Preheat your oven to 425°F (400°F for fish) and line a baking sheet with parchment paper or foil. Wash your hands and gather everything: ${proteinName}, ${veggieName}, ${carbName}, and ${sauceName}.`
      : `Wash your hands and gather everything: ${proteinName}, ${veggieName}, ${carbName}, and ${sauceName}. Set out your cutting board, knife, and skillet.`
  );

  // 2. Carb start (rice & potatoes take longest, so start them first)
  steps.push(`Prep the ${carbName}: ${c.prep} ${c.cook}`);

  // 3. Protein prep + cook
  steps.push(`Prep the ${proteinName}: ${p.prep}`);
  steps.push(`Cook the ${proteinName}: ${isSheetPan ? p.sheetPan : p.cook} ${p.done}`);

  // 4. Veggie
  steps.push(
    isSheetPan
      ? `Roast the ${veggieName}: ${v.prep} ${v.sheetPan} Add it to the sheet pan with the protein (or on a second pan if it's crowded). Roast 15–20 minutes, stirring halfway, until tender-crisp.${
          meal.veggie.item.id === "spinach_greens" ? " " + v.cook : ""
        }`
      : `Cook the ${veggieName}: ${v.prep} ${v.cook}`
  );

  // 5. Sauce
  steps.push(`Add the ${sauceName}: ${s.apply}`);

  // 6. Assembly by format
  if (isWrap) {
    steps.push(
      carbIsWrap
        ? "Assemble the wraps: lay each warm tortilla flat, add the carb-free fillings in a line down the center — carb base first if using rice, then veggies, sliced protein, and sauce. Fold in the sides and roll tightly. Cut in half to serve."
        : `Assemble the wrap / tacos: spoon a little ${carbName} onto each warm tortilla, top with ${veggieName}, sliced ${proteinName}, and ${sauceName}. Fold or roll and serve.`
    );
  } else if (isSheetPan) {
    steps.push(
      `Assemble the sheet-pan meal: divide the roasted ${carbName} and ${veggieName} between plates or meal-prep containers, top with the ${proteinName}, and finish with the ${sauceName}.`
    );
  } else {
    steps.push(
      carbIsWrap
        ? `Assemble the bowl: tear the warm tortillas into strips or serve them on the side, then layer ${veggieName}, sliced ${proteinName}, and ${sauceName} in a bowl.`
        : `Assemble the bowl: add the ${carbName} to the bottom of each bowl, pile the ${veggieName} on one side, add the sliced ${proteinName}, and finish with the ${sauceName}.`
    );
  }

  // 7. Portion check / serve
  steps.push(
    servings > 1
      ? `Portion into ${servings} equal servings (one per person). Taste and adjust salt, pepper, or sauce before serving.`
      : "Taste and adjust salt, pepper, or sauce before serving. Enjoy!"
  );

  const carbCook = c.cookMinutes;
  const proteinCook = p.cookMinutes;
  const prepMinutes = isSheetPan ? 10 : 8 + (meal.veggie.item.id === "stir_fry_mix" ? -2 : 0);
  const cookMinutes = isSheetPan
    ? Math.max(25, carbCook, proteinCook + 6)
    : Math.max(proteinCook + Math.ceil(v.cookMinutes / 2), Math.min(carbCook, 25));
  const totalMinutes = prepMinutes + cookMinutes + (carbCook > 25 && !isSheetPan ? 10 : 0);

  const equipment = unique([
    ...(isSheetPan ? ["Baking sheet", "Parchment paper or foil", "Oven"] : []),
    ...p.equipment,
    ...c.equipment,
    "Cutting board & knife",
    "Meal-prep containers (optional)",
  ]);

  const ingredients: RecipeIngredientLine[] = [
    {
      name: proteinName,
      amount: amountLabel(meal.protein.grams, servings, "protein"),
      group: "PROTEIN",
    },
    {
      name: veggieName,
      amount: amountLabel(meal.veggie.grams, servings, "veggie"),
      group: "VEGGIE",
    },
    {
      name: carbName,
      amount: carbIsWrap
        ? `${count(servings, Math.max(1, Math.round(meal.carb.grams / 45)))} tortilla(s) · ${Math.round(meal.carb.grams * servings)}g`
        : amountLabel(meal.carb.grams, servings, "carb"),
      group: "CARB",
    },
    {
      name: sauceName,
      amount: amountLabel(meal.sauce.grams, servings, "sauce"),
      group: "SAUCE",
    },
    { name: "Olive oil (for cooking)", amount: tbsp(servings, 1), group: "PANTRY" },
    { name: "Salt & black pepper", amount: "To taste", group: "PANTRY" },
  ];

  const macros: RecipeMacros = {
    calories:
      "totalCalories" in meal
        ? meal.totalCalories
        : meal.protein.calories + meal.veggie.calories + meal.carb.calories + meal.sauce.calories,
    proteinG:
      "totalProteinG" in meal
        ? meal.totalProteinG
        : meal.protein.proteinG + meal.veggie.proteinG + meal.carb.proteinG + meal.sauce.proteinG,
    carbsG:
      "totalCarbsG" in meal
        ? meal.totalCarbsG
        : meal.protein.carbsG + meal.veggie.carbsG + meal.carb.carbsG + meal.sauce.carbsG,
    fatG:
      "totalFatG" in meal
        ? meal.totalFatG
        : meal.protein.fatG + meal.veggie.fatG + meal.carb.fatG + meal.sauce.fatG,
  };

  const title =
    meal.title ??
    `${sauceName.split(" / ")[0]} ${proteinName.split(" / ")[0]} ${meal.formatLabel}`;

  return {
    id: `meal_${meal.protein.item.id}_${meal.veggie.item.id}_${meal.carb.item.id}_${meal.sauce.item.id}_${format}`,
    kind: "meal",
    eyebrow: `COOKING GUIDE // ${meal.formatLabel.toUpperCase()}`,
    title,
    subtitle: `${proteinName} · ${veggieName} · ${carbName} · ${sauceName}`,
    servings,
    servingsLabel: servings === 1 ? "1 serving" : `${servings} servings (household)`,
    prepMinutes,
    cookMinutes,
    totalMinutes,
    equipment,
    ingredients,
    steps,
    macrosPerServing: macros,
    beginnerTip: [p.tip, v.tip, c.wrapNote].filter(Boolean).join(" "),
    storageTip: `Cool within 2 hours, then refrigerate in airtight containers for up to ${
      meal.protein.item.id === "salmon_tilapia" ? 3 : 4
    } days. ${p.reheat} For meal prep, keep the sauce in a small separate container so wraps and veggies stay fresh.`,
    showBeginnerTip: profile?.beginnerMode ?? true,
  };
}

// ==========================================================================
// DESSERT RECIPES
// ==========================================================================

interface SimpleRecipe {
  ingredients: (servings: number) => RecipeIngredientLine[];
  steps: (servings: number) => string[];
  equipment: string[];
  prepMinutes: number;
  cookMinutes: number;
  beginnerTip: string;
  storageTip: string;
}

const DESSERT_RECIPES: Record<string, SimpleRecipe> = {
  greek_yogurt_cheesecake: {
    ingredients: (n) => [
      { name: "Nonfat plain Greek yogurt", amount: `${Math.round(170 * n)}g`, group: "BASE" },
      { name: "Vanilla protein powder", amount: `${count(n, 1)} scoop`, group: "BASE" },
      { name: "Graham crackers (crushed)", amount: `${count(n, 1)} sheet`, group: "CRUST" },
      { name: "Mixed berries", amount: `${Math.round(40 * n)}g`, group: "TOPPING" },
      { name: "Vanilla extract & sweetener", amount: "To taste", group: "PANTRY" },
    ],
    steps: (n) => [
      `Crush the graham crackers in a zip bag with a cup or rolling pin, and press the crumbs into the bottom of ${count(n, 1)} cup(s) or small jar(s).`,
      "In a bowl, stir the Greek yogurt, vanilla protein powder, a few drops of vanilla, and sweetener until completely smooth and thick.",
      "Spoon the yogurt mixture over the crust and smooth the top.",
      "Top with the berries, cover, and chill in the fridge for at least 30 minutes (or overnight) so it sets like cheesecake.",
      "Serve cold and enjoy.",
    ],
    equipment: ["Mixing bowl", "Spoon", "Small cups or jars", "Zip bag"],
    prepMinutes: 8,
    cookMinutes: 0,
    beginnerTip: "Stir the protein powder in slowly — adding it all at once makes clumps.",
    storageTip: "Keeps in the fridge, covered, for up to 3 days. Make several cups at once for the week.",
  },
  dark_choc_pb_bites: {
    ingredients: (n) => [
      { name: "Rolled oats", amount: `${Math.round(40 * n)}g`, group: "BASE" },
      { name: "Powdered peanut butter", amount: `${Math.round(20 * n)}g`, group: "BASE" },
      { name: "Vanilla or chocolate protein powder", amount: `${count(n, 1)} scoop`, group: "BASE" },
      { name: "70% dark chocolate chips", amount: `${Math.round(12 * n)}g`, group: "MIX-IN" },
      { name: "Honey or maple syrup", amount: tbsp(n, 1), group: "BINDER" },
      { name: "Water or milk", amount: tbsp(n, 2), group: "BINDER" },
    ],
    steps: (n) => [
      "Stir the oats, powdered peanut butter, and protein powder together in a bowl.",
      "Add the honey and water (or milk) 1 tablespoon at a time, mixing until a thick dough forms that holds together when squeezed.",
      "Fold in the dark chocolate chips.",
      `Roll the dough into ${count(n, 3)} bite-size balls and place them on a plate lined with parchment.`,
      "Chill in the fridge for 20–30 minutes until firm.",
    ],
    equipment: ["Mixing bowl", "Spoon", "Plate + parchment"],
    prepMinutes: 10,
    cookMinutes: 0,
    beginnerTip: "If the dough is crumbly, add a splash more water; if it's sticky, add a spoonful of oats.",
    storageTip: "Store in an airtight container in the fridge for up to 1 week, or freeze for up to 1 month.",
  },
  berry_protein_crumble: {
    ingredients: (n) => [
      { name: "Mixed berries (fresh or frozen)", amount: `${Math.round(120 * n)}g`, group: "FILLING" },
      { name: "Rolled oats", amount: `${Math.round(25 * n)}g`, group: "CRUMBLE" },
      { name: "Vanilla protein powder", amount: `${count(n, 1) === 1 ? "½" : count(n, 1) / 2} scoop`, group: "CRUMBLE" },
      { name: "Cinnamon", amount: tsp(n, 0.5), group: "CRUMBLE" },
      { name: "Honey or maple syrup", amount: tsp(n, 2), group: "CRUMBLE" },
    ],
    steps: (n) => [
      "Preheat the oven to 375°F.",
      `Divide the berries between ${count(n, 1)} oven-safe ramekin(s) and sprinkle with a pinch of cinnamon.`,
      "In a bowl, mix the oats, protein powder, cinnamon, and honey until crumbly.",
      "Sprinkle the crumble evenly over the berries.",
      "Bake 18–20 minutes, until the berries are bubbling and the topping is golden. Let cool 5 minutes before eating.",
    ],
    equipment: ["Oven", "Ramekins or small baking dish", "Mixing bowl"],
    prepMinutes: 6,
    cookMinutes: 20,
    beginnerTip: "Frozen berries work perfectly — just add 3–4 extra minutes of baking.",
    storageTip: "Refrigerate covered for up to 3 days. Reheat in the microwave for 30–45 seconds.",
  },
  choc_protein_mug_cake: {
    ingredients: (n) => [
      { name: "Chocolate protein powder", amount: `${count(n, 1)} scoop`, group: "BATTER" },
      { name: "Cocoa powder", amount: tbsp(n, 1), group: "BATTER" },
      { name: "Baking powder", amount: tsp(n, 0.25), group: "BATTER" },
      { name: "Egg white or liquid egg whites", amount: `${Math.round(45 * n)}g`, group: "BATTER" },
      { name: "Milk (dairy or unsweetened almond)", amount: tbsp(n, 3), group: "BATTER" },
    ],
    steps: (n) => [
      `For each mug cake, whisk the protein powder, cocoa powder, and baking powder in a large microwave-safe mug (${count(n, 1)} mug(s) total).`,
      "Add the egg whites and milk, and stir until smooth with no dry pockets.",
      "Microwave on high for 60 seconds (up to 75 seconds if the center is still wet).",
      "Let it cool for 1 minute — it will finish setting as it cools.",
      "Eat straight from the mug, or top with a few berries.",
    ],
    equipment: ["Large microwave-safe mug", "Fork or small whisk", "Microwave"],
    prepMinutes: 3,
    cookMinutes: 1,
    beginnerTip: "Don't overcook it — mug cakes keep cooking after the microwave stops, so pull it when the top looks just set.",
    storageTip: "Best eaten fresh. If saving, cover and refrigerate up to 2 days; microwave 15–20 seconds to warm.",
  },
  high_protein_ice_cream: {
    ingredients: (n) => [
      { name: "High-protein ice cream pint", amount: `${count(n, 1)} pint`, group: "BASE" },
      { name: "Fresh berries (optional topping)", amount: `${Math.round(30 * n)}g`, group: "TOPPING" },
    ],
    steps: () => [
      "Take the pint out of the freezer and let it sit on the counter for 5–10 minutes to soften slightly.",
      "Run a spoon under warm water, then scrape along the edges of the pint to loosen the ice cream.",
      "Scoop into a bowl, or enjoy straight from the pint.",
      "Top with fresh berries if you like.",
      "Return any leftovers to the freezer right away with the lid on.",
    ],
    equipment: ["Spoon", "Bowl"],
    prepMinutes: 5,
    cookMinutes: 0,
    beginnerTip: "Letting it soften for a few minutes makes scooping easy and gives it a creamier texture.",
    storageTip: "Keep frozen. Press parchment on the surface before closing to reduce ice crystals.",
  },
};

const DEFAULT_DESSERT: SimpleRecipe = {
  ingredients: () => [{ name: "Dessert ingredients", amount: "As packaged", group: "BASE" }],
  steps: () => [
    "Gather the dessert ingredients.",
    "Prepare the base as described on the package.",
    "Combine and mix until smooth.",
    "Chill or warm as directed.",
    "Portion and serve.",
  ],
  equipment: ["Mixing bowl"],
  prepMinutes: 5,
  cookMinutes: 0,
  beginnerTip: "Read through all the steps once before you start.",
  storageTip: "Refrigerate leftovers in a covered container.",
};

export function buildDessertRecipe(
  dessert: WeeklyDessert,
  servings = 1,
  options?: { beginnerMode?: boolean }
): RecipeGuide {
  const n = Math.max(1, Math.min(12, Math.round(servings)));
  const r = DESSERT_RECIPES[dessert.id] ?? DEFAULT_DESSERT;
  return {
    id: `dessert_${dessert.id}`,
    kind: "dessert",
    eyebrow: "COOKING GUIDE // WEEKLY HEALTHY DESSERT",
    title: dessert.name,
    subtitle: dessert.description,
    servings: n,
    servingsLabel: `${n} × ${dessert.servingLabel}`,
    prepMinutes: r.prepMinutes,
    cookMinutes: r.cookMinutes,
    totalMinutes: r.prepMinutes + r.cookMinutes,
    equipment: r.equipment,
    ingredients: r.ingredients(n),
    steps: r.steps(n),
    macrosPerServing: {
      calories: dessert.calories,
      proteinG: dessert.proteinG,
      carbsG: dessert.carbsG,
      fatG: dessert.fatG,
    },
    beginnerTip: r.beginnerTip,
    storageTip: r.storageTip,
    showBeginnerTip: options?.beginnerMode ?? true,
  };
}

// ==========================================================================
// SNACK RECIPES
// ==========================================================================

const SNACK_RECIPES: Record<string, SimpleRecipe> = {
  pb_protein_balls: {
    ingredients: (n) => [
      { name: "Rolled oats", amount: `${Math.round(45 * n)}g`, group: "BASE" },
      { name: "Peanut butter", amount: tbsp(n, 2), group: "BASE" },
      { name: "Vanilla protein powder", amount: `${count(n, 1)} scoop`, group: "BASE" },
      { name: "Honey", amount: tbsp(n, 1), group: "BINDER" },
      { name: "Mini chocolate chips (optional)", amount: tbsp(n, 1), group: "MIX-IN" },
    ],
    steps: (n) => [
      "Stir the oats and protein powder together in a bowl.",
      "Add the peanut butter and honey, and mix until a thick, sticky dough forms.",
      "Fold in the mini chocolate chips if using.",
      `Roll the dough into ${count(n, 6)} balls (about 1 tablespoon each).`,
      "Chill 15–20 minutes, then pack into a container or zip bag to take on the go.",
    ],
    equipment: ["Mixing bowl", "Spoon", "Airtight container or zip bag"],
    prepMinutes: 5,
    cookMinutes: 0,
    beginnerTip: "Wet your hands lightly before rolling so the dough doesn't stick.",
    storageTip: "Keeps in the fridge for up to 1 week or in the freezer for up to 1 month.",
  },
  mini_egg_bites: {
    ingredients: (n) => [
      { name: "Liquid egg whites", amount: `${Math.round(240 * n)}g`, group: "BASE" },
      { name: "Eggs", amount: `${count(n, 1)}`, group: "BASE" },
      { name: "Spinach (chopped)", amount: `${Math.round(30 * n)}g`, group: "VEGGIE" },
      { name: "Bell pepper (diced)", amount: `${Math.round(30 * n)}g`, group: "VEGGIE" },
      { name: "Salt, pepper & cooking spray", amount: "To taste", group: "PANTRY" },
    ],
    steps: (n) => [
      "Preheat the oven to 350°F and spray a muffin tin with cooking spray.",
      "Whisk the liquid egg whites, eggs, salt, and pepper in a bowl.",
      "Divide the chopped spinach and diced bell pepper among 6 muffin cups per batch, then pour the egg mixture over them until each cup is ¾ full.",
      `Bake ${n > 1 ? "18–22" : "16–20"} minutes, until the centers are set and no longer jiggly.`,
      "Cool 5 minutes, loosen the edges with a knife, and pack into containers for grab-and-go.",
    ],
    equipment: ["Oven", "Muffin tin", "Mixing bowl & whisk", "Cooking spray"],
    prepMinutes: 6,
    cookMinutes: 20,
    beginnerTip: "Don't overfill the muffin cups — egg bites puff up while baking.",
    storageTip: "Refrigerate up to 4 days. Reheat 2–3 bites in the microwave for 30–45 seconds.",
  },
  overnight_protein_oats: {
    ingredients: (n) => [
      { name: "Rolled oats", amount: `${Math.round(120 * n)}g`, group: "BASE" },
      { name: "Vanilla protein powder", amount: `${count(n, 3) === 3 ? "3" : count(n, 3)} scoops`, group: "BASE" },
      { name: "Chia seeds", amount: tbsp(n, 3), group: "BASE" },
      { name: "Milk (dairy or unsweetened almond)", amount: `${Math.round(540 * n)}ml`, group: "LIQUID" },
      { name: "Berries (optional)", amount: `${Math.round(90 * n)}g`, group: "TOPPING" },
    ],
    steps: (n) => [
      `Line up ${count(n, 3)} mason jars or containers with lids.`,
      "Split the oats, protein powder, and chia seeds evenly between the jars.",
      "Pour the milk evenly into each jar and stir well so no protein powder clumps.",
      "Add berries on top if using, seal the lids, and refrigerate overnight (at least 6 hours).",
      "In the morning, grab a jar and eat cold — no cooking needed.",
    ],
    equipment: ["Mason jars or containers with lids", "Spoon"],
    prepMinutes: 5,
    cookMinutes: 0,
    beginnerTip: "If it's too thick in the morning, stir in a splash of milk.",
    storageTip: "Keeps in the fridge for up to 4 days — prep once for the whole week.",
  },
  protein_bars: {
    ingredients: (n) => [{ name: "High-protein macro bars", amount: `${count(n, 1)} bar(s)`, group: "GRAB-AND-GO" }],
    steps: () => [
      "Keep the bars in a cool, dry spot or in your bag.",
      "Check the label and count 1 bar as 1 snack serving.",
      "Pair with water or a piece of fruit if you want more volume.",
      "Eat when you need a quick protein boost between meals.",
    ],
    equipment: ["None"],
    prepMinutes: 0,
    cookMinutes: 0,
    beginnerTip: "Keep 1–2 bars in your bag or desk so you're never stuck without a snack.",
    storageTip: "Store in a cool, dry place. Great for travel.",
  },
  trail_mix: {
    ingredients: (n) => [{ name: "Portioned trail mix packs", amount: `${count(n, 1)} pack(s)`, group: "GRAB-AND-GO" }],
    steps: () => [
      "If buying in bulk, portion the trail mix into small snack bags or containers.",
      "Aim for about a small handful (roughly 30g) per portion.",
      "Pack a portion in your bag or lunch box.",
      "Eat slowly — trail mix is easy to overeat straight from the bag.",
    ],
    equipment: ["Small snack bags or containers"],
    prepMinutes: 2,
    cookMinutes: 0,
    beginnerTip: "Pre-portioning stops mindless snacking.",
    storageTip: "Store in an airtight container in a cool, dry place.",
  },
  beef_turkey_jerky: {
    ingredients: (n) => [{ name: "Lean beef / turkey jerky", amount: `${Math.round(30 * n)}g`, group: "GRAB-AND-GO" }],
    steps: () => [
      "Check the label for the serving size (usually about 1 oz / 28g).",
      "Portion one serving into a snack bag if the pack is large.",
      "Keep it sealed until you're ready to eat.",
      "Pair with water — jerky is salty and can make you thirsty.",
    ],
    equipment: ["Snack bag (optional)"],
    prepMinutes: 1,
    cookMinutes: 0,
    beginnerTip: "Jerky is a high-protein, low-carb snack — great on busy days.",
    storageTip: "Store sealed in a cool, dry place.",
  },
  roasted_almonds: {
    ingredients: (n) => [{ name: "Sea-salt roasted almonds", amount: `${Math.round(28 * n)}g`, group: "GRAB-AND-GO" }],
    steps: () => [
      "Measure about 1 oz (28g), roughly 23 almonds, as one serving.",
      "Portion servings into small containers or snack bags.",
      "Pack a portion for the day.",
      "Eat slowly with water or alongside a piece of fruit.",
    ],
    equipment: ["Small containers or snack bags"],
    prepMinutes: 2,
    cookMinutes: 0,
    beginnerTip: "Nuts are healthy but calorie-dense — stick to one measured portion.",
    storageTip: "Store airtight in a cool, dry place.",
  },
  greek_yogurt_cups: {
    ingredients: (n) => [
      { name: "High-protein Greek yogurt cup", amount: `${count(n, 1)} cup(s)`, group: "GRAB-AND-GO" },
      { name: "Berries (optional)", amount: `${Math.round(40 * n)}g`, group: "TOPPING" },
    ],
    steps: () => [
      "Keep the yogurt cups refrigerated until you're ready to go.",
      "Top with berries if you like.",
      "Pack in an insulated bag with an ice pack if it'll be out for more than 2 hours.",
      "Stir and enjoy cold.",
    ],
    equipment: ["Spoon", "Insulated bag (optional)"],
    prepMinutes: 1,
    cookMinutes: 0,
    beginnerTip: "Plain or low-sugar cups keep added sugar low.",
    storageTip: "Keep refrigerated; eat within 2 hours once opened.",
  },
};

export function buildSnackRecipe(
  snack: WeeklySnack,
  servings = 1,
  options?: { beginnerMode?: boolean }
): RecipeGuide {
  const n = Math.max(1, Math.min(12, Math.round(servings)));
  const r = SNACK_RECIPES[snack.id] ?? DEFAULT_DESSERT;
  const makeAndTake = snack.kind === "make_and_take";
  return {
    id: `snack_${snack.id}`,
    kind: "snack",
    eyebrow: makeAndTake
      ? "COOKING GUIDE // QUICK MAKE-AND-TAKE SNACK"
      : "SNACK GUIDE // GRAB-AND-GO",
    title: snack.name,
    subtitle: snack.description,
    servings: n,
    servingsLabel: `${n} × ${snack.servingLabel}`,
    prepMinutes: r.prepMinutes,
    cookMinutes: r.cookMinutes,
    totalMinutes: r.prepMinutes + r.cookMinutes,
    equipment: r.equipment,
    ingredients: r.ingredients(n),
    steps: r.steps(n),
    macrosPerServing: {
      calories: snack.calories,
      proteinG: snack.proteinG,
      carbsG: snack.carbsG,
      fatG: snack.fatG,
    },
    beginnerTip: r.beginnerTip,
    storageTip: r.storageTip,
    showBeginnerTip: options?.beginnerMode ?? true,
  };
}
