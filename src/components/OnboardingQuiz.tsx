import {
  ArrowRight,
  Check,
  ChevronLeft,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  calculateWellnessProfile,
  cmToFeetInches,
  createInitialOnboardingAnswers,
  feetInchesToCm,
  getSectionProgress,

  lbsToKg,
  mapOnboardingToProfile,
  QUIZ_SECTIONS,
  TOTAL_QUIZ_STEPS,
  type ExperienceLevel,
  type OnboardingAnswers,
  type SessionLength,
  type TargetBodyLook,
  type TrainingFrequency,
  type WellnessProfile,
  type WorkoutStyle,
} from "../lib/onboarding";
import { PRO_MEAL_LIMIT } from "../lib/tiers";
import {
  applyDraftsToAnswers,
  draftsFromAnswers,
  getMetricRule,
  sanitizeMetricInput,
  validateBodyMetrics,
  type MetricDrafts,
  type MetricField,
} from "../lib/bodyMetrics";
import type {
  Allergy,
  CookingSkill,
  DeliveryProvider,
  DietStyle,
  Pace,
  UserProfile,
} from "../lib/types";
import { BodyLookIcon, DietStyleIcon, WorkoutStyleIcon } from "./QuizIcons";

interface OnboardingQuizProps {
  profile: UserProfile;
  onAdoptPlan: (
    nextProfile: UserProfile,
    answers: OnboardingAnswers,
    wellness: WellnessProfile
  ) => void;
  onSkipToDashboard: () => void;
}

const BODY_LOOK_OPTIONS: {
  id: TargetBodyLook;
  title: string;
  subtitle: string;
}[] = [
  {
    id: "lean",
    title: "Lean",
    subtitle: "Drop body fat while protecting muscle & daily energy.",
  },
  {
    id: "athletic",
    title: "Athletic",
    subtitle: "Balanced performance fuel for speed, stamina & definition.",
  },
  {
    id: "muscular",
    title: "Muscular",
    subtitle: "High-protein surplus engineered for clean hypertrophy.",
  },
  {
    id: "power_strong",
    title: "Strong / Power",
    subtitle: "Heavy-lift calorie support for peak compound strength.",
  },
  {
    id: "active_mobile",
    title: "Active & Mobile",
    subtitle: "Sustainable everyday fuel without extreme dieting.",
  },
  {
    id: "gentle_recovery",
    title: "Gentle / Recovery",
    subtitle: "Joint-friendly nourishment for rehab, fatigue, or starting slow.",
  },
];

const WORKOUT_STYLE_OPTIONS: {
  id: WorkoutStyle;
  title: string;
  subtitle: string;
  tag: string;
}[] = [
  {
    id: "beginner_gym",
    title: "Beginner Gym",
    subtitle: "Guided machines & low-attention stations — zero intimidation.",
    tag: "BEGINNER-FRIENDLY",
  },
  {
    id: "home_calisthenics",
    title: "Home Calisthenics",
    subtitle: "Bodyweight progressions from your floor, zero equipment stress.",
    tag: "ANYWHERE",
  },
  {
    id: "strength_power",
    title: "Strength / Powerlifting",
    subtitle: "Structured barbell & dumbbell progression for max output.",
    tag: "COMPOUND",
  },
  {
    id: "bodybuilding",
    title: "Bodybuilding",
    subtitle: "Hypertrophy split, symmetry & lean mass focus.",
    tag: "HYPERTROPHY",
  },
  {
    id: "low_impact_safe",
    title: "Low-Impact / Injury-Safe",
    subtitle: "Joint-safe movements tailored for mobility, pain, or disability.",
    tag: "JOINT-SAFE",
  },
  {
    id: "stay_active",
    title: "Stay Active",
    subtitle: "Simple daily movement, walks & light resistance on autopilot.",
    tag: "CONSISTENT",
  },
];

const EXPERIENCE_OPTIONS: {
  id: ExperienceLevel;
  title: string;
  subtitle: string;
}[] = [
  {
    id: "brand_new",
    title: "Brand New",
    subtitle: "Never followed a structured macro or gym plan before.",
  },
  {
    id: "returning",
    title: "Getting Back Into It",
    subtitle: "Trained before, fell off, and want structure without burnout.",
  },
  {
    id: "consistent",
    title: "Already Consistent",
    subtitle: "Training regularly — ready to automate groceries & macros.",
  },
];

const PACE_OPTIONS: {
  id: Pace;
  title: string;
  rate: string;
  delta: string;
  subtitle: string;
}[] = [
  {
    id: "gentle",
    title: "Gentle",
    rate: "~0.5 lb / week",
    delta: "±220 kcal/day",
    subtitle: "Zero overwhelm. Ideal for beginners or high-stress weeks.",
  },
  {
    id: "steady",
    title: "Steady",
    rate: "~1.0 lb / week",
    delta: "±400 kcal/day",
    subtitle: "Recommended default — proven weekly results you can keep.",
  },
  {
    id: "aggressive",
    title: "Aggressive",
    rate: "~1.5 lb / week",
    delta: "±580 kcal/day",
    subtitle: "Focused push with tight macro discipline and higher volume.",
  },
];

const DIET_STYLE_OPTIONS: {
  id: DietStyle;
  title: string;
  subtitle: string;
}[] = [
  { id: "high_protein", title: "High-Protein", subtitle: "1g/lb protein focus for muscle & satiety." },
  { id: "standard", title: "Standard", subtitle: "Balanced whole-food proteins, veggies & carbs." },
  { id: "keto", title: "Keto", subtitle: "Low-carb (~35g/day) with cauliflower rice swaps." },
  { id: "vegetarian", title: "Vegetarian", subtitle: "Plant + dairy/egg high-protein rotations." },
  { id: "vegan", title: "Vegan", subtitle: "100% plant-based macro-matched meals." },
  { id: "pescatarian", title: "Pescatarian", subtitle: "Fish, seafood & plant-forward combinations." },
  { id: "halal", title: "Halal", subtitle: "Halal-compatible protein & sauce filters." },
  { id: "kosher", title: "Kosher", subtitle: "Kosher-compatible ingredient filtering." },
];

const ALLERGY_OPTIONS: { id: Allergy; label: string }[] = [
  { id: "dairy", label: "Dairy" },
  { id: "gluten", label: "Gluten" },
  { id: "nuts", label: "Nuts" },
  { id: "shellfish", label: "Shellfish" },
  { id: "soy", label: "Soy" },
];

