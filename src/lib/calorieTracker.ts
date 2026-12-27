// Diet Pilot 0 — Calorie & Macro Tracker (judgment-free daily food log)
// Pure logic + on-device persistence. Entries are stored per local calendar day.

export const CALORIE_TRACKER_STORAGE_KEY = "dp0_calorie_tracker_v1";

export const MEAL_SLOTS = ["breakfast", "lunch", "dinner", "snack"] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];

export const MEAL_SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
};

export interface CalorieLogEntry {
  id: string;
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  slot: MealSlot;
  loggedAtIso: string;
}

export interface MacroTotals {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface MacroGoalTargets {
  dailyCalories: number;
  dailyProteinG: number;
  dailyCarbsG: number;
  dailyFatG: number;
}

export interface CalorieTrackerState {
  /** null = auto-linked to the user's Diet Pilot 0 plan target. */
  customCalorieGoal: number | null;
  /** Entries keyed by local date (YYYY-MM-DD). */
  days: Record<string, CalorieLogEntry[]>;
}

export interface QuickAddPreset {
  id: string;
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  slot: MealSlot;
  source: "staple" | "plan";
}

export interface NewEntryInput {
  name: string;
  calories: number | string;
  proteinG?: number | string;
  carbsG?: number | string;
  fatG?: number | string;
  slot: MealSlot;
}

export type EntryValidation =
  | { ok: true; entry: Omit<CalorieLogEntry, "id" | "loggedAtIso"> }
  | { ok: false; message: string };

export const MIN_CALORIE_GOAL = 800;
export const MAX_CALORIE_GOAL = 8000;
export const MAX_ENTRY_CALORIES = 10000;

export const BEGINNER_STAPLE_PRESETS: QuickAddPreset[] = [
  { id: "staple-eggs", name: "2 Eggs", calories: 140, proteinG: 12, carbsG: 1, fatG: 10, slot: "breakfast", source: "staple" },
  { id: "staple-greek-yogurt", name: "Greek Yogurt (1 cup)", calories: 130, proteinG: 22, carbsG: 8, fatG: 0, slot: "breakfast", source: "staple" },
  { id: "staple-oats", name: "Oatmeal (1 cup cooked)", calories: 160, proteinG: 6, carbsG: 27, fatG: 3, slot: "breakfast", source: "staple" },
  { id: "staple-chicken", name: "Chicken Breast (6 oz)", calories: 280, proteinG: 52, carbsG: 0, fatG: 6, slot: "lunch", source: "staple" },
  { id: "staple-rice", name: "Rice (1 cup cooked)", calories: 205, proteinG: 4, carbsG: 45, fatG: 0, slot: "lunch", source: "staple" },
  { id: "staple-shake", name: "Protein Shake", calories: 160, proteinG: 30, carbsG: 5, fatG: 2, slot: "snack", source: "staple" },
  { id: "staple-banana", name: "Banana", calories: 105, proteinG: 1, carbsG: 27, fatG: 0, slot: "snack", source: "staple" },
  { id: "staple-salmon", name: "Salmon (6 oz)", calories: 350, proteinG: 40, carbsG: 0, fatG: 20, slot: "dinner", source: "staple" },
];

export function formatDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function createInitialCalorieTrackerState(): CalorieTrackerState {
  return { customCalorieGoal: null, days: {} };
}

export function isMealSlot(value: unknown): value is MealSlot {
  return typeof value === "string" && (MEAL_SLOTS as readonly string[]).includes(value);
}

function toNumber(value: number | string | undefined | null): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function validateEntryInput(input: NewEntryInput): EntryValidation {
  const name = (input.name ?? "").trim().replace(/\s+/g, " ");
  if (!name) return { ok: false, message: "Add a name for what you ate." };
  if (name.length > 80) return { ok: false, message: "Keep the name under 80 characters." };

  const calories = toNumber(input.calories);
  if (calories === null) return { ok: false, message: "Enter the calories as a number." };
  if (calories < 0) return { ok: false, message: "Calories can't be negative." };
  if (calories > MAX_ENTRY_CALORIES) {
    return { ok: false, message: `Calories per item top out at ${MAX_ENTRY_CALORIES.toLocaleString()}.` };
  }

  const macros: Record<"proteinG" | "carbsG" | "fatG", number> = { proteinG: 0, carbsG: 0, fatG: 0 };
  for (const key of ["proteinG", "carbsG", "fatG"] as const) {
    const raw = input[key];
    const n = toNumber(raw);
    if (n === null) {
      if (raw !== undefined && raw !== null && !(typeof raw === "string" && raw.trim() === "")) {
        return { ok: false, message: "Macros should be numbers in grams, or left blank." };
      }
      continue;
    }
    if (n < 0) return { ok: false, message: "Macros can't be negative." };
    if (n > 2000) return { ok: false, message: "That macro amount looks too large for one item." };
    macros[key] = round1(n);
  }

  const slot: MealSlot = isMealSlot(input.slot) ? input.slot : "snack";
  return {
    ok: true,
    entry: { name, calories: Math.round(calories), ...macros, slot },
  };
}

export function makeEntryId(now: number = Date.now(), rand: number = Math.random()): string {
  return `cal-${now.toString(36)}-${Math.floor(rand * 1e9).toString(36)}`;
}

export function getDayEntries(state: CalorieTrackerState, dateKey: string): CalorieLogEntry[] {
  return state.days[dateKey] ?? [];
}

export function addEntry(
  state: CalorieTrackerState,
  dateKey: string,
  entry: Omit<CalorieLogEntry, "id" | "loggedAtIso">,
  opts: { id?: string; loggedAtIso?: string } = {}
): CalorieTrackerState {
  const full: CalorieLogEntry = {
    ...entry,
    id: opts.id ?? makeEntryId(),
    loggedAtIso: opts.loggedAtIso ?? new Date().toISOString(),
  };
  return {
    ...state,
    days: { ...state.days, [dateKey]: [...getDayEntries(state, dateKey), full] },
  };
}

export function addPreset(
  state: CalorieTrackerState,
  dateKey: string,
  preset: QuickAddPreset,
  slotOverride?: MealSlot,
  opts: { id?: string; loggedAtIso?: string } = {}
): CalorieTrackerState {
  return addEntry(
    state,
    dateKey,
    {
      name: preset.name,
      calories: Math.round(preset.calories),
      proteinG: round1(preset.proteinG),
      carbsG: round1(preset.carbsG),
      fatG: round1(preset.fatG),
      slot: slotOverride ?? preset.slot,
    },
    opts
  );
}

export function deleteEntry(
  state: CalorieTrackerState,
  dateKey: string,
  entryId: string
): CalorieTrackerState {
  const next = getDayEntries(state, dateKey).filter((e) => e.id !== entryId);
  const days = { ...state.days };
  if (next.length === 0) delete days[dateKey];
  else days[dateKey] = next;
  return { ...state, days };
}

export function resetDay(state: CalorieTrackerState, dateKey: string): CalorieTrackerState {
  const days = { ...state.days };
  delete days[dateKey];
  return { ...state, days };
}

export function sumEntries(entries: CalorieLogEntry[]): MacroTotals {
  const totals = entries.reduce(
    (acc, e) => ({
      calories: acc.calories + (Number(e.calories) || 0),
      proteinG: acc.proteinG + (Number(e.proteinG) || 0),
      carbsG: acc.carbsG + (Number(e.carbsG) || 0),
      fatG: acc.fatG + (Number(e.fatG) || 0),
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
  );
  return {
    calories: Math.round(totals.calories),
    proteinG: round1(totals.proteinG),
    carbsG: round1(totals.carbsG),
    fatG: round1(totals.fatG),
  };
}

export function groupBySlot(entries: CalorieLogEntry[]): Record<MealSlot, CalorieLogEntry[]> {
  const groups: Record<MealSlot, CalorieLogEntry[]> = { breakfast: [], lunch: [], dinner: [], snack: [] };
  for (const e of entries) groups[isMealSlot(e.slot) ? e.slot : "snack"].push(e);
  return groups;
}

export function normalizeCalorieGoal(value: number | string): number | null {
  const n = toNumber(value);
  if (n === null) return null;
  const rounded = Math.round(n);
  if (rounded < MIN_CALORIE_GOAL || rounded > MAX_CALORIE_GOAL) return null;
  return rounded;
}

export function setCustomCalorieGoal(
  state: CalorieTrackerState,
  goal: number | string
): CalorieTrackerState {
  const normalized = normalizeCalorieGoal(goal);
  if (normalized === null) return state;
  return { ...state, customCalorieGoal: normalized };
}

/** Switch back to the auto-linked plan target. */
export function linkGoalToPlan(state: CalorieTrackerState): CalorieTrackerState {
  return { ...state, customCalorieGoal: null };
}

export function resolveCalorieGoal(
  state: CalorieTrackerState,
  planTargets: MacroGoalTargets
): { goal: number; linkedToPlan: boolean } {
  if (state.customCalorieGoal !== null && normalizeCalorieGoal(state.customCalorieGoal) !== null) {
    return { goal: state.customCalorieGoal, linkedToPlan: false };
  }
  return { goal: Math.max(1, Math.round(planTargets.dailyCalories)), linkedToPlan: true };
}

export type ProgressStatus = "empty" | "under" | "near" | "reached" | "over";

export interface CalorieProgress {
  goal: number;
  consumed: number;
  remaining: number;
  /** 0–100, clamped for the bar width. */
  percent: number;
  status: ProgressStatus;
  headline: string;
  message: string;
}

/**
 * Judgment-free progress summary. Going over the goal is described neutrally —
 * no warnings, no shame language.
 */
export function computeCalorieProgress(
  consumed: number,
  goal: number,
  entryCount: number = consumed > 0 ? 1 : 0
): CalorieProgress {
  const safeGoal = Math.max(1, Math.round(goal));
  const safeConsumed = Math.max(0, Math.round(consumed));
  const remaining = safeGoal - safeConsumed;
  const ratio = safeConsumed / safeGoal;
  const percent = Math.max(0, Math.min(100, Math.round(ratio * 100)));

  let status: ProgressStatus;
  if (entryCount === 0 && safeConsumed === 0) status = "empty";
  else if (remaining < 0) status = "over";
  else if (remaining === 0) status = "reached";
  else if (ratio >= 0.85) status = "near";
  else status = "under";

  const fmt = (n: number) => Math.abs(n).toLocaleString();
  let headline: string;
  let message: string;
  switch (status) {
    case "empty":
      headline = `${fmt(safeGoal)} kcal available today`;
      message = "Log anything you eat — a quick tap on a preset is enough to start.";
      break;
    case "under":
      headline = `${fmt(remaining)} kcal remaining`;
      message = "Nice, you're tracking. Every entry helps you see your day clearly.";
      break;
    case "near":
      headline = `${fmt(remaining)} kcal remaining`;
      message = "You're close to today's goal. Log whatever comes next as usual.";
      break;
    case "reached":
      headline = "Right on today's goal";
      message = "Logged exactly your daily target. Solid awareness today.";
      break;
    case "over":
    default:
      headline = `${fmt(remaining)} kcal past today's goal`;
      message = "One day is just one data point. Keep logging — tomorrow starts fresh.";
      break;
  }

  return { goal: safeGoal, consumed: safeConsumed, remaining, percent, status, headline, message };
}

export interface MacroProgressRow {
  key: "proteinG" | "carbsG" | "fatG";
  label: string;
  consumed: number;
  target: number;
  percent: number;
}

export function computeMacroRows(totals: MacroTotals, targets: MacroGoalTargets): MacroProgressRow[] {
  const rows: { key: MacroProgressRow["key"]; label: string; consumed: number; target: number }[] = [
    { key: "proteinG", label: "Protein", consumed: totals.proteinG, target: targets.dailyProteinG },
    { key: "carbsG", label: "Carbs", consumed: totals.carbsG, target: targets.dailyCarbsG },
    { key: "fatG", label: "Fat", consumed: totals.fatG, target: targets.dailyFatG },
  ];
  return rows.map((r) => ({
    ...r,
    consumed: round1(r.consumed),
    target: Math.round(r.target),
    percent: r.target > 0 ? Math.max(0, Math.min(100, Math.round((r.consumed / r.target) * 100))) : 0,
  }));
}

export interface PlanFoodSource {
  meals: { id: string; title: string; totalCalories: number; totalProteinG: number; totalCarbsG: number; totalFatG: number }[];
  weeklySnacks: { id: string; name: string; calories: number; proteinG: number; carbsG: number; fatG: number }[];
  weeklyDessert: { id: string; name: string; calories: number; proteinG: number; carbsG: number; fatG: number } | null;
}

/** Build one-click presets from the user's current Diet Pilot 0 plan. */
export function buildPlanPresets(plan: PlanFoodSource, maxMeals = 4): QuickAddPreset[] {
  const presets: QuickAddPreset[] = [];
  const seen = new Set<string>();
  const slots: MealSlot[] = ["lunch", "dinner", "lunch", "dinner"];
  for (const meal of plan.meals) {
    if (presets.length >= maxMeals) break;
    const key = meal.title.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    presets.push({
      id: `plan-meal-${meal.id}`,
      name: meal.title,
      calories: Math.round(meal.totalCalories),
      proteinG: round1(meal.totalProteinG),
      carbsG: round1(meal.totalCarbsG),
      fatG: round1(meal.totalFatG),
      slot: slots[presets.length % slots.length],
      source: "plan",
    });
  }
  for (const snack of plan.weeklySnacks.slice(0, 2)) {
    presets.push({
      id: `plan-snack-${snack.id}`,
      name: snack.name,
      calories: Math.round(snack.calories),
      proteinG: round1(snack.proteinG),
      carbsG: round1(snack.carbsG),
      fatG: round1(snack.fatG),
      slot: "snack",
      source: "plan",
    });
  }
  if (plan.weeklyDessert) {
    const d = plan.weeklyDessert;
    presets.push({
      id: `plan-dessert-${d.id}`,
      name: d.name,
      calories: Math.round(d.calories),
      proteinG: round1(d.proteinG),
      carbsG: round1(d.carbsG),
      fatG: round1(d.fatG),
      slot: "snack",
      source: "plan",
    });
  }
  return presets;
}

function sanitizeEntry(raw: unknown): CalorieLogEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<CalorieLogEntry>;
  if (typeof r.id !== "string" || typeof r.name !== "string") return null;
  const calories = Number(r.calories);
  if (!Number.isFinite(calories) || calories < 0) return null;
  const num = (v: unknown) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : 0);
  return {
    id: r.id,
    name: r.name,
    calories,
    proteinG: num(r.proteinG),
    carbsG: num(r.carbsG),
    fatG: num(r.fatG),
    slot: isMealSlot(r.slot) ? r.slot : "snack",
    loggedAtIso: typeof r.loggedAtIso === "string" ? r.loggedAtIso : "",
  };
}

export function parseCalorieTrackerState(raw: string | null): CalorieTrackerState {
  if (!raw) return createInitialCalorieTrackerState();
  try {
    const parsed = JSON.parse(raw) as Partial<CalorieTrackerState>;
    const days: Record<string, CalorieLogEntry[]> = {};
    if (parsed.days && typeof parsed.days === "object") {
      for (const [key, list] of Object.entries(parsed.days)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !Array.isArray(list)) continue;
        const clean = list.map(sanitizeEntry).filter((e): e is CalorieLogEntry => e !== null);
        if (clean.length > 0) days[key] = clean;
      }
    }
    const custom =
      parsed.customCalorieGoal === null || parsed.customCalorieGoal === undefined
        ? null
        : normalizeCalorieGoal(parsed.customCalorieGoal);
    return { customCalorieGoal: custom, days };
  } catch {
    return createInitialCalorieTrackerState();
  }
}

export function loadCalorieTrackerState(): CalorieTrackerState {
  if (typeof window === "undefined" || !window.localStorage) {
    return createInitialCalorieTrackerState();
  }
  try {
    return parseCalorieTrackerState(window.localStorage.getItem(CALORIE_TRACKER_STORAGE_KEY));
  } catch {
    return createInitialCalorieTrackerState();
  }
}

export function saveCalorieTrackerState(state: CalorieTrackerState): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(CALORIE_TRACKER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}
