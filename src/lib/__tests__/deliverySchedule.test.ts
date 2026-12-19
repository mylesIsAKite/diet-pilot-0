import { describe, expect, it } from "vitest";
import {
  computeAdjustedGroceryTotals,
  createDefaultDeliverySchedule,
  getNextDeliveryDateLabel,
  restoreAllSkippedItems,
  setDeliveryDay,
  setDeliveryWindow,
  togglePauseDelivery,
  toggleSkipGroceryItem,
} from "../deliverySchedule";
import { buildGroceryList } from "../groceryCart";
import { generateWeeklyPlan } from "../mealGenerator";
import type { UserProfile } from "../types";

const PROFILE: UserProfile = {
  weightLbs: 180,
  goal: "muscle_gain",
  pace: "steady",
  dietStyle: "standard",
  allergies: [],
  dislikes: [],
  weeklyBudgetUsd: 95,
  cookingSkill: "under_30",
  householdSize: 1,
  spiceTolerance: "medium",
  mealsPerWeek: 10,
  budgetMode: true,
  pantryStaplesOwned: false,
  beginnerMode: true,
  includeWeeklyDessert: true,
  includeOnTheGoSnacks: true,
  preferredProvider: "instacart",
  activeTier: "pro",
};

describe("Delivery Schedule & Skip Item Controls", () => {
  it("updates day, time window, and pause toggle with next date shift", () => {
    let sched = createDefaultDeliverySchedule();
    expect(sched.day).toBe("SUN");
    expect(sched.window).toBe("4–6 PM");
    expect(sched.pausedThisWeek).toBe(false);

    sched = setDeliveryDay(sched, "WED");
    sched = setDeliveryWindow(sched, "8–10 AM");
    expect(sched.day).toBe("WED");
    expect(sched.window).toBe("8–10 AM");

    const now = new Date(2026, 11, 19);
    const normalNext = getNextDeliveryDateLabel("WED", false, now);
    sched = togglePauseDelivery(sched);
    expect(sched.pausedThisWeek).toBe(true);
    const pausedNext = getNextDeliveryDateLabel("WED", true, now);
    expect(pausedNext).not.toBe(normalNext);
  });

  it("skips and restores individual grocery items and recalculates weekly total", () => {
    const plan = generateWeeklyPlan(PROFILE, 0);
    const list = buildGroceryList(plan, PROFILE);
    const firstActive = list.items.find((i) => !i.skippedAsPantryStaple)!;

    let sched = createDefaultDeliverySchedule();
    const baseTotals = computeAdjustedGroceryTotals(list, sched.skippedItemIds);
    expect(baseTotals.adjustedTotalUsd).toBeCloseTo(list.estimatedTotalUsd, 1);

    sched = toggleSkipGroceryItem(sched, firstActive.ingredientId);
    const afterSkip = computeAdjustedGroceryTotals(list, sched.skippedItemIds);
    expect(afterSkip.skippedThisWeekCount).toBe(1);
    expect(afterSkip.activeItemCount).toBe(baseTotals.activeItemCount - 1);
    expect(afterSkip.adjustedTotalUsd).toBeLessThan(baseTotals.adjustedTotalUsd);

    sched = restoreAllSkippedItems(sched);
    const restored = computeAdjustedGroceryTotals(list, sched.skippedItemIds);
    expect(restored.skippedThisWeekCount).toBe(0);
    expect(restored.adjustedTotalUsd).toBeCloseTo(baseTotals.adjustedTotalUsd, 1);
  });
});