const COMMON_DISLIKES = [
  "Broccoli",
  "Mushrooms",
  "Carrots",
  "Onions",
  "Spinach",
  "Bell Peppers",
  "Tofu",
  "Fish",
];

const COOKING_OPTIONS: {
  id: CookingSkill;
  title: string;
  subtitle: string;
  badge: string;
}[] = [
  {
    id: "no_cook",
    title: "No-Cook / Microwave",
    subtitle: "Zero stove time — pre-cooked proteins & instant bowls.",
    badge: "5 MIN",
  },
  {
    id: "under_15",
    title: "Under 15 Minutes",
    subtitle: "Fast pan-sear or assembly meals for busy schedules.",
    badge: "15 MIN",
  },
  {
    id: "under_30",
    title: "Under 30 Minutes",
    subtitle: "Simple sheet-pan & skillet meals with crisp flavor.",
    badge: "30 MIN",
  },
  {
    id: "batch_prep",
    title: "Batch Meal Prep",
    subtitle: "Cook once or twice a week, grab & reheat on autopilot.",
    badge: "BATCH",
  },
];

const LOADER_TASKS = [
  "Calculating personalized daily macro & calorie targets",
  "Filtering 1,920+ Eating System slot combinations",
  "Configuring automatic weekly Instacart & DoorDash basket",
  "Calibrating beginner-safe muscle map & form cues",
];

