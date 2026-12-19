import { describe, expect, it } from "vitest";
import {
  calculateWellnessProfile,
  cmToFeetInches,
  createInitialOnboardingAnswers,
  feetInchesToCm,
  getSectionProgress,
  kgToLbs,
  lbsToKg,
  mapOnboardingToProfile,
  TOTAL_QUIZ_STEPS,
} from "../onboarding";
import { PRO_MEAL_LIMIT } from "../tiers";
import type { UserProfile } from "../types";

const BASE_PROFILE: UserProfile = {
  weightLbs: 185,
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

describe("Onboarding quiz unit conversions & progress", () => {
  it("converts imperial/metric height and lbs/kg accurately", () => {
    expect(feetInchesToCm(5, 10)).toBe(178);
    expect(cmToFeetInches(178)).toEqual({ feet: 5, inches: 10 });
    expect(lbsToKg(220)).toBeCloseTo(99.8, 1);
    expect(kgToLbs(100)).toBe(220);
  });

  it("tracks 4-section segmented progress bar from step 0 through final step", () => {
    const start = getSectionProgress(0);
    expect(start.sectionIndex).toBe(0);
    expect(start.sectionFillRatios[0]).toBeCloseTo(1 / 3, 2);
    expect(start.sectionFillRatios[1]).toBe(0);

    const end = getSectionProgress(TOTAL_QUIZ_STEPS - 1);
    expect(end.sectionIndex).toBe(3);
    expect(end.sectionFillRatios).toEqual([1, 1, 1, 1]);
  });
});

describe("Onboarding profile mapping & 12-week wellness projection", () => {
  it("maps body look, workout style, Beginner toggle, Instacart/DoorDash, and dessert/snack toggles", () => {
    const initial = createInitialOnboardingAnswers(BASE_PROFILE);
    const mapped = mapOnboardingToProfile(BASE_PROFILE, {
      ...initial,
      bodyLook: "lean",
      workoutStyle: "beginner_gym",
      beginnerMode: false,
      pace: "aggressive",
      dietStyle: "keto",
      allergies: ["dairy", "nuts"],
      dislikes: ["broccoli"],
      mealsPerWeek: 18,
      weeklyBudgetUsd: 130,
      budgetMode: false,
      includeWeeklyDessert: false,
      includeOnTheGoSnacks: false,
      preferredProvider: "doordash",
      cookingSkill: "under_15",
      currentWeightLbs: 210,
      goalWeightLbs: 185,
    });

    expect(mapped.goal).toBe("weight_loss");
    expect(mapped.pace).toBe("aggressive");
    expect(mapped.beginnerMode).toBe(false);
    expect(mapped.dietStyle).toBe("keto");
    expect(mapped.allergies).toEqual(["dairy", "nuts"]);
    expect(mapped.dislikes).toEqual(["broccoli"]);
    expect(mapped.mealsPerWeek).toBe(18);
    expect(mapped.weeklyBudgetUsd).toBe(130);
    expect(mapped.budgetMode).toBe(false);
    expect(mapped.includeWeeklyDessert).toBe(false);
    expect(mapped.includeOnTheGoSnacks).toBe(false);
    expect(mapped.preferredProvider).toBe("doordash");
    expect(mapped.cookingSkill).toBe("under_15");
    expect(mapped.weightLbs).toBe(210);
  });

  it("projects 12-week trajectory, BMI, daily macros, and 15-meal Pro vs Bulk Deal cutoff", () => {
    const baseAnswers = createInitialOnboardingAnswers(BASE_PROFILE);

    const cutWellness = calculateWellnessProfile(
      {
        ...baseAnswers,
        bodyLook: "lean",
        pace: "steady",
        currentWeightLbs: 200,
        goalWeightLbs: 180,
        mealsPerWeek: PRO_MEAL_LIMIT,
      },
      BASE_PROFILE
    );

    expect(cutWellness.trajectoryPoints).toHaveLength(7);
    expect(cutWellness.trajectoryPoints[0].weightLbs).toBe(200);
    expect(cutWellness.projected12WeekWeightLbs).toBe(188);
    expect(cutWellness.weeklyWeightDeltaLbs).toBe(-1);
    expect(cutWellness.estimatedWeeksToGoal).toBe(20);
    expect(cutWellness.requiresBulkDeal).toBe(false);
    expect(cutWellness.recommendedTier).toBe("pro");
    expect(cutWellness.macros.dailyCalories).toBeGreaterThan(1500);

    const bulkWellness = calculateWellnessProfile(
      {
        ...baseAnswers,
        bodyLook: "muscular",
        pace: "steady",
        currentWeightLbs: 165,
        goalWeightLbs: 180,
        mealsPerWeek: PRO_MEAL_LIMIT + 3,
      },
      BASE_PROFILE
    );

    expect(bulkWellness.weeklyWeightDeltaLbs).toBe(0.5);
    expect(bulkWellness.projected12WeekWeightLbs).toBe(171);
    expect(bulkWellness.requiresBulkDeal).toBe(true);
    expect(bulkWellness.recommendedTier).toBe("bulk");
  });

  it("maps the Bodybuilding workout style to a muscle-gain hypertrophy profile", () => {
    const baseAnswers = createInitialOnboardingAnswers(BASE_PROFILE);
    const answers = {
      ...baseAnswers,
      bodyLook: "athletic" as const,
      workoutStyle: "bodybuilding" as const,
      beginnerMode: false,
      pace: "steady" as const,
      currentWeightLbs: 180,
      goalWeightLbs: 190,
    };
    const mapped = mapOnboardingToProfile({ ...BASE_PROFILE, goal: "stay_active" }, answers);
    expect(mapped.goal).toBe("muscle_gain");

    const wellness = calculateWellnessProfile(answers, BASE_PROFILE);
    expect(wellness.workoutSummary).toContain("Bodybuilding");
    expect(wellness.weeklyWeightDeltaLbs).toBeGreaterThan(0);
    // Hypertrophy surplus: calories above maintenance, high protein (~1g per lb)
    const maintenance = calculateWellnessProfile(
      { ...answers, workoutStyle: "stay_active", bodyLook: "active_mobile" },
      BASE_PROFILE
    );
    expect(wellness.macros.dailyCalories).toBeGreaterThan(maintenance.macros.dailyCalories);
    expect(wellness.macros.dailyProteinG).toBeGreaterThanOrEqual(180);
  });
});
