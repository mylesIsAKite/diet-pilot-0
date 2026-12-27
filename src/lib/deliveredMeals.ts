// Diet Pilot 0 — "Log delivered meals": one-tap logging of today's meals from the weekly
// Diet Pilot 0 grocery box (Instacart / DoorDash), with duplicate protection.

import {
  addEntry,
  getDayEntries,
  type CalorieTrackerState,
  type MealSlot,
} from "./calorieTracker";
import type { UserProfile, WeeklyPlanResult } from "./types";

export const DELIVERED_ID_PREFIX = "dlv-";

export interface DeliveredMealItem {
  /** Stable key for this delivered item on this date, e.g. "meal-3". */
  key: string;
  name: string;
  detail: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  slot: MealSlot;
  kind: "meal" | "snack" | "dessert";
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Plan day index: 0 = Monday … 6 = Sunday. */
export function planDayIndexForDate(date: Date = new Date()): number {
  return (date.getDay() + 6) % 7;
}

function slotFromLabel(label: string, index: number): MealSlot {
  const l = label.toLowerCase();
  if (l.includes("breakfast")) return "breakfast";
  if (l.includes("lunch")) return "lunch";
  if (l.includes("dinner")) return "dinner";
  return index === 0 ? "lunch" : "dinner";
}

/**
 * Today's items from the delivered weekly box: the meals planned for today's weekday,
 * plus one on-the-go snack if snacks are on, plus the weekly dessert if dessert is on.
 */
export function buildDeliveredMealsForDay(
  plan: WeeklyPlanResult,
  profile: Pick<UserProfile, "includeOnTheGoSnacks" | "includeWeeklyDessert">,
  date: Date = new Date()
): DeliveredMealItem[] {
  const dayIndex = planDayIndexForDate(date);
  const items: DeliveredMealItem[] = [];
  const todaysMeals = plan.meals.filter((m) => m.dayIndex === dayIndex);
  todaysMeals.forEach((meal, i) => {
    items.push({
      key: meal.id,
      name: meal.title,
      detail: meal.mealSlotLabel,
      calories: Math.round(meal.totalCalories),
      proteinG: round1(meal.totalProteinG),
      carbsG: round1(meal.totalCarbsG),
      fatG: round1(meal.totalFatG),
      slot: slotFromLabel(meal.mealSlotLabel, i),
      kind: "meal",
    });
  });
  if (profile.includeOnTheGoSnacks && plan.weeklySnacks.length > 0) {
    const snack = plan.weeklySnacks[dayIndex % plan.weeklySnacks.length];
    items.push({
      key: `snack-${snack.id}`,
      name: snack.name,
      detail: "On-the-go snack",
      calories: Math.round(snack.calories),
      proteinG: round1(snack.proteinG),
      carbsG: round1(snack.carbsG),
      fatG: round1(snack.fatG),
      slot: "snack",
      kind: "snack",
    });
  }
  if (profile.includeWeeklyDessert && plan.weeklyDessert) {
    const d = plan.weeklyDessert;
    items.push({
      key: `dessert-${d.id}`,
      name: d.name,
      detail: "Weekly healthy dessert",
      calories: Math.round(d.calories),
      proteinG: round1(d.proteinG),
      carbsG: round1(d.carbsG),
      fatG: round1(d.fatG),
      slot: "snack",
      kind: "dessert",
    });
  }
  return items;
}

export function deliveredEntryId(dateKey: string, key: string): string {
  return `${DELIVERED_ID_PREFIX}${dateKey}-${key}`;
}

export function isDeliveredItemLogged(
  state: CalorieTrackerState,
  dateKey: string,
  item: DeliveredMealItem
): boolean {
  const id = deliveredEntryId(dateKey, item.key);
  return getDayEntries(state, dateKey).some((e) => e.id === id);
}

export interface LogDeliveredResult {
  state: CalorieTrackerState;
  added: DeliveredMealItem[];
  alreadyLogged: DeliveredMealItem[];
}

/** Log delivered items into the day, skipping any that were already logged (duplicate protection). */
export function logDeliveredItems(
  state: CalorieTrackerState,
  dateKey: string,
  items: DeliveredMealItem[],
  loggedAtIso: string = new Date().toISOString()
): LogDeliveredResult {
  let next = state;
  const added: DeliveredMealItem[] = [];
  const alreadyLogged: DeliveredMealItem[] = [];
  for (const item of items) {
    if (isDeliveredItemLogged(next, dateKey, item)) {
      alreadyLogged.push(item);
      continue;
    }
    next = addEntry(
      next,
      dateKey,
      {
        name: item.name,
        calories: item.calories,
        proteinG: item.proteinG,
        carbsG: item.carbsG,
        fatG: item.fatG,
        slot: item.slot,
      },
      { id: deliveredEntryId(dateKey, item.key), loggedAtIso }
    );
    added.push(item);
  }
  return { state: next, added, alreadyLogged };
}

/** Friendly toast text for the one-tap delivered-meals action. */
export function deliveredMealsToast(result: Pick<LogDeliveredResult, "added" | "alreadyLogged">): string {
  const n = result.added.length;
  if (n === 0) {
    return result.alreadyLogged.length > 0
      ? "Today's delivered meals are already in your log. Nice!"
      : "No delivered meals are planned for today.";
  }
  const meals = result.added.filter((i) => i.kind === "meal").length;
  const extras = n - meals;
  const base =
    meals > 0
      ? `Added ${meals} delivered meal${meals === 1 ? "" : "s"} from your weekly box!`
      : `Added ${n} delivered item${n === 1 ? "" : "s"} from your weekly box!`;
  return meals > 0 && extras > 0 ? `${base} Plus ${extras} snack/dessert.` : base;
}