function TrajectoryChart({
  points,
  weightUnit,
}: {
  points: WellnessProfile["trajectoryPoints"];
  weightUnit: "lbs" | "kg";
}) {
  const width = 520;
  const height = 190;
  const padX = 36;
  const padTop = 26;
  const padBottom = 34;

  const weights = points.map((p) => p.weightLbs);
  const minW = Math.min(...weights);
  const maxW = Math.max(...weights);
  const span = Math.max(4, maxW - minW);
  const yMin = minW - span * 0.2;
  const yMax = maxW + span * 0.2;

  const coords = points.map((p, idx) => {
    const x = padX + (idx / Math.max(1, points.length - 1)) * (width - padX * 2);
    const ratio = (p.weightLbs - yMin) / Math.max(0.1, yMax - yMin);
    const y = height - padBottom - ratio * (height - padTop - padBottom);
    const displayVal =
      weightUnit === "kg" ? `${lbsToKg(p.weightLbs)}kg` : `${p.weightLbs}lb`;
    return { ...p, x, y, displayVal };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(
    height - padBottom
  ).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padBottom).toFixed(1)} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="quiz-chart-svg"
      role="img"
      aria-label="Projected 12-week progress chart"
    >
      <defs>
        <linearGradient id="dp0-chart-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.01" />
        </linearGradient>
      </defs>

      {[0, 0.33, 0.66, 1].map((t) => {
        const y = padTop + t * (height - padTop - padBottom);
        return (
          <line
            key={t}
            x1={padX}
            y1={y}
            x2={width - padX}
            y2={y}
            stroke="#E0E0E0"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
        );
      })}

      <path d={areaPath} fill="url(#dp0-chart-fill)" />
      <path
        d={linePath}
        fill="none"
        stroke="#000000"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {coords.map((c, i) => {
        const isEndpoint = i === 0 || i === coords.length - 1;
        const showLabel = i === 0 || i === 2 || i === 4 || i === coords.length - 1;
        return (
          <g key={c.week}>
            <circle
              cx={c.x}
              cy={c.y}
              r={isEndpoint ? 5 : 3}
              fill={isEndpoint ? "#000000" : "#FFFFFF"}
              stroke="#000000"
              strokeWidth="1.8"
            />
            {isEndpoint && (
              <text
                x={c.x}
                y={c.y - 11}
                textAnchor={i === 0 ? "start" : "end"}
                fill="#000000"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="600"
              >
                {c.displayVal}
              </text>
            )}
            {showLabel && (
              <text
                x={c.x}
                y={height - 10}
                textAnchor="middle"
                fill="#3A3A3A"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {c.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function OnboardingQuiz({
  profile,
  onAdoptPlan,
  onSkipToDashboard,
}: OnboardingQuizProps) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<OnboardingAnswers>(() =>
    createInitialOnboardingAnswers(profile)
  );
  const [customDislike, setCustomDislike] = useState("");
  const [metricDrafts, setMetricDrafts] = useState<MetricDrafts>(() =>
    draftsFromAnswers(createInitialOnboardingAnswers(profile))
  );
  const [metricsAttempted, setMetricsAttempted] = useState(false);
  const [loaderPct, setLoaderPct] = useState(0);

  const autoAdvanceTimer = useRef<number | null>(null);
  const hasAdoptedRef = useRef(false);

  const wellness = useMemo(
    () => calculateWellnessProfile(answers, profile),
    [answers, profile]
  );

  // Refresh typed drafts from committed answers each time the Body Metrics step opens
  // (e.g. after picking a target look that pre-fills a goal weight).
  useEffect(() => {
    if (step === 6) {
      setMetricDrafts(draftsFromAnswers(answers));
      setMetricsAttempted(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const mappedProfile = useMemo(
    () => mapOnboardingToProfile(profile, answers),
    [profile, answers]
  );

  const { sectionIndex, sectionFillRatios } = useMemo(
    () => getSectionProgress(step),
    [step]
  );

  useEffect(() => {
    return () => {
      if (autoAdvanceTimer.current !== null) {
        window.clearTimeout(autoAdvanceTimer.current);
      }
    };
  }, []);

  // 0-100% Protocol Calibration Loader on final step (index 12)
  useEffect(() => {
    if (step !== 12) {
      setLoaderPct(0);
      hasAdoptedRef.current = false;
      return;
    }

    const start = performance.now();
    const durationMs = 2100;
    const interval = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      setLoaderPct(pct);
      if (pct >= 100) {
        window.clearInterval(interval);
        if (!hasAdoptedRef.current) {
          hasAdoptedRef.current = true;
          window.setTimeout(() => {
            onAdoptPlan(mappedProfile, answers, wellness);
          }, 260);
        }
      }
    }, 35);

    return () => window.clearInterval(interval);
  }, [step, mappedProfile, answers, wellness, onAdoptPlan]);

  const metricsValidation = validateBodyMetrics(metricDrafts, {
    heightUnit: answers.heightUnit,
    weightUnit: answers.weightUnit,
  });

  const goNext = () => {
    if (step === 6) {
      if (!metricsValidation.valid) {
        setMetricsAttempted(true);
        return;
      }
      setAnswers((prev) => applyDraftsToAnswers(prev, metricDrafts));
      setMetricsAttempted(false);
    }
    if (autoAdvanceTimer.current !== null) {
      window.clearTimeout(autoAdvanceTimer.current);
      autoAdvanceTimer.current = null;
    }
    setStep((s) => Math.min(TOTAL_QUIZ_STEPS - 1, s + 1));
  };

  const goBack = () => {
    if (autoAdvanceTimer.current !== null) {
      window.clearTimeout(autoAdvanceTimer.current);
      autoAdvanceTimer.current = null;
    }
    setStep((s) => Math.max(0, s - 1));
  };

  const scheduleAutoAdvance = () => {
    if (autoAdvanceTimer.current !== null) {
      window.clearTimeout(autoAdvanceTimer.current);
    }
    autoAdvanceTimer.current = window.setTimeout(() => {
      setStep((s) => Math.min(TOTAL_QUIZ_STEPS - 1, s + 1));
      autoAdvanceTimer.current = null;
    }, 210);
  };

  const update = <K extends keyof OnboardingAnswers>(
    key: K,
    value: OnboardingAnswers[K]
  ) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  };

  const toggleAllergy = (allergy: Allergy) => {
    setAnswers((prev) => ({
      ...prev,
      allergies: prev.allergies.includes(allergy)
        ? prev.allergies.filter((a) => a !== allergy)
        : [...prev.allergies, allergy],
    }));
  };

  const toggleDislike = (item: string) => {
    const normalized = item.toLowerCase();
    setAnswers((prev) => {
      const exists = prev.dislikes.some((d) => d.toLowerCase() === normalized);
      return {
        ...prev,
        dislikes: exists
          ? prev.dislikes.filter((d) => d.toLowerCase() !== normalized)
          : [...prev.dislikes, normalized],
      };
    });
  };

  const addCustomDislike = () => {
    const trimmed = customDislike.trim().toLowerCase();
    if (!trimmed) return;
    if (!answers.dislikes.includes(trimmed)) {
      setAnswers((prev) => ({
        ...prev,
        dislikes: [...prev.dislikes, trimmed],
      }));
    }
    setCustomDislike("");
  };

  const handleMetricChange = (field: MetricField, raw: string) => {
    const rule = getMetricRule(field, {
      heightUnit: answers.heightUnit,
      weightUnit: answers.weightUnit,
    });
    const cleaned = sanitizeMetricInput(raw, rule.allowDecimal);
    setMetricDrafts((prev) => ({ ...prev, [field]: cleaned }));
  };

  const switchHeightUnit = (unit: "imperial" | "metric") => {
    if (unit === answers.heightUnit) return;
    const committed = applyDraftsToAnswers(answers, metricDrafts);
    let next: OnboardingAnswers;
    if (unit === "metric") {
      next = {
        ...committed,
        heightUnit: "metric",
        heightCm: feetInchesToCm(committed.heightFeet, committed.heightInches),
      };
    } else {
      const conv = cmToFeetInches(committed.heightCm);
      next = {
        ...committed,
        heightUnit: "imperial",
        heightFeet: conv.feet,
        heightInches: conv.inches,
      };
    }
    setAnswers(next);
    setMetricDrafts(draftsFromAnswers(next));
  };

  const switchWeightUnit = (unit: "lbs" | "kg") => {
    if (unit === answers.weightUnit) return;
    const committed = applyDraftsToAnswers(answers, metricDrafts);
    const next: OnboardingAnswers = { ...committed, weightUnit: unit };
    setAnswers(next);
    setMetricDrafts(draftsFromAnswers(next));
  };

  const metricInputProps = (field: MetricField) => {
    const rule = getMetricRule(field, {
      heightUnit: answers.heightUnit,
      weightUnit: answers.weightUnit,
    });
    const check = metricsValidation.checks[field];
    const invalid = metricsAttempted && !!check && !check.valid;
    return {
      type: "text" as const,
      inputMode: rule.allowDecimal ? ("decimal" as const) : ("numeric" as const),
      autoComplete: "off",
      className: invalid ? "metric-invalid" : undefined,
      "aria-invalid": invalid,
      value: metricDrafts[field],
      onChange: (e: { target: { value: string } }) =>
        handleMetricChange(field, e.target.value),
    };
  };

  const metricHint = (field: MetricField) => {
    const check = metricsValidation.checks[field];
    if (!metricsAttempted || !check || check.valid) return null;
    return (
      <span className="metric-hint" role="alert">
        {check.message}
      </span>
    );
  };

  const needsStickyCta =
    step === 2 ||
    step === 3 ||
    step === 5 ||
    step === 6 ||
    step === 8 ||
    step === 9 ||
    step === 11;

  const stickyCtaLabel =
    step === 3
      ? "CONTINUE TO PACE"
      : step === 8
      ? answers.allergies.length === 0 && answers.dislikes.length === 0
        ? "NO RESTRICTIONS — CONTINUE"
        : "SAVE RESTRICTIONS & CONTINUE"
      : step === 11
      ? "CALIBRATE MY PROTOCOL"
      : "CONTINUE";

  const reassuranceCopy = (() => {
    if (answers.beginnerMode || answers.experience === "brand_new") {
      return {
        eyebrow: "ZERO-JUDGMENT PROTOCOL ACTIVE",
        headline: "YOU DON'T NEED TO KNOW A SINGLE MACHINE TO START.",
        body: "Diet Pilot 0 filters out crowded ego-lift stations and hands you step-by-step form videos plus macro-matched groceries delivered automatically every week. You just show up — we handle the math and the meal prep.",
        statA: { val: "9 ZONES", label: "BEGINNER MUSCLE MAP" },
        statB: { val: "0 CLICK", label: "AUTO WEEKLY GROCERIES" },
        statC: { val: "1,920+", label: "MACRO MEAL SLOTS" },
      };
    }
    if (answers.bodyLook === "gentle_recovery" || answers.workoutStyle === "low_impact_safe") {
      return {
        eyebrow: "JOINT-SAFE RECOVERY TRACK",
        headline: "PROGRESS WITHOUT PAIN OR BURNOUT.",
        body: "Your plan prioritizes low-impact movement, steady anti-fatigue protein targets, and simple groceries delivered automatically so recovery stays effortless.",
        statA: { val: "LOW-IMP", label: "JOINT-SAFE EXERCISES" },
        statB: { val: "AUTO-WK", label: "INSTACART & DOORDASH" },
        statC: { val: "100%", label: "PACE-PROTECTED" },
      };
    }
    if (answers.workoutStyle === "bodybuilding") {
      return {
        eyebrow: "HYPERTROPHY PROTOCOL LOCKED",
        headline: "BUILD LEAN MASS WITH A PLAN THAT FEEDS THE WORK.",
        body: "Your Bodybuilding track pairs a hypertrophy split focused on symmetry and lean mass with a controlled calorie surplus, high-protein macro targets, and macro-matched groceries delivered automatically every week.",
        statA: { val: "1.0G/LB", label: "PROTEIN TARGET" },
        statB: { val: "SURPLUS", label: "CONTROLLED LEAN GAIN" },
        statC: { val: "AUTO-WK", label: "AUTOPILOT DELIVERY" },
      };
    }
    return {
      eyebrow: "CONSISTENCY ENGINE LOCKED",
      headline: "YOU ALREADY HAVE THE DRIVE — WE PUT THE FUEL ON AUTOPILOT.",
      body: "No more macro spreadsheets or Sunday grocery runs. Diet Pilot 0 locks your exact daily protein, rotates 1,920+ meal combinations, and orders your weekly Instacart or DoorDash basket automatically.",
      statA: { val: "5,760", label: "FORMAT VARIATIONS" },
      statB: { val: "AUTO-WK", label: "AUTOPILOT DELIVERY" },
      statC: { val: "15 / WK", label: "PRO → BULK CUTOFF" },
    };
  })();

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - loaderPct / 100);

  return (
    <section className="quiz-shell" aria-label="Diet Pilot 0 Interactive Onboarding Quiz">
      <div className="quiz-column">
        {/* Top Navigation & 4-Section Segmented Progress Bar */}
        <div className="quiz-topbar">
          <div className="quiz-brand-row">
            <img
              src="/logo-wordmark.png"
              alt="DIET PILOT Ø"
              className="quiz-brand-logo"
            />
          </div>
          <div className="quiz-topbar-row">
            <button
              type="button"
              className="quiz-icon-btn"
              onClick={goBack}
              disabled={step === 0 || step === 12}
              aria-label="Previous step"
            >
              <ChevronLeft size={16} />
              <span>BACK</span>
            </button>

            <span className="mono quiz-step-counter">
              STEP {String(step + 1).padStart(2, "0")} / {String(TOTAL_QUIZ_STEPS).padStart(2, "0")}
            </span>

            <button
              type="button"
              className="quiz-skip-btn"
              onClick={onSkipToDashboard}
            >
              SKIP TO DASHBOARD
              <ArrowRight size={13} />
            </button>
          </div>

          <div
            className="quiz-segmented-bar"
            role="progressbar"
            aria-valuenow={step + 1}
            aria-valuemin={1}
            aria-valuemax={TOTAL_QUIZ_STEPS}
            aria-label="Onboarding progress"
          >
            {QUIZ_SECTIONS.map((sec, idx) => (
              <div key={sec.id} className="quiz-segment-wrap">
                <div className="quiz-segment-track">
                  <div
                    className="quiz-segment-fill"
                    style={{ width: `${Math.round(sectionFillRatios[idx] * 100)}%` }}
                  />
                </div>
                <span
                  className={`quiz-segment-label ${idx === sectionIndex ? "active" : ""}`}
                >
                  {sec.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Screen Body */}
        <div className="quiz-stage" key={step}>
          {/* STEP 0: Target Body Look (Single-select auto-advance) */}
          {step === 0 && (
            <div className="quiz-screen">
              <div className="quiz-kicker">
                <Sparkles size={12} />
                <span>01 // PROFILE CALIBRATION</span>
              </div>
              <h1 className="quiz-heading">
                WHAT TARGET BODY LOOK ARE YOU BUILDING TOWARD?
              </h1>
              <p className="quiz-subhead">
                Tap your target — we&apos;ll calibrate your calorie delta, protein ratio, and workout track automatically.
              </p>

              <div className="quiz-visual-grid">
                {BODY_LOOK_OPTIONS.map((opt) => {
                  const selected = answers.bodyLook === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      className={`quiz-visual-card ${selected ? "selected" : ""}`}
                      onClick={() => {
                        update("bodyLook", opt.id);
                        if (opt.id === "lean") {
                          update(
                            "goalWeightLbs",
                            Math.max(105, answers.currentWeightLbs - 15)
                          );
                        } else if (opt.id === "muscular" || opt.id === "power_strong") {
                          update(
                            "goalWeightLbs",
                            Math.min(350, answers.currentWeightLbs + 10)
                          );
                        }
                        scheduleAutoAdvance();
                      }}
                    >
                      <div className="quiz-visual-icon">
                        <BodyLookIcon look={opt.id} size={36} />
                      </div>
                      <div className="quiz-visual-body">
                        <div className="quiz-visual-title">{opt.title}</div>
                        <div className="quiz-visual-desc">{opt.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 1: Workout Style (Single-select auto-advance) */}
          {step === 1 && (
            <div className="quiz-screen">
              <div className="quiz-kicker">
                <Zap size={12} />
                <span>01 // TRAINING ENVIRONMENT</span>
              </div>
              <h1 className="quiz-heading">HOW DO YOU WANT TO WORK OUT?</h1>
              <p className="quiz-subhead">
                Configures your interactive 9-zone muscle map and beginner form videos.
              </p>

              <div className="quiz-stack-grid">
                {WORKOUT_STYLE_OPTIONS.map((opt) => {
                  const selected = answers.workoutStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      className={`quiz-row-card ${selected ? "selected" : ""}`}
                      onClick={() => {
                        update("workoutStyle", opt.id);
                        if (
                          opt.id === "beginner_gym" ||
                          opt.id === "low_impact_safe"
                        ) {
                          update("beginnerMode", true);
                        }
                        scheduleAutoAdvance();
                      }}
                    >
                      <div className="quiz-visual-icon">
                        <WorkoutStyleIcon style={opt.id} size={34} />
                      </div>
                      <div className="quiz-visual-body">
                        <div className="quiz-row-top">
                          <span className="quiz-visual-title">{opt.title}</span>
                          <span className="quiz-mini-tag">{opt.tag}</span>
                        </div>
                        <div className="quiz-visual-desc">{opt.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: Experience + Beginner Mode */}
          {step === 2 && (
            <div className="quiz-screen">
              <div className="quiz-kicker">
                <ShieldCheck size={12} />
                <span>01 // STARTING POINT &amp; COMFORT</span>
              </div>
              <h1 className="quiz-heading">
                WHAT&apos;S YOUR TRAINING EXPERIENCE?
              </h1>
              <p className="quiz-subhead">
                Be honest — Diet Pilot 0 is built from the ground up to feel judgment-free.
              </p>

              <div className="quiz-stack-grid">
                {EXPERIENCE_OPTIONS.map((opt) => {
                  const selected = answers.experience === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      className={`quiz-row-card ${selected ? "selected" : ""}`}
                      onClick={() => update("experience", opt.id)}
                    >
                      <div className="quiz-visual-body">
                        <div className="quiz-visual-title">{opt.title}</div>
                        <div className="quiz-visual-desc">{opt.subtitle}</div>
                      </div>
                      <div className="quiz-check-box">
                        {selected && <Check size={14} />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-pressed={answers.beginnerMode}
                className={`quiz-toggle-card ${answers.beginnerMode ? "on" : ""}`}
                onClick={() => update("beginnerMode", !answers.beginnerMode)}
              >
                <div>
                  <div className="quiz-row-top">
                    <span className="quiz-visual-title">BEGINNER: ON / OFF</span>
                    <span className="quiz-mini-tag">
                      {answers.beginnerMode ? "ENABLED" : "OFF"}
                    </span>
                  </div>
                  <div className="quiz-visual-desc">
                    Adds extra beginner guidance, simpler machine-first workouts, and step-by-step form cues.
                  </div>
                </div>
                <div
                  className={`toggle-indicator ${answers.beginnerMode ? "on" : ""}`}
                />
              </button>
            </div>
          )}

          {/* STEP 3: Reassurance Interstitial */}
          {step === 3 && (
            <div className="quiz-screen quiz-interstitial">
              <div className="quiz-kicker">
                <ShieldCheck size={12} />
                <span>{reassuranceCopy.eyebrow}</span>
              </div>
              <h1 className="quiz-heading">{reassuranceCopy.headline}</h1>
              <p className="quiz-subhead">{reassuranceCopy.body}</p>

              <div className="quiz-interstitial-stats">
                <div className="quiz-stat-tile">
                  <div className="quiz-stat-val">{reassuranceCopy.statA.val}</div>
                  <div className="quiz-stat-lbl">{reassuranceCopy.statA.label}</div>
                </div>
                <div className="quiz-stat-tile">
                  <div className="quiz-stat-val">{reassuranceCopy.statB.val}</div>
                  <div className="quiz-stat-lbl">{reassuranceCopy.statB.label}</div>
                </div>
                <div className="quiz-stat-tile">
                  <div className="quiz-stat-val">{reassuranceCopy.statC.val}</div>
                  <div className="quiz-stat-lbl">{reassuranceCopy.statC.label}</div>
                </div>
              </div>

              <div className="quiz-quote-box">
                <span className="mono">PROTOCOL PRINCIPLE // 00</span>
                <p>
                  Consistency beats intensity. Next, we&apos;ll lock in your weekly pace, schedule, and body metrics so your macros match your real life.
                </p>
              </div>
            </div>
          )}

          {/* STEP 4: Pace Selector (Single-select auto-advance) */}
          {step === 4 && (
            <div className="quiz-screen">
              <div className="quiz-kicker">
                <Zap size={12} />
                <span>02 // PACE SELECTOR</span>
              </div>
              <h1 className="quiz-heading">CHOOSE YOUR WEEKLY PACE</h1>
              <p className="quiz-subhead">
                Sets your daily calorie delta and projected 12-week timeline. You can adjust this anytime.
              </p>

              <div className="quiz-stack-grid">
                {PACE_OPTIONS.map((opt) => {
                  const selected = answers.pace === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      className={`quiz-row-card ${selected ? "selected" : ""}`}
                      onClick={() => {
                        update("pace", opt.id);
                        scheduleAutoAdvance();
                      }}
                    >
                      <div className="quiz-visual-body">
                        <div className="quiz-row-top">
                          <span className="quiz-visual-title">{opt.title}</span>
                          <span className="quiz-mini-tag">
                            {opt.rate} · {opt.delta}
                          </span>
                        </div>
                        <div className="quiz-visual-desc">{opt.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 5: Training Frequency & Session Length */}
          {step === 5 && (
            <div className="quiz-screen">
              <div className="quiz-kicker">
                <Zap size={12} />
                <span>02 // WEEKLY SCHEDULE</span>
              </div>
              <h1 className="quiz-heading">
                HOW OFTEN &amp; HOW LONG DO YOU WANT TO TRAIN?
              </h1>
              <p className="quiz-subhead">
                Pick a cadence you can actually keep on your busiest week.
              </p>

              <div className="quiz-control-block">
                <div className="quiz-control-label">
                  <span>WORKOUT DAYS PER WEEK</span>
                  <span className="mono">{answers.trainingDaysPerWeek} DAYS / WK</span>
                </div>
                <div className="quiz-pill-row">
                  {([2, 3, 4, 5, 6] as TrainingFrequency[]).map((days) => (
                    <button
                      key={days}
                      type="button"
                      aria-pressed={answers.trainingDaysPerWeek === days}
                      className={`quiz-pill-btn ${
                        answers.trainingDaysPerWeek === days ? "selected" : ""
                      }`}
                      onClick={() => update("trainingDaysPerWeek", days)}
                    >
                      {days}×
                    </button>
                  ))}
                </div>
              </div>

              <div className="quiz-control-block">
                <div className="quiz-control-label">
                  <span>SESSION LENGTH</span>
                  <span className="mono">{answers.sessionMinutes} MIN</span>
                </div>
                <div className="quiz-pill-row">
                  {([15, 30, 45, 60] as SessionLength[]).map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      aria-pressed={answers.sessionMinutes === mins}
                      className={`quiz-pill-btn ${
                        answers.sessionMinutes === mins ? "selected" : ""
                      }`}
                      onClick={() => update("sessionMinutes", mins)}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: Body Metrics (Height ft/in & cm, Weight & Goal lbs/kg, Age) */}
          {step === 6 && (
            <div className="quiz-screen">
              <div className="quiz-kicker">
                <Sparkles size={12} />
                <span>02 // BODY TELEMETRY</span>
              </div>
              <h1 className="quiz-heading">ENTER YOUR BODY METRICS</h1>
              <p className="quiz-subhead">
                Type each value directly — used strictly to calculate your daily calories, protein grams, and 12-week trajectory.
              </p>

              {/* Height */}
              <div className="quiz-control-block">
                <div className="quiz-control-label">
                  <span>HEIGHT</span>
                  <div className="quiz-unit-toggle">
                    <button
                      type="button"
                      className={answers.heightUnit === "imperial" ? "active" : ""}
                      onClick={() => switchHeightUnit("imperial")}
                    >
                      FT / IN
                    </button>
                    <button
                      type="button"
                      className={answers.heightUnit === "metric" ? "active" : ""}
                      onClick={() => switchHeightUnit("metric")}
                    >
                      CM
                    </button>
                  </div>
                </div>

                {answers.heightUnit === "imperial" ? (
                  <div className="quiz-metric-pair">
                    <label className="quiz-number-field">
                      <span>FEET</span>
                      <input {...metricInputProps("heightFeet")} />
                      {metricHint("heightFeet")}
                    </label>
                    <label className="quiz-number-field">
                      <span>INCHES</span>
                      <input {...metricInputProps("heightInches")} />
                      {metricHint("heightInches")}
                    </label>
                  </div>
                ) : (
                  <label className="quiz-number-field">
                    <span>CENTIMETERS (CM)</span>
                    <input {...metricInputProps("heightCm")} />
                      {metricHint("heightCm")}
                  </label>
                )}
              </div>

              {/* Weight & Goal Weight */}
              <div className="quiz-control-block">
                <div className="quiz-control-label">
                  <span>CURRENT &amp; GOAL WEIGHT</span>
                  <div className="quiz-unit-toggle">
                    <button
                      type="button"
                      className={answers.weightUnit === "lbs" ? "active" : ""}
                      onClick={() => switchWeightUnit("lbs")}
                    >
                      LBS
                    </button>
                    <button
                      type="button"
                      className={answers.weightUnit === "kg" ? "active" : ""}
                      onClick={() => switchWeightUnit("kg")}
                    >
                      KG
                    </button>
                  </div>
                </div>

                <div className="quiz-metric-pair">
                  <label className="quiz-number-field">
                    <span>CURRENT ({answers.weightUnit.toUpperCase()})</span>
                    <input {...metricInputProps("currentWeight")} />
                      {metricHint("currentWeight")}
                  </label>
                  <label className="quiz-number-field">
                    <span>GOAL ({answers.weightUnit.toUpperCase()})</span>
                    <input {...metricInputProps("goalWeight")} />
                      {metricHint("goalWeight")}
                  </label>
                </div>
              </div>

              {/* Age */}
              <div className="quiz-control-block">
                <label className="quiz-number-field">
                  <span>AGE (YEARS)</span>
                  <input {...metricInputProps("age")} />
                      {metricHint("age")}
                </label>
              </div>
              {metricsAttempted && !metricsValidation.valid && (
                <div className="metric-summary-hint" role="alert">
                  CHECK YOUR BODY METRICS BEFORE CONTINUING:{" "}
                  {metricsValidation.messages.join(" ")}
                </div>
              )}
            </div>
          )}

          {/* STEP 7: Diet Style (Single-select auto-advance) */}
          {step === 7 && (
            <div className="quiz-screen">
              <div className="quiz-kicker">
                <Sparkles size={12} />
                <span>03 // EATING SYSTEM FILTER</span>
              </div>
              <h1 className="quiz-heading">CHOOSE YOUR DIET STYLE</h1>
              <p className="quiz-subhead">
                Instantly filters our 1,920+ meal slot library to match how you eat.
              </p>

              <div className="quiz-visual-grid">
                {DIET_STYLE_OPTIONS.map((opt) => {
                  const selected = answers.dietStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      className={`quiz-visual-card ${selected ? "selected" : ""}`}
                      onClick={() => {
                        update("dietStyle", opt.id);
                        scheduleAutoAdvance();
                      }}
                    >
                      <div className="quiz-visual-icon">
                        <DietStyleIcon diet={opt.id} size={30} />
                      </div>
                      <div className="quiz-visual-body">
                        <div className="quiz-visual-title">{opt.title}</div>
                        <div className="quiz-visual-desc">{opt.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 8: Allergies & Dislikes (Multi-select) */}
          {step === 8 && (
            <div className="quiz-screen">
              <div className="quiz-kicker">
                <ShieldCheck size={12} />
                <span>03 // HARD EXCLUSIONS</span>
              </div>
              <h1 className="quiz-heading">ANY ALLERGIES OR DISLIKES?</h1>
              <p className="quiz-subhead">
                Select anything you never want in your meals, snacks, desserts, or automatic grocery orders.
              </p>

              <div className="quiz-control-block">
                <div className="quiz-control-label">
                  <span>ALLERGIES (STRICT FILTER)</span>
                  <span className="mono">{answers.allergies.length} SELECTED</span>
                </div>
                <div className="quiz-chip-grid">
                  {ALLERGY_OPTIONS.map((a) => {
                    const active = answers.allergies.includes(a.id);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        aria-pressed={active}
                        className={`quiz-chip-btn ${active ? "selected" : ""}`}
                        onClick={() => toggleAllergy(a.id)}
                      >
                        {active && <Check size={12} />}
                        <span>{a.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="quiz-control-block">
                <div className="quiz-control-label">
                  <span>COMMON DISLIKES</span>
                  <span className="mono">{answers.dislikes.length} EXCLUDED</span>
                </div>
                <div className="quiz-chip-grid">
                  {COMMON_DISLIKES.map((item) => {
                    const active = answers.dislikes.includes(item.toLowerCase());
                    return (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={active}
                        className={`quiz-chip-btn ${active ? "selected" : ""}`}
                        onClick={() => toggleDislike(item)}
                      >
                        {active && <Check size={12} />}
                        <span>{item}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="quiz-custom-dislike-row">
                  <input
                    type="text"
                    className="input"
                    placeholder="Add custom dislike (e.g. cilantro, olives)..."
                    value={customDislike}
                    onChange={(e) => setCustomDislike(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustomDislike();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={addCustomDislike}
                  >
                    ADD
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 9: Weekly Volume Calibrator (15-meal Pro-to-Bulk cutoff) + Budget + Autopilot Delivery + Optional Dessert & Snacks */}
          {step === 9 && (
            <div className="quiz-screen">
              <div className="quiz-kicker">
                <Zap size={12} />
                <span>03 // WEEKLY VOLUME CALIBRATOR</span>
              </div>
              <h1 className="quiz-heading">
                CALIBRATE YOUR WEEKLY MEALS &amp; AUTOPILOT DELIVERY
              </h1>
              <p className="quiz-subhead">
                Link your card once — Diet Pilot 0 orders your macro-matched groceries automatically every week via Instacart or DoorDash.
              </p>

              {/* Weekly Volume Calibrator Slider with 15-meal Pro-to-Bulk cutoff */}
              <div className="quiz-control-block quiz-calibrator-card">
                <div className="quiz-control-label">
                  <span>WEEKLY VOLUME CALIBRATOR</span>
                  <span className="badge badge-solid">
                    {answers.mealsPerWeek} MEALS / WK ·{" "}
                    {answers.mealsPerWeek > PRO_MEAL_LIMIT
                      ? "BULK DEAL ($24.99/MO)"
                      : "PRO ($14.99/MO)"}
                  </span>
                </div>

                <input
                  type="range"
                  className="slider"
                  min={5}
                  max={21}
                  value={answers.mealsPerWeek}
                  onChange={(e) => update("mealsPerWeek", Number(e.target.value))}
                  aria-label="Weekly meals per week"
                />

                <div className="quiz-cutoff-bar">
                  <span
                    className={
                      answers.mealsPerWeek <= PRO_MEAL_LIMIT ? "active" : ""
                    }
                  >
                    5–15 MEALS · PRO ($14.99/MO)
                  </span>
                  <span className="quiz-cutoff-marker">15 CUTOFF</span>
                  <span
                    className={
                      answers.mealsPerWeek > PRO_MEAL_LIMIT ? "active" : ""
                    }
                  >
                    16–21 MEALS · BULK DEAL ($24.99/MO)
                  </span>
                </div>
              </div>

              {/* Weekly Budget Cap */}
              <div className="quiz-control-block">
                <div className="quiz-control-label">
                  <span>WEEKLY GROCERY BUDGET CAP</span>
                  <span className="mono">${answers.weeklyBudgetUsd} / WEEK</span>
                </div>
                <input
                  type="range"
                  className="slider"
                  min={45}
                  max={250}
                  step={5}
                  value={answers.weeklyBudgetUsd}
                  onChange={(e) =>
                    update("weeklyBudgetUsd", Number(e.target.value))
                  }
                  aria-label="Weekly grocery budget cap"
                />
              </div>

              {/* Automatic Weekly Delivery Platform (Instacart / DoorDash) */}
              <div className="quiz-control-block">
                <div className="quiz-control-label">
                  <span>AUTOMATIC WEEKLY DELIVERY PLATFORM</span>
                  <span className="mono">CARD LINKED · AUTOPILOT</span>
                </div>
                <div className="quiz-pill-row">
                  {(["instacart", "doordash"] as DeliveryProvider[]).map(
                    (prov) => (
                      <button
                        key={prov}
                        type="button"
                        aria-pressed={answers.preferredProvider === prov}
                        className={`quiz-pill-btn ${
                          answers.preferredProvider === prov ? "selected" : ""
                        }`}
                        onClick={() => update("preferredProvider", prov)}
                      >
                        {prov === "instacart" ? "INSTACART" : "DOORDASH"}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Smart Budget-Mode Basket + Optional Weekly Dessert & On-the-Go Snacks */}
              <div className="quiz-toggle-stack">
                <button
                  type="button"
                  aria-pressed={answers.budgetMode}
                  className={`quiz-toggle-card ${answers.budgetMode ? "on" : ""}`}
                  onClick={() => update("budgetMode", !answers.budgetMode)}
                >
                  <div>
                    <div className="quiz-row-top">
                      <span className="quiz-visual-title">
                        SMART BUDGET-MODE BASKET
                      </span>
                      <span className="quiz-mini-tag">
                        {answers.budgetMode ? "ON" : "OFF"}
                      </span>
                    </div>
                    <div className="quiz-visual-desc">
                      1 bulk protein, 2 veggies, 2 carbs &amp; 3 sauces → 12 distinct meals on one affordable weekly order.
                    </div>
                  </div>
                  <div
                    className={`toggle-indicator ${answers.budgetMode ? "on" : ""}`}
                  />
                </button>

                <button
                  type="button"
                  aria-pressed={answers.includeWeeklyDessert}
                  className={`quiz-toggle-card ${
                    answers.includeWeeklyDessert ? "on" : ""
                  }`}
                  onClick={() =>
                    update("includeWeeklyDessert", !answers.includeWeeklyDessert)
                  }
                >
                  <div>
                    <div className="quiz-row-top">
                      <span className="quiz-visual-title">
                        WEEKLY HEALTHY DESSERT
                      </span>
                      <span className="quiz-mini-tag">
                        {answers.includeWeeklyDessert ? "ON" : "OFF"}
                      </span>
                    </div>
                    <div className="quiz-visual-desc">
                      1 rotating macro-friendly dessert per week included in your automatic Instacart/DoorDash order.
                    </div>
                  </div>
                  <div
                    className={`toggle-indicator ${
                      answers.includeWeeklyDessert ? "on" : ""
                    }`}
                  />
                </button>

                <button
                  type="button"
                  aria-pressed={answers.includeOnTheGoSnacks}
                  className={`quiz-toggle-card ${
                    answers.includeOnTheGoSnacks ? "on" : ""
                  }`}
                  onClick={() =>
                    update("includeOnTheGoSnacks", !answers.includeOnTheGoSnacks)
                  }
                >
                  <div>
                    <div className="quiz-row-top">
                      <span className="quiz-visual-title">ON-THE-GO SNACKS</span>
                      <span className="quiz-mini-tag">
                        {answers.includeOnTheGoSnacks ? "ON" : "OFF"}
                      </span>
                    </div>
                    <div className="quiz-visual-desc">
                      Grab-and-go staples + quick make-and-take bites matched to your daily macros.
                    </div>
                  </div>
                  <div
                    className={`toggle-indicator ${
                      answers.includeOnTheGoSnacks ? "on" : ""
                    }`}
                  />
                </button>
              </div>
            </div>
          )}

          {/* STEP 10: Cooking Skill & Prep Speed (Single-select auto-advance) */}
          {step === 10 && (
            <div className="quiz-screen">
              <div className="quiz-kicker">
                <Sparkles size={12} />
                <span>03 // KITCHEN BANDWIDTH</span>
              </div>
              <h1 className="quiz-heading">HOW MUCH TIME DO YOU WANT TO COOK?</h1>
              <p className="quiz-subhead">
                We only schedule meals that fit your prep window.
              </p>

              <div className="quiz-stack-grid">
                {COOKING_OPTIONS.map((opt) => {
                  const selected = answers.cookingSkill === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      className={`quiz-row-card ${selected ? "selected" : ""}`}
                      onClick={() => {
                        update("cookingSkill", opt.id);
                        scheduleAutoAdvance();
                      }}
                    >
                      <div className="quiz-visual-body">
                        <div className="quiz-row-top">
                          <span className="quiz-visual-title">{opt.title}</span>
                          <span className="quiz-mini-tag">{opt.badge}</span>
                        </div>
                        <div className="quiz-visual-desc">{opt.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 11: Wellness & Macro Profile + Projected 12-Week Timeline Interstitial */}
          {step === 11 && (
            <div className="quiz-screen">
              <div className="quiz-kicker">
                <Sparkles size={12} />
                <span>04 // YOUR WELLNESS &amp; MACRO PROFILE</span>
              </div>
              <h1 className="quiz-heading">
                YOUR PROJECTED 12-WEEK DIET PILOT 0 TRAJECTORY
              </h1>
              <p className="quiz-subhead">
                Calculated from your metrics, {answers.pace} pace ({wellness.paceRateLabel}), and {answers.dietStyle.replace("_", " ")} Eating System.
              </p>

              {/* 12-Week Monochrome SVG Line Chart */}
              <div className="quiz-chart-card">
                <div className="quiz-chart-header">
                  <span>12-WEEK WEIGHT PROJECTION</span>
                  <span className="badge badge-solid">
                    NOW → WK 12:{" "}
                    {answers.weightUnit === "kg"
                      ? `${lbsToKg(wellness.projected12WeekWeightLbs)} KG`
                      : `${wellness.projected12WeekWeightLbs} LBS`}
                  </span>
                </div>
                <TrajectoryChart
                  points={wellness.trajectoryPoints}
                  weightUnit={answers.weightUnit}
                />
                <div className="quiz-chart-footer mono">
                  <span>
                    BMI: {wellness.bmi} ({wellness.bmiCategory.toUpperCase()})
                  </span>
                  <span>
                    PROTOCOL READINESS: {wellness.readinessScore}/100
                  </span>
                  <span>
                    {wellness.estimatedWeeksToGoal
                      ? `EST. GOAL: ~${wellness.estimatedWeeksToGoal} WKS`
                      : "MAINTENANCE / RECOMP"}
                  </span>
                </div>
              </div>

              {/* Calculated Daily Macros */}
              <div className="quiz-macro-grid">
                <div className="quiz-macro-tile">
                  <div className="quiz-macro-val">
                    {wellness.macros.dailyCalories}
                  </div>
                  <div className="quiz-macro-lbl">DAILY KCAL</div>
                </div>
                <div className="quiz-macro-tile">
                  <div className="quiz-macro-val">
                    {wellness.macros.dailyProteinG}g
                  </div>
                  <div className="quiz-macro-lbl">PROTEIN</div>
                </div>
                <div className="quiz-macro-tile">
                  <div className="quiz-macro-val">
                    {wellness.macros.dailyCarbsG}g
                  </div>
                  <div className="quiz-macro-lbl">CARBS</div>
                </div>
                <div className="quiz-macro-tile">
                  <div className="quiz-macro-val">
                    {wellness.macros.dailyFatG}g
                  </div>
                  <div className="quiz-macro-lbl">FATS</div>
                </div>
              </div>

              {/* Protocol Summary */}
              <div className="quiz-summary-list">
                <div className="quiz-summary-row">
                  <span>WORKOUT TRACK</span>
                  <strong>{wellness.workoutSummary}</strong>
                </div>
                <div className="quiz-summary-row">
                  <span>AUTOMATIC WEEKLY DELIVERY</span>
                  <strong>
                    {answers.preferredProvider.toUpperCase()} · {answers.mealsPerWeek} MEALS/WK · ${answers.weeklyBudgetUsd} CAP
                  </strong>
                </div>
                <div className="quiz-summary-row">
                  <span>OPTIONAL ADD-ONS</span>
                  <strong>
                    DESSERT: {answers.includeWeeklyDessert ? "ON" : "OFF"} · SNACKS:{" "}
                    {answers.includeOnTheGoSnacks ? "ON" : "OFF"}
                  </strong>
                </div>
                <div className="quiz-summary-row">
                  <span>RECOMMENDED TIER</span>
                  <strong>
                    {wellness.requiresBulkDeal
                      ? "BULK DEAL ($24.99/MO · 16+ MEALS)"
                      : "PRO ($14.99/MO · UP TO 15 MEALS)"}
                  </strong>
                </div>
              </div>
            </div>
          )}

          {/* STEP 12: 0-100% Protocol Calibration Circular Progress Loader */}
          {step === 12 && (
            <div className="quiz-screen quiz-loader-screen">
              <div className="quiz-kicker">
                <Zap size={12} />
                <span>04 // INITIALIZING DIET PILOT 0</span>
              </div>
              <h1 className="quiz-heading" style={{ textAlign: "center" }}>
                CALIBRATING YOUR DIET PILOT 0 PROTOCOL...
              </h1>

              <div className="quiz-loader-ring-wrap">
                <svg
                  width="150"
                  height="150"
                  viewBox="0 0 150 150"
                  role="progressbar"
                  aria-valuenow={loaderPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <circle
                    cx="75"
                    cy="75"
                    r={radius}
                    fill="none"
                    stroke="#E0E0E0"
                    strokeWidth="6"
                  />
                  <circle
                    cx="75"
                    cy="75"
                    r={radius}
                    fill="none"
                    stroke="#000000"
                    strokeWidth="6"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeOffset}
                    strokeLinecap="square"
                    transform="rotate(-90 75 75)"
                  />
                </svg>
                <div className="quiz-loader-pct mono">{loaderPct}%</div>
              </div>

              <ul className="quiz-loader-checklist">
                {LOADER_TASKS.map((task, idx) => {
                  const threshold = (idx + 1) * 25;
                  const done = loaderPct >= threshold;
                  return (
                    <li key={task} className={done ? "done" : ""}>
                      <span className="quiz-loader-dot">
                        {done && <Check size={11} />}
                      </span>
                      <span>{task}</span>
                    </li>
                  );
                })}
              </ul>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  if (!hasAdoptedRef.current) {
                    hasAdoptedRef.current = true;
                    onAdoptPlan(mappedProfile, answers, wellness);
                  }
                }}
              >
                OPEN MY PLAN NOW
                <ArrowRight size={13} />
              </button>
            </div>
          )}
        </div>

        {/* Sticky Bottom CTA Bar for multi-select, slider, numeric & interstitial screens */}
        {needsStickyCta && (
          <div className="quiz-sticky-cta">
            <button
              type="button"
              className="btn btn-primary quiz-cta-full"
              onClick={goNext}
            >
              <span>{stickyCtaLabel}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
