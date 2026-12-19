import type { TierAccessEvaluation, TierDefinition, TierId } from "./types";

export const PRO_MEAL_LIMIT = 15;
export const MAX_MEALS_PER_WEEK = 21;

export const TIERS: Record<TierId, TierDefinition> = {
  free: {
    id: "free",
    name: "Free",
    subtitle: "Starter",
    priceLabel: "$0/mo",
    monthlyPriceUsd: 0,
    maxMealsPerWeek: 15,
    includesGroceryOrdering: false,
    includesAdvancedCustomization: false,
    includesCoaching: false,
    coachingCadenceLabel: null,
    highlights: [
      "Interactive muscle map & beginner form cues",
      "Workout tracks (beginner, weight loss, muscle gain, injured/mobility)",
      "Basic macro targets & text-only grocery list",
    ],
    upsellTrigger: "Unlock Automatic Weekly Instacart & DoorDash Delivery with Pro",
  },
  pro: {
    id: "pro",
    name: "Pro",
    subtitle: "Auto-Cart",
    priceLabel: "$14.99/mo",
    monthlyPriceUsd: 14.99,
    maxMealsPerWeek: PRO_MEAL_LIMIT,
    includesGroceryOrdering: true,
    includesAdvancedCustomization: true,
    includesCoaching: false,
    coachingCadenceLabel: null,
    highlights: [
      "Everything in Free",
      "Automatic weekly Instacart & DoorDash grocery delivery (link card once, zero clicking)",
      "Optional rotating Weekly Healthy Dessert + On-the-Go Snacks (Grab-and-Go & Make-and-Take) toggleable anytime",
      "Up to 15 planned meals/week",
      "Full budget cap, allergy, diet & beginner controls",
    ],
    upsellTrigger: "16+ meals/week triggers the Bulk Deal ($24.99/mo)",
  },
  bulk: {
    id: "bulk",
    name: "Bulk Deal",
    subtitle: "16–21 Meals / Families",
    priceLabel: "$24.99/mo",
    monthlyPriceUsd: 24.99,
    maxMealsPerWeek: MAX_MEALS_PER_WEEK,
    includesGroceryOrdering: true,
    includesAdvancedCustomization: true,
    includesCoaching: false,
    coachingCadenceLabel: null,
    highlights: [
      "Everything in Pro",
      "16 to 21 meals/week (full 3-meal/day coverage, bulkers & families)",
      "Multi-serving household grocery scaling",
      "Smart bulk-basket overlap to cut weekly grocery bills",
    ],
    upsellTrigger: "Add 1-on-1 human accountability with Premium ($79–$99/mo)",
  },
  premium: {
    id: "premium",
    name: "Premium",
    subtitle: "1-on-1 Coach",
    priceLabel: "$79–$99/mo",
    monthlyPriceUsd: 89,
    maxMealsPerWeek: MAX_MEALS_PER_WEEK,
    includesGroceryOrdering: true,
    includesAdvancedCustomization: true,
    includesCoaching: true,
    coachingCadenceLabel: "Weekly calls in Month 1 → Biweekly / Monthly after",
    highlights: [
      "Everything in Pro & Bulk Deal (includes food ordering up to 21 meals/wk)",
      "Weekly 1-on-1 coaching calls during Month 1 to beat early drop-off",
      "Steps down to biweekly or monthly check-ins from Month 2 onward",
      "Custom macro, injury & beginner workout adjustments",
    ],
    upsellTrigger: "Full human + automated grocery pilot",
  },
};

export const TIER_ORDER: TierId[] = ["free", "pro", "bulk", "premium"];

export function evaluateTierAccess(
  activeTier: TierId,
  mealsPerWeek: number
): TierAccessEvaluation {
  const tier = TIERS[activeTier];
  const clampedMeals = Math.max(1, Math.min(MAX_MEALS_PER_WEEK, Math.round(mealsPerWeek)));

  const requiresBulkUpgrade =
    activeTier === "pro" && clampedMeals > PRO_MEAL_LIMIT;

  const canUseGroceryCart = tier.includesGroceryOrdering;
  const canOrderSelectedMeals =
    canUseGroceryCart && clampedMeals <= tier.maxMealsPerWeek;

  let recommendedTier: TierId = activeTier;
  let upsellReason: string | null = null;

  if (activeTier === "free") {
    recommendedTier = clampedMeals > PRO_MEAL_LIMIT ? "bulk" : "pro";
    upsellReason =
      clampedMeals > PRO_MEAL_LIMIT
        ? `Grocery ordering for ${clampedMeals} meals/week requires Bulk Deal ($24.99/mo) or Premium.`
        : "Upgrade to Pro ($14.99/mo) for automatic weekly Instacart & DoorDash grocery delivery — link your card once and groceries order automatically every week.";
  } else if (requiresBulkUpgrade) {
    recommendedTier = "bulk";
    upsellReason = `Pro covers up to ${PRO_MEAL_LIMIT} meals/week. You selected ${clampedMeals} meals/week — switch to Bulk Deal ($24.99/mo) or Premium to unlock full-week ordering.`;
  }

  return {
    activeTier,
    mealsPerWeek: clampedMeals,
    canUseGroceryCart,
    canOrderSelectedMeals,
    canUseAdvancedCustomization: tier.includesAdvancedCustomization,
    hasCoaching: tier.includesCoaching,
    coachingCadence: tier.coachingCadenceLabel,
    requiresBulkUpgrade,
    recommendedTier,
    effectiveMonthlyPriceUsd: tier.monthlyPriceUsd,
    upsellReason,
  };
}
