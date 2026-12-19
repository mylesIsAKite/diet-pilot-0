import { calculateMacroTargets } from "./mealGenerator";
import { PRO_MEAL_LIMIT } from "./tiers";
import type {
  Allergy,
  CookingSkill,
  DeliveryProvider,
  DietStyle,
  Goal,
  MacroTargets,
  Pace,
  TierId,
  UserProfile,
} from "./types";

export type TargetBodyLook =
  | "lean"
  | "athletic"
  | "muscular"
  | "power_strong"
  | "active_mobile"
  | "gentle_recovery";

export type WorkoutStyle =
  | "beginner_gym"
  | "home_calisthenics"
  | "strength_power"
  | "bodybuilding"
  | "low_impact_safe"
  | "stay_active";

export type ExperienceLevel = "brand_new" | "returning" | "consistent";
export type TrainingFrequency = 2 | 3 | 4 | 5 | 6;
export type SessionLength = 15 | 30 | 45 | 60;
export type HeightUnit = "imperial" | "metric";
export type WeightUnit = "lbs" | "kg";

export interface OnboardingAnswers {
  bodyLook: TargetBodyLook;
  workoutStyle: WorkoutStyle;
  experience: ExperienceLevel;
  beginnerMode: boolean;
  pace: Pace;
  trainingDaysPerWeek: TrainingFrequency;
  sessionMinutes: SessionLength;
  heightUnit: HeightUnit;
  heightFeet: number;
  heightInches: number;
  heightCm: number;
  weightUnit: WeightUnit;
  currentWeightLbs: number;
  goalWeightLbs: number;
  age: number;
  dietStyle: DietStyle;
  allergies: Allergy[];
  dislikes: string[];
  mealsPerWeek: number;
  weeklyBudgetUsd: number;
  budgetMode: boolean;
  includeWeeklyDessert: boolean;
  includeOnTheGoSnacks: boolean;
  preferredProvider: DeliveryProvider;
  cookingSkill: CookingSkill;
}

export interface TrajectoryPoint {
  week: number;
  label: string;
  weightLbs: number;
}

export interface WellnessProfile {
  bmi: number;
  bmiCategory: "Underweight" | "Balanced" | "Overweight" | "High BMI";
  heightCm: number;
  currentWeightLbs: number;
  goalWeightLbs: number;
  weeklyWeightDeltaLbs: number;
  projected12WeekWeightLbs: number;
  estimatedWeeksToGoal: number | null;
  trajectoryPoints: TrajectoryPoint[];
  macros: MacroTargets;
  recommendedTier: TierId;
  requiresBulkDeal: boolean;
  readinessScore: number;
  workoutSummary: string;
  paceRateLabel: string;
}

export interface QuizSection {
  id: "profile" | "training" | "nutrition" | "protocol";
  label: string;
  steps: number[];
}

export const QUIZ_SECTIONS: QuizSection[] = [
  { id: "profile", label: "01 PROFILE", steps: [0, 1, 2] },
  { id: "training", label: "02 BODY & TRAINING", steps: [3, 4, 5, 6] },
  { id: "nutrition", label: "03 NUTRITION & VOLUME", steps: [7, 8, 9, 10] },
  { id: "protocol", label: "04 YOUR PROTOCOL", steps: [11, 12] },
];

export const TOTAL_QUIZ_STEPS = 13;

