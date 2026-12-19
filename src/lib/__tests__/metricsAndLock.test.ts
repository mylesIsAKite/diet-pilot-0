import { describe, expect, it } from "vitest";
import {
  applyDraftsToAnswers,
  draftsFromAnswers,
  getMetricRule,
  sanitizeMetricInput,
  validateBodyMetrics,
  validateMetric,
  type MetricDrafts,
} from "../bodyMetrics";
import { createInitialOnboardingAnswers } from "../onboarding";
import {
  canModifyPlan,
  createUnlockedPlanState,
  lockPlan,
  parsePlanLockState,
  unlockPlan,
} from "../planLock";
import { generateWeeklyPlan } from "../mealGenerator";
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

const LBS_IMPERIAL = { heightUnit: "imperial" as const, weightUnit: "lbs" as const };

describe("Body Metrics typed input parsing & validation", () => {
  it("strips non-digits and keeps blanks editable (no snap-back)", () => {
    expect(sanitizeMetricInput("", false)).toBe("");
    expect(sanitizeMetricInput("1a7b5", false)).toBe("175");
    expect(sanitizeMetricInput("5", false)).toBe("5");
    expect(sanitizeMetricInput("72.5", true)).toBe("72.5");
    expect(sanitizeMetricInput("72.5.9", true)).toBe("72.5");
    expect(sanitizeMetricInput("72.55", true)).toBe("72.5");
  });

  it("flags blank values as required", () => {
    const rule = getMetricRule("currentWeight", LBS_IMPERIAL);
    const blank = validateMetric("", rule);
    expect(blank.valid).toBe(false);
    expect(blank.message).toMatch(/type a number/i);
  });

  it("accepts valid numeric strings and rejects out-of-range values", () => {
    const weight = getMetricRule("currentWeight", LBS_IMPERIAL);
    expect(validateMetric("182", weight).valid).toBe(true);
    expect(validateMetric("182.5", weight).valid).toBe(true);
    expect(validateMetric("100", weight).valid).toBe(true);
    expect(validateMetric("500", weight).valid).toBe(true);
    expect(validateMetric("99", weight).valid).toBe(false);
    expect(validateMetric("501", weight).valid).toBe(false);
    expect(validateMetric("501", weight).message).toMatch(/100–500/);

    const inches = getMetricRule("heightInches", LBS_IMPERIAL);
    expect(validateMetric("0", inches).valid).toBe(true);
    expect(validateMetric("12", inches).valid).toBe(false);

    const age = getMetricRule("age", LBS_IMPERIAL);
    expect(validateMetric("27", age).valid).toBe(true);
    expect(validateMetric("12", age).valid).toBe(false);

    const kg = getMetricRule("goalWeight", { heightUnit: "metric", weightUnit: "kg" });
    expect(validateMetric("80", kg).valid).toBe(true);
    expect(validateMetric("45", kg).valid).toBe(true);
    expect(validateMetric("227", kg).valid).toBe(true);
    expect(validateMetric("44", kg).valid).toBe(false);
    expect(validateMetric("228", kg).valid).toBe(false);
  });

  it("validates the whole Body Metrics step and applies typed drafts", () => {
    const answers = createInitialOnboardingAnswers(PROFILE);
    const drafts: MetricDrafts = {
      ...draftsFromAnswers(answers),
      heightFeet: "6",
      heightInches: "1",
      currentWeight: "190",
      goalWeight: "",
      age: "29",
    };
    const invalid = validateBodyMetrics(drafts, LBS_IMPERIAL);
    expect(invalid.valid).toBe(false);
    expect(invalid.messages.some((m) => m.startsWith("Goal weight"))).toBe(true);

    const fixed = { ...drafts, goalWeight: "180" };
    expect(validateBodyMetrics(fixed, LBS_IMPERIAL).valid).toBe(true);

    const applied = applyDraftsToAnswers(answers, fixed);
    expect(applied.heightFeet).toBe(6);
    expect(applied.heightInches).toBe(1);
    expect(applied.heightCm).toBe(185);
    expect(applied.currentWeightLbs).toBe(190);
    expect(applied.goalWeightLbs).toBe(180);
    expect(applied.age).toBe(29);
  });
});

describe("Lock Plan state logic", () => {
  it("starts unlocked and allows shuffle, rotate, and slot swaps", () => {
    const state = createUnlockedPlanState();
    expect(state.locked).toBe(false);
    expect(canModifyPlan(state)).toBe(true);
  });

  it("locking freezes the snapshot and blocks modifications until unlocked", () => {
    const plan = generateWeeklyPlan(PROFILE, 2);
    const locked = lockPlan(createUnlockedPlanState(), {
      plan,
      rotationOffset: 2,
      slots: { protein: 1, veggie: 2, carb: 0, sauce: 3, format: 1 },
      now: new Date("2026-12-19T21:00:00.000Z"),
    });
    expect(locked.locked).toBe(true);
    expect(locked.lockedAtIso).toBe("2026-12-19T21:00:00.000Z");
    expect(locked.plan).toBe(plan);
    expect(locked.rotationOffset).toBe(2);
    expect(locked.slots.sauce).toBe(3);
    expect(canModifyPlan(locked)).toBe(false);

    const unlocked = unlockPlan(locked);
    expect(unlocked.locked).toBe(false);
    expect(unlocked.plan).toBeNull();
    expect(canModifyPlan(unlocked)).toBe(true);
  });

  it("restores a persisted locked plan from localStorage JSON and ignores corrupt data", () => {
    const plan = generateWeeklyPlan(PROFILE, 0);
    const locked = lockPlan(createUnlockedPlanState(), {
      plan,
      rotationOffset: 0,
      slots: { protein: 0, veggie: 0, carb: 0, sauce: 0, format: 0 },
    });
    const restored = parsePlanLockState(JSON.stringify(locked));
    expect(restored.locked).toBe(true);
    expect(restored.plan?.meals.length).toBe(plan.meals.length);
    expect(canModifyPlan(restored)).toBe(false);

    expect(parsePlanLockState("{not json").locked).toBe(false);
    expect(parsePlanLockState(null).locked).toBe(false);
  });
});
