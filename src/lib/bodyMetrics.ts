import {
  cmToFeetInches,
  feetInchesToCm,
  kgToLbs,
  lbsToKg,
  type HeightUnit,
  type OnboardingAnswers,
  type WeightUnit,
} from "./onboarding";

/**
 * Body Metrics step — direct typing only.
 * Drafts are kept as raw strings so users can clear a field and retype
 * without the value snapping back or fighting the cursor. Validation only
 * gates CONTINUE.
 */

export type MetricField =
  | "heightFeet"
  | "heightInches"
  | "heightCm"
  | "currentWeight"
  | "goalWeight"
  | "age";

export type MetricDrafts = Record<MetricField, string>;

export interface MetricRule {
  label: string;
  min: number;
  max: number;
  allowDecimal: boolean;
}

export function getMetricRule(
  field: MetricField,
  units: { heightUnit: HeightUnit; weightUnit: WeightUnit }
): MetricRule {
  switch (field) {
    case "heightFeet":
      return { label: "Feet", min: 4, max: 7, allowDecimal: false };
    case "heightInches":
      return { label: "Inches", min: 0, max: 11, allowDecimal: false };
    case "heightCm":
      return { label: "Height (cm)", min: 122, max: 229, allowDecimal: true };
    case "currentWeight":
    case "goalWeight": {
      const label = field === "currentWeight" ? "Current weight" : "Goal weight";
      return units.weightUnit === "kg"
        ? { label: `${label} (kg)`, min: 45, max: 227, allowDecimal: true }
        : { label: `${label} (lbs)`, min: 100, max: 500, allowDecimal: true };
    }
    case "age":
      return { label: "Age", min: 16, max: 95, allowDecimal: false };
  }
}

/** Keep digits (and at most one decimal point when allowed); drop everything else. */
export function sanitizeMetricInput(raw: string, allowDecimal: boolean): string {
  let cleaned = raw.replace(allowDecimal ? /[^0-9.]/g : /[^0-9]/g, "");
  if (allowDecimal) {
    const firstDot = cleaned.indexOf(".");
    if (firstDot !== -1) {
      cleaned =
        cleaned.slice(0, firstDot + 1) +
        cleaned.slice(firstDot + 1).replace(/\./g, "");
    }
    // Limit to one decimal place for natural typing.
    const dot = cleaned.indexOf(".");
    if (dot !== -1 && cleaned.length > dot + 2) {
      cleaned = cleaned.slice(0, dot + 2);
    }
  }
  // Avoid runaway strings.
  return cleaned.slice(0, 6);
}

export function parseMetricValue(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed === ".") return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

export interface MetricCheck {
  valid: boolean;
  value: number | null;
  message: string | null;
}

export function validateMetric(raw: string, rule: MetricRule): MetricCheck {
  const value = parseMetricValue(raw);
  if (value === null) {
    return { valid: false, value: null, message: `${rule.label}: type a number.` };
  }
  if (value < rule.min || value > rule.max) {
    return {
      valid: false,
      value,
      message: `${rule.label}: enter ${rule.min}–${rule.max}.`,
    };
  }
  return { valid: true, value, message: null };
}

export function getVisibleMetricFields(
  units: { heightUnit: HeightUnit }
): MetricField[] {
  const height: MetricField[] =
    units.heightUnit === "metric" ? ["heightCm"] : ["heightFeet", "heightInches"];
  return [...height, "currentWeight", "goalWeight", "age"];
}

export interface BodyMetricsValidation {
  valid: boolean;
  checks: Partial<Record<MetricField, MetricCheck>>;
  messages: string[];
}

export function validateBodyMetrics(
  drafts: MetricDrafts,
  units: { heightUnit: HeightUnit; weightUnit: WeightUnit }
): BodyMetricsValidation {
  const checks: Partial<Record<MetricField, MetricCheck>> = {};
  const messages: string[] = [];
  for (const field of getVisibleMetricFields(units)) {
    const check = validateMetric(drafts[field], getMetricRule(field, units));
    checks[field] = check;
    if (!check.valid && check.message) messages.push(check.message);
  }
  return { valid: messages.length === 0, checks, messages };
}

function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10);
}

export function draftsFromAnswers(answers: OnboardingAnswers): MetricDrafts {
  return {
    heightFeet: String(answers.heightFeet),
    heightInches: String(answers.heightInches),
    heightCm: String(answers.heightCm),
    currentWeight:
      answers.weightUnit === "kg"
        ? formatNumber(lbsToKg(answers.currentWeightLbs))
        : String(Math.round(answers.currentWeightLbs)),
    goalWeight:
      answers.weightUnit === "kg"
        ? formatNumber(lbsToKg(answers.goalWeightLbs))
        : String(Math.round(answers.goalWeightLbs)),
    age: String(answers.age),
  };
}

/** Apply validated drafts to the answers (call only when validation passes). */
export function applyDraftsToAnswers(
  answers: OnboardingAnswers,
  drafts: MetricDrafts
): OnboardingAnswers {
  const next = { ...answers };

  if (answers.heightUnit === "metric") {
    const cm = parseMetricValue(drafts.heightCm);
    if (cm !== null) {
      next.heightCm = Math.round(cm);
      const conv = cmToFeetInches(next.heightCm);
      next.heightFeet = conv.feet;
      next.heightInches = conv.inches;
    }
  } else {
    const ft = parseMetricValue(drafts.heightFeet);
    const inch = parseMetricValue(drafts.heightInches);
    if (ft !== null) next.heightFeet = Math.round(ft);
    if (inch !== null) next.heightInches = Math.round(inch);
    next.heightCm = feetInchesToCm(next.heightFeet, next.heightInches);
  }

  const current = parseMetricValue(drafts.currentWeight);
  if (current !== null) {
    next.currentWeightLbs =
      answers.weightUnit === "kg" ? kgToLbs(current) : Math.round(current);
  }
  const goal = parseMetricValue(drafts.goalWeight);
  if (goal !== null) {
    next.goalWeightLbs =
      answers.weightUnit === "kg" ? kgToLbs(goal) : Math.round(goal);
  }
  const age = parseMetricValue(drafts.age);
  if (age !== null) next.age = Math.round(age);

  return next;
}
