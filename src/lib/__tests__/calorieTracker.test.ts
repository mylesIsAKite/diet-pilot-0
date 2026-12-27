import { describe, expect, it } from "vitest";
import { generateWeeklyPlan } from "../mealGenerator";
import {
  addEntry,
  addPreset,
  BEGINNER_STAPLE_PRESETS,
  buildPlanPresets,
  CALORIE_TRACKER_STORAGE_KEY,
  computeCalorieProgress,
  computeMacroRows,
  createInitialCalorieTrackerState,
  deleteEntry,
  formatDateKey,
  getDayEntries,
  groupBySlot,
  linkGoalToPlan,
  normalizeCalorieGoal,
  parseCalorieTrackerState,
  resetDay,
  resolveCalorieGoal,
  setCustomCalorieGoal,
  sumEntries,
  validateEntryInput,
} from "../calorieTracker";
import type { UserProfile } from "../types";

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

const TARGETS = { dailyCalories: 2400, dailyProteinG: 170, dailyCarbsG: 250, dailyFatG: 75 };

describe("Calorie tracker: logging", () => {
  it("validates and normalizes a quick-add form entry", () => {
    const ok = validateEntryInput({
      name: "  Turkey   sandwich ",
      calories: "420.4",
      proteinG: "31.25",
      carbsG: "",
      slot: "lunch",
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.entry).toEqual({
        name: "Turkey sandwich",
        calories: 420,
        proteinG: 31.3,
        carbsG: 0,
        fatG: 0,
        slot: "lunch",
      });
    }
  });

  it("rejects missing names, non-numeric, and negative calories with neutral messages", () => {
    expect(validateEntryInput({ name: " ", calories: 100, slot: "snack" }).ok).toBe(false);
    expect(validateEntryInput({ name: "Soup", calories: "lots", slot: "snack" }).ok).toBe(false);
    expect(validateEntryInput({ name: "Soup", calories: -5, slot: "snack" }).ok).toBe(false);
    expect(validateEntryInput({ name: "Soup", calories: 100, proteinG: -1, slot: "snack" }).ok).toBe(false);
  });

  it("adds entries to a day, sums calories and macros, and groups by meal slot", () => {
    let state = createInitialCalorieTrackerState();
    state = addPreset(state, "2026-12-27", BEGINNER_STAPLE_PRESETS[0], undefined, { id: "a" });
    state = addPreset(state, "2026-12-27", BEGINNER_STAPLE_PRESETS[3], undefined, { id: "b" });
    state = addEntry(
      state,
      "2026-12-27",
      { name: "Apple", calories: 95, proteinG: 0.5, carbsG: 25, fatG: 0.3, slot: "snack" },
      { id: "c" }
    );
    // A different day stays separate.
    state = addPreset(state, "2026-12-26", BEGINNER_STAPLE_PRESETS[1], undefined, { id: "d" });

    const today = getDayEntries(state, "2026-12-27");
    expect(today.map((e) => e.id)).toEqual(["a", "b", "c"]);
    expect(getDayEntries(state, "2026-12-26")).toHaveLength(1);

    const totals = sumEntries(today);
    expect(totals).toEqual({ calories: 140 + 280 + 95, proteinG: 64.5, carbsG: 26, fatG: 16.3 });

    const groups = groupBySlot(today);
    expect(groups.breakfast.map((e) => e.name)).toEqual(["2 Eggs"]);
    expect(groups.lunch.map((e) => e.name)).toEqual(["Chicken Breast (6 oz)"]);
    expect(groups.snack.map((e) => e.name)).toEqual(["Apple"]);
    expect(groups.dinner).toEqual([]);
  });

  it("lets a preset be logged into an overridden meal slot", () => {
    const state = addPreset(
      createInitialCalorieTrackerState(),
      "2026-12-27",
      BEGINNER_STAPLE_PRESETS[6],
      "breakfast",
      { id: "x" }
    );
    expect(getDayEntries(state, "2026-12-27")[0].slot).toBe("breakfast");
  });

  it("deletes a single entry and resets only the chosen day", () => {
    let state = createInitialCalorieTrackerState();
    state = addPreset(state, "2026-12-27", BEGINNER_STAPLE_PRESETS[0], undefined, { id: "a" });
    state = addPreset(state, "2026-12-27", BEGINNER_STAPLE_PRESETS[1], undefined, { id: "b" });
    state = addPreset(state, "2026-12-26", BEGINNER_STAPLE_PRESETS[2], undefined, { id: "c" });

    state = deleteEntry(state, "2026-12-27", "a");
    expect(getDayEntries(state, "2026-12-27").map((e) => e.id)).toEqual(["b"]);

    state = resetDay(state, "2026-12-27");
    expect(getDayEntries(state, "2026-12-27")).toEqual([]);
    expect(state.days["2026-12-27"]).toBeUndefined();
    expect(getDayEntries(state, "2026-12-26")).toHaveLength(1);
  });
});

