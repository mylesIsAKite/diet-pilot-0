import type { GroceryListResult } from "./types";

export const DELIVERY_SCHEDULE_STORAGE_KEY = "dp0_delivery_schedule_v1";

export type DeliveryDay = "SUN" | "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT";
export type DeliveryWindow = "8–10 AM" | "12–2 PM" | "4–6 PM" | "6–8 PM";

export const DELIVERY_DAYS: readonly DeliveryDay[] = [
  "SUN",
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
];

export const DELIVERY_WINDOWS: readonly DeliveryWindow[] = [
  "8–10 AM",
  "12–2 PM",
  "4–6 PM",
  "6–8 PM",
];

export interface DeliveryScheduleState {
  day: DeliveryDay;
  window: DeliveryWindow;
  pausedThisWeek: boolean;
  skippedItemIds: string[];
}

export function createDefaultDeliverySchedule(): DeliveryScheduleState {
  return {
    day: "SUN",
    window: "4–6 PM",
    pausedThisWeek: false,
    skippedItemIds: [],
  };
}

export function setDeliveryDay(
  state: DeliveryScheduleState,
  day: DeliveryDay
): DeliveryScheduleState {
  return { ...state, day };
}

export function setDeliveryWindow(
  state: DeliveryScheduleState,
  window: DeliveryWindow
): DeliveryScheduleState {
  return { ...state, window };
}

export function togglePauseDelivery(
  state: DeliveryScheduleState
): DeliveryScheduleState {
  return { ...state, pausedThisWeek: !state.pausedThisWeek };
}

export function toggleSkipGroceryItem(
  state: DeliveryScheduleState,
  ingredientId: string
): DeliveryScheduleState {
  const exists = state.skippedItemIds.includes(ingredientId);
  return {
    ...state,
    skippedItemIds: exists
      ? state.skippedItemIds.filter((id) => id !== ingredientId)
      : [...state.skippedItemIds, ingredientId],
  };
}

export function restoreAllSkippedItems(
  state: DeliveryScheduleState
): DeliveryScheduleState {
  return { ...state, skippedItemIds: [] };
}

export function getNextDeliveryDateLabel(
  day: DeliveryDay,
  pausedThisWeek: boolean,
  now: Date = new Date()
): string {
  const targetDow = DELIVERY_DAYS.indexOf(day);
  const currentDow = now.getDay();
  let daysAhead = (targetDow - currentDow + 7) % 7;
  if (daysAhead === 0) daysAhead = 7;
  if (pausedThisWeek) daysAhead += 7;

  const next = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysAhead
  );
  return next.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function computeAdjustedGroceryTotals(
  groceryList: GroceryListResult,
  skippedItemIds: string[]
): {
  activeItemCount: number;
  skippedThisWeekCount: number;
  adjustedTotalUsd: number;
  adjustedCostPerMealUsd: number;
  withinBudget: boolean;
  overBudgetByUsd: number;
} {
  const skipSet = new Set(skippedItemIds);
  let activeItemCount = 0;
  let skippedThisWeekCount = 0;
  let total = 0;

  for (const item of groceryList.items) {
    if (item.skippedAsPantryStaple) continue;
    if (skipSet.has(item.ingredientId)) {
      skippedThisWeekCount += 1;
      continue;
    }
    activeItemCount += 1;
    total += item.estimatedCostUsd;
  }

  const adjustedTotalUsd = Number(total.toFixed(2));
  const servings = Math.max(1, groceryList.totalServings);
  const adjustedCostPerMealUsd = Number((adjustedTotalUsd / servings).toFixed(2));
  const withinBudget = adjustedTotalUsd <= groceryList.weeklyBudgetUsd;
  const overBudgetByUsd = withinBudget
    ? 0
    : Number((adjustedTotalUsd - groceryList.weeklyBudgetUsd).toFixed(2));

  return {
    activeItemCount,
    skippedThisWeekCount,
    adjustedTotalUsd,
    adjustedCostPerMealUsd,
    withinBudget,
    overBudgetByUsd,
  };
}

export function loadDeliverySchedule(): DeliveryScheduleState {
  if (typeof window === "undefined" || !window.localStorage) {
    return createDefaultDeliverySchedule();
  }
  try {
    const raw = window.localStorage.getItem(DELIVERY_SCHEDULE_STORAGE_KEY);
    if (!raw) return createDefaultDeliverySchedule();
    const parsed = JSON.parse(raw) as Partial<DeliveryScheduleState>;
    const day = DELIVERY_DAYS.includes(parsed.day as DeliveryDay)
      ? (parsed.day as DeliveryDay)
      : "SUN";
    const win = DELIVERY_WINDOWS.includes(parsed.window as DeliveryWindow)
      ? (parsed.window as DeliveryWindow)
      : "4–6 PM";
    return {
      day,
      window: win,
      pausedThisWeek: Boolean(parsed.pausedThisWeek),
      skippedItemIds: Array.isArray(parsed.skippedItemIds)
        ? parsed.skippedItemIds.filter((x): x is string => typeof x === "string")
        : [],
    };
  } catch {
    return createDefaultDeliverySchedule();
  }
}

export function saveDeliverySchedule(state: DeliveryScheduleState): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      DELIVERY_SCHEDULE_STORAGE_KEY,
      JSON.stringify(state)
    );
  } catch {
    // Ignore storage errors
  }
}