export function feetInchesToCm(feet: number, inches: number): number {
  const totalInches = Math.max(48, Math.min(90, feet * 12 + inches));
  return Math.round(totalInches * 2.54);
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const clamped = Math.max(122, Math.min(229, cm));
  const totalInches = Math.round(clamped / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return { feet, inches };
}

export function lbsToKg(lbs: number): number {
  return Math.round(lbs * 0.45359237 * 10) / 10;
}

export function kgToLbs(kg: number): number {
  return Math.round(kg / 0.45359237);
}

export function createInitialOnboardingAnswers(
  profile: UserProfile
): OnboardingAnswers {
  const defaultBodyLook: TargetBodyLook =
    profile.goal === "weight_loss"
      ? "lean"
      : profile.goal === "muscle_gain"
      ? "muscular"
      : profile.goal === "powerlifting"
      ? "power_strong"
      : profile.goal === "frail_injured"
      ? "gentle_recovery"
      : profile.goal === "calisthenics"
      ? "athletic"
      : "active_mobile";

  const defaultWorkoutStyle: WorkoutStyle =
    profile.goal === "calisthenics"
      ? "home_calisthenics"
      : profile.goal === "powerlifting"
      ? "strength_power"
      : profile.goal === "frail_injured"
      ? "low_impact_safe"
      : profile.beginnerMode
      ? "beginner_gym"
      : "stay_active";

  const currentWeight = Math.max(100, Math.min(500, profile.weightLbs || 175));
  const goalWeight =
    profile.goal === "weight_loss"
      ? Math.max(105, currentWeight - 15)
      : profile.goal === "muscle_gain" || profile.goal === "powerlifting"
      ? Math.min(350, currentWeight + 10)
      : currentWeight;

  return {
    bodyLook: defaultBodyLook,
    workoutStyle: defaultWorkoutStyle,
    experience: "brand_new",
    beginnerMode: profile.beginnerMode,
    pace: profile.pace,
    trainingDaysPerWeek: 3,
    sessionMinutes: 30,
    heightUnit: "imperial",
    heightFeet: 5,
    heightInches: 10,
    heightCm: 178,
    weightUnit: "lbs",
    currentWeightLbs: currentWeight,
    goalWeightLbs: goalWeight,
    age: 26,
    dietStyle: profile.dietStyle,
    allergies: [...profile.allergies],
    dislikes: [...profile.dislikes],
    mealsPerWeek: profile.mealsPerWeek,
    weeklyBudgetUsd: profile.weeklyBudgetUsd,
    budgetMode: profile.budgetMode,
    includeWeeklyDessert: profile.includeWeeklyDessert,
    includeOnTheGoSnacks: profile.includeOnTheGoSnacks,
    preferredProvider: profile.preferredProvider,
    cookingSkill: profile.cookingSkill,
  };
}

export function mapOnboardingToProfile(
  current: UserProfile,
  answers: OnboardingAnswers
): UserProfile {
  let goal: Goal = "stay_active";

  if (
    answers.bodyLook === "gentle_recovery" ||
    answers.workoutStyle === "low_impact_safe"
  ) {
    goal = "frail_injured";
  } else if (answers.workoutStyle === "bodybuilding") {
    // Bodybuilding = hypertrophy split, symmetry & lean-mass focus
    goal = "muscle_gain";
  } else if (answers.bodyLook === "lean") {
    goal = "weight_loss";
  } else if (answers.bodyLook === "muscular") {
    goal = "muscle_gain";
  } else if (
    answers.bodyLook === "power_strong" ||
    answers.workoutStyle === "strength_power"
  ) {
    goal = "powerlifting";
  } else if (
    answers.workoutStyle === "home_calisthenics" ||
    answers.bodyLook === "athletic"
  ) {
    goal = "calisthenics";
  } else {
    goal = "stay_active";
  }

  return {
    ...current,
    weightLbs: Math.max(100, Math.min(500, Math.round(answers.currentWeightLbs))),
    goal,
    pace: answers.pace,
    dietStyle: answers.dietStyle,
    allergies: [...answers.allergies],
    dislikes: [...answers.dislikes],
    mealsPerWeek: Math.max(5, Math.min(21, Math.round(answers.mealsPerWeek))),
    weeklyBudgetUsd: Math.max(45, Math.min(300, Math.round(answers.weeklyBudgetUsd))),
    budgetMode: answers.budgetMode,
    includeWeeklyDessert: answers.includeWeeklyDessert,
    includeOnTheGoSnacks: answers.includeOnTheGoSnacks,
    preferredProvider: answers.preferredProvider,
    cookingSkill: answers.cookingSkill,
    beginnerMode: answers.beginnerMode,
  };
}

export function getWeeklyWeightDeltaLbs(
  goal: Goal,
  pace: Pace,
  currentWeightLbs: number,
  goalWeightLbs: number
): number {
  const diff = goalWeightLbs - currentWeightLbs;

  if (goal === "weight_loss" || diff < -2) {
    const magnitude = pace === "gentle" ? 0.5 : pace === "steady" ? 1.0 : 1.5;
    return -magnitude;
  }

  if (goal === "muscle_gain" || goal === "powerlifting" || diff > 2) {
    const magnitude = pace === "gentle" ? 0.25 : pace === "steady" ? 0.5 : 0.75;
    return magnitude;
  }

  return 0;
}

export function calculateWellnessProfile(
  answers: OnboardingAnswers,
  baseProfile: UserProfile
): WellnessProfile {
  const previewProfile = mapOnboardingToProfile(baseProfile, answers);
  const macros = calculateMacroTargets(previewProfile);

  const heightCm =
    answers.heightUnit === "metric"
      ? Math.max(122, Math.min(229, answers.heightCm))
      : feetInchesToCm(answers.heightFeet, answers.heightInches);

  const heightM = heightCm / 100;
  const weightKg = answers.currentWeightLbs * 0.45359237;
  const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;

  let bmiCategory: WellnessProfile["bmiCategory"] = "Balanced";
  if (bmi < 18.5) bmiCategory = "Underweight";
  else if (bmi < 25) bmiCategory = "Balanced";
  else if (bmi < 30) bmiCategory = "Overweight";
  else bmiCategory = "High BMI";

  const weeklyWeightDeltaLbs = getWeeklyWeightDeltaLbs(
    previewProfile.goal,
    answers.pace,
    answers.currentWeightLbs,
    answers.goalWeightLbs
  );

  const weekSteps = [0, 2, 4, 6, 8, 10, 12];
  const trajectoryPoints: TrajectoryPoint[] = weekSteps.map((week) => {
    const rawProjected = answers.currentWeightLbs + weeklyWeightDeltaLbs * week;
    let clamped = rawProjected;
    if (weeklyWeightDeltaLbs < 0) {
      clamped = Math.max(answers.goalWeightLbs, rawProjected);
    } else if (weeklyWeightDeltaLbs > 0) {
      clamped = Math.min(answers.goalWeightLbs, rawProjected);
    }
    return {
      week,
      label: week === 0 ? "NOW" : `WK ${week}`,
      weightLbs: Math.round(clamped * 10) / 10,
    };
  });

  const projected12WeekWeightLbs =
    trajectoryPoints[trajectoryPoints.length - 1].weightLbs;

  const remainingDelta = Math.abs(
    answers.goalWeightLbs - answers.currentWeightLbs
  );
  const estimatedWeeksToGoal =
    remainingDelta < 1 || weeklyWeightDeltaLbs === 0
      ? null
      : Math.max(1, Math.ceil(remainingDelta / Math.abs(weeklyWeightDeltaLbs)));

  const requiresBulkDeal = answers.mealsPerWeek > PRO_MEAL_LIMIT;
  const recommendedTier: TierId = requiresBulkDeal ? "bulk" : "pro";

  let readinessScore = 82;
  if (answers.budgetMode) readinessScore += 6;
  if (answers.beginnerMode) readinessScore += 5;
  if (answers.pace === "steady") readinessScore += 5;
  else if (answers.pace === "gentle") readinessScore += 4;
  else readinessScore += 2;
  readinessScore = Math.min(98, readinessScore);

  const styleLabels: Record<WorkoutStyle, string> = {
    beginner_gym: "Beginner Gym",
    home_calisthenics: "Home Calisthenics",
    strength_power: "Strength / Powerlifting",
    bodybuilding: "Bodybuilding",
    low_impact_safe: "Low-Impact / Recovery",
    stay_active: "Stay Active",
  };

  const workoutSummary = `${answers.trainingDaysPerWeek}×/wk · ${answers.sessionMinutes} min · ${styleLabels[answers.workoutStyle]}${answers.beginnerMode ? " · Beginner" : ""}`;

  const paceRateLabel =
    weeklyWeightDeltaLbs === 0
      ? "Body recomposition & maintenance"
      : `${weeklyWeightDeltaLbs > 0 ? "+" : ""}${weeklyWeightDeltaLbs.toFixed(2).replace(/\.00$/, "")} lb / week`;

  return {
    bmi,
    bmiCategory,
    heightCm,
    currentWeightLbs: answers.currentWeightLbs,
    goalWeightLbs: answers.goalWeightLbs,
    weeklyWeightDeltaLbs,
    projected12WeekWeightLbs,
    estimatedWeeksToGoal,
    trajectoryPoints,
    macros,
    recommendedTier,
    requiresBulkDeal,
    readinessScore,
    workoutSummary,
    paceRateLabel,
  };
}

export function getSectionProgress(stepIndex: number): {
  sectionIndex: number;
  sectionFillRatios: number[];
} {
  let activeSectionIndex = 0;
  const ratios = QUIZ_SECTIONS.map((sec, idx) => {
    const first = sec.steps[0];
    const last = sec.steps[sec.steps.length - 1];
    if (stepIndex > last) return 1;
    if (stepIndex < first) return 0;
    activeSectionIndex = idx;
    const pos = stepIndex - first + 1;
    return pos / sec.steps.length;
  });
  return { sectionIndex: activeSectionIndex, sectionFillRatios: ratios };
}