describe("Calorie tracker: goal and progress", () => {
  it("auto-links the goal to the plan target until the user sets a custom goal", () => {
    let state = createInitialCalorieTrackerState();
    expect(resolveCalorieGoal(state, TARGETS)).toEqual({ goal: 2400, linkedToPlan: true });

    state = setCustomCalorieGoal(state, "2100");
    expect(resolveCalorieGoal(state, TARGETS)).toEqual({ goal: 2100, linkedToPlan: false });

    // Out-of-range custom goals are ignored.
    const unchanged = setCustomCalorieGoal(state, 100);
    expect(unchanged.customCalorieGoal).toBe(2100);
    expect(normalizeCalorieGoal("abc")).toBeNull();

    state = linkGoalToPlan(state);
    expect(resolveCalorieGoal(state, TARGETS)).toEqual({ goal: 2400, linkedToPlan: true });
  });

  it("reports remaining, consumed, and clamped bar percent", () => {
    const empty = computeCalorieProgress(0, 2000, 0);
    expect(empty.status).toBe("empty");
    expect(empty.remaining).toBe(2000);
    expect(empty.percent).toBe(0);

    const mid = computeCalorieProgress(900, 2000, 2);
    expect(mid.status).toBe("under");
    expect(mid.remaining).toBe(1100);
    expect(mid.percent).toBe(45);

    const near = computeCalorieProgress(1800, 2000, 4);
    expect(near.status).toBe("near");

    const exact = computeCalorieProgress(2000, 2000, 4);
    expect(exact.status).toBe("reached");

    const over = computeCalorieProgress(2350, 2000, 5);
    expect(over.status).toBe("over");
    expect(over.remaining).toBe(-350);
    expect(over.percent).toBe(100);
  });

  it("keeps feedback judgment-free, even when past the goal", () => {
    const shame = /\b(bad|fail|failed|shame|cheat|guilt|warning|too much|overate|binge)\b/i;
    for (const [consumed, count] of [[0, 0], [500, 1], [1900, 3], [2000, 3], [2800, 6]] as const) {
      const p = computeCalorieProgress(consumed, 2000, count);
      expect(p.headline).not.toMatch(shame);
      expect(p.message).not.toMatch(shame);
    }
    expect(computeCalorieProgress(2800, 2000, 6).headline).toContain("past today's goal");
  });

  it("computes protein, carb, and fat rows against plan targets", () => {
    const rows = computeMacroRows({ calories: 0, proteinG: 85, carbsG: 300, fatG: 20 }, TARGETS);
    expect(rows.map((r) => [r.label, r.percent])).toEqual([
      ["Protein", 50],
      ["Carbs", 100],
      ["Fat", 27],
    ]);
  });
});

describe("Calorie tracker: presets and persistence", () => {
  it("builds one-click presets from the active Diet Pilot 0 plan", () => {
    const plan = generateWeeklyPlan(PROFILE, 0);
    const presets = buildPlanPresets(plan);
    expect(presets.length).toBeGreaterThanOrEqual(3);
    expect(presets.some((p) => p.source === "plan" && p.slot !== "snack")).toBe(true);
    for (const p of presets) {
      expect(p.calories).toBeGreaterThan(0);
      expect(p.name.length).toBeGreaterThan(0);
    }
    const mealNames = presets.filter((p) => p.slot !== "snack").map((p) => p.name.toLowerCase());
    expect(new Set(mealNames).size).toBe(mealNames.length);
    expect(BEGINNER_STAPLE_PRESETS.length).toBeGreaterThanOrEqual(6);
  });

  it("round-trips saved state and recovers safely from corrupt storage", () => {
    let state = createInitialCalorieTrackerState();
    state = setCustomCalorieGoal(state, 1900);
    state = addPreset(state, "2026-12-27", BEGINNER_STAPLE_PRESETS[5], undefined, { id: "s1" });
    const restored = parseCalorieTrackerState(JSON.stringify(state));
    expect(restored).toEqual(state);

    expect(parseCalorieTrackerState(null)).toEqual(createInitialCalorieTrackerState());
    expect(parseCalorieTrackerState("{not json")).toEqual(createInitialCalorieTrackerState());
    const messy = parseCalorieTrackerState(
      JSON.stringify({
        customCalorieGoal: 50,
        days: {
          "2026-12-27": [{ id: "ok", name: "Oats", calories: 160, slot: "brunch" }, { name: "no id" }],
          yesterday: [{ id: "z", name: "x", calories: 1 }],
        },
      })
    );
    expect(messy.customCalorieGoal).toBeNull();
    expect(messy.days["2026-12-27"]).toHaveLength(1);
    expect(messy.days["2026-12-27"][0].slot).toBe("snack");
    expect(messy.days.yesterday).toBeUndefined();
    expect(CALORIE_TRACKER_STORAGE_KEY).toBe("dp0_calorie_tracker_v1");
  });

  it("formats local date keys as YYYY-MM-DD", () => {
    expect(formatDateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});
