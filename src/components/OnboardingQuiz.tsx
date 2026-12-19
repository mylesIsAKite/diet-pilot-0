import { ArrowRight, Check, ChevronLeft, Sparkles } from "lucide-react";
import { useState } from "react";
import type { Goal, Pace, UserProfile } from "../lib/types";

export type TargetBodyLook =
  | "lean"
  | "athletic"
  | "muscular"
  | "power_strong"
  | "just_active";

export type WorkoutStyle =
  | "calisthenics"
  | "beginner_machines"
  | "free_weights"
  | "home_dumbbells"
  | "mobility_low_impact";

export interface OnboardingSelection {
  bodyLook: TargetBodyLook;
  workoutStyle: WorkoutStyle;
  pace: Pace;
}

interface OnboardingQuizProps {
  profile: UserProfile;
  onAdoptPlan: (nextProfile: UserProfile, summary: OnboardingSelection) => void;
}

const BODY_LOOKS: { id: TargetBodyLook; title: string; desc: string }[] = [
  { id: "lean", title: "Lean", desc: "Drop body fat while protecting muscle tone & energy." },
  { id: "athletic", title: "Athletic", desc: "Balanced performance fuel for speed, stamina & definition." },
  { id: "muscular", title: "Muscular", desc: "High-protein surplus built for clean hypertrophy." },
  { id: "power_strong", title: "Power / Strong", desc: "Heavy-lift calorie support for peak compound strength." },
  { id: "just_active", title: "Just Active", desc: "Simple daily nutrition without extreme dieting." },
];

const WORKOUT_STYLES: { id: WorkoutStyle; title: string; desc: string }[] = [
  { id: "calisthenics", title: "Calisthenics", desc: "Bodyweight progressions anywhere, zero machine stress." },
  { id: "beginner_machines", title: "Beginner Gym Machines", desc: "Guided paths, low-attention stations, gym-anxiety friendly." },
  { id: "free_weights", title: "Free Weights", desc: "Barbells, dumbbells & structured strength progression." },
  { id: "home_dumbbells", title: "Home Dumbbells", desc: "Compact full-body workouts from your living room." },
  { id: "mobility_low_impact", title: "Mobility / Low-Impact", desc: "Joint-safe track for recovery, injury, or starting gentle." },
];

const PACES: { id: Pace; title: string; desc: string }[] = [
  { id: "gentle", title: "Gentle", desc: "Small daily shifts (~220 kcal) — zero overwhelm." },
  { id: "steady", title: "Steady", desc: "Proven weekly cadence (~400 kcal) — sustainable results." },
  { id: "aggressive", title: "Aggressive", desc: "Focused push (~580 kcal) — tight macro precision." },
];

export function mapOnboardingToProfile(
  current: UserProfile,
  selection: OnboardingSelection
): UserProfile {
  let goal: Goal = "stay_active";
  if (selection.workoutStyle === "mobility_low_impact") {
    goal = "frail_injured";
  } else if (selection.workoutStyle === "calisthenics" && selection.bodyLook === "athletic") {
    goal = "calisthenics";
  } else if (selection.bodyLook === "lean") {
    goal = "weight_loss";
  } else if (selection.bodyLook === "muscular") {
    goal = "muscle_gain";
  } else if (selection.bodyLook === "power_strong") {
    goal = "powerlifting";
  } else if (selection.bodyLook === "athletic") {
    goal = "stay_active";
  }

  const gymAnxietyMode =
    selection.workoutStyle === "beginner_machines" ||
    selection.workoutStyle === "mobility_low_impact" ||
    selection.workoutStyle === "home_dumbbells";

  const dietStyle =
    selection.bodyLook === "muscular" || selection.bodyLook === "lean"
      ? "high_protein"
      : current.dietStyle;

  return {
    ...current,
    goal,
    pace: selection.pace,
    dietStyle,
    gymAnxietyMode,
  };
}

export function OnboardingQuiz({ profile, onAdoptPlan }: OnboardingQuizProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [bodyLook, setBodyLook] = useState<TargetBodyLook>("athletic");
  const [workoutStyle, setWorkoutStyle] = useState<WorkoutStyle>("beginner_machines");
  const [pace, setPace] = useState<Pace>(profile.pace);
  const [adopted, setAdopted] = useState(false);

  const handleAdopt = () => {
    const selection: OnboardingSelection = { bodyLook, workoutStyle, pace };
    const next = mapOnboardingToProfile(profile, selection);
    setAdopted(true);
    onAdoptPlan(next, selection);
  };

  return (
    <section id="onboarding-quiz" className="quiz-section">
      <div className="container">
        <div className="quiz-card">
          <div className="panel-header" style={{ marginBottom: 16 }}>
            <div className="panel-title">
              <Sparkles size={16} />
              <span>60-SECOND PILOT CALIBRATION QUIZ</span>
            </div>
            <span className="badge badge-solid">STEP {step} / 3</span>
          </div>

          <div className="quiz-steps">
            <button
              type="button"
              className={`quiz-step-pill ${step === 1 ? "active" : step > 1 ? "done" : ""}`}
              onClick={() => setStep(1)}
            >
              <span>01 // TARGET LOOK</span>
              {step > 1 && <Check size={13} />}
            </button>
            <button
              type="button"
              className={`quiz-step-pill ${step === 2 ? "active" : step > 2 ? "done" : ""}`}
              onClick={() => setStep(2)}
            >
              <span>02 // WORKOUT STYLE</span>
              {step > 2 && <Check size={13} />}
            </button>
            <button
              type="button"
              className={`quiz-step-pill ${step === 3 ? "active" : ""}`}
              onClick={() => setStep(3)}
            >
              <span>03 // PACE & ADOPT</span>
              {adopted && <Check size={13} />}
            </button>
          </div>

          {step === 1 && (
            <div>
              <h2 className="display" style={{ fontSize: "1.35rem", letterSpacing: "-0.01em" }}>
                WHAT TARGET BODY LOOK ARE YOU BUILDING TOWARD?
              </h2>
              <p style={{ color: "#e4e4e7", fontSize: "0.9rem", marginTop: 4 }}>
                Sets your daily calorie delta and protein ratio automatically.
              </p>
              <div className="quiz-options-grid">
                {BODY_LOOKS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`quiz-option ${bodyLook === opt.id ? "selected" : ""}`}
                    onClick={() => setBodyLook(opt.id)}
                  >
                    <span className="quiz-option-title">{opt.title}</span>
                    <span className="quiz-option-desc">{opt.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="display" style={{ fontSize: "1.35rem", letterSpacing: "-0.01em" }}>
                CHOOSE YOUR PREFERRED WORKOUT STYLE
              </h2>
              <p style={{ color: "#e4e4e7", fontSize: "0.9rem", marginTop: 4 }}>
                Auto-configures your interactive muscle map and gym-anxiety station filters.
              </p>
              <div className="quiz-options-grid">
                {WORKOUT_STYLES.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`quiz-option ${workoutStyle === opt.id ? "selected" : ""}`}
                    onClick={() => setWorkoutStyle(opt.id)}
                  >
                    <span className="quiz-option-title">{opt.title}</span>
                    <span className="quiz-option-desc">{opt.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="display" style={{ fontSize: "1.35rem", letterSpacing: "-0.01em" }}>
                SELECT YOUR PACE & ADOPT YOUR PLAN
              </h2>
              <p style={{ color: "#e4e4e7", fontSize: "0.9rem", marginTop: 4 }}>
                Clicking Adopt My Plan calibrates your workout track, daily macros, and weekly meal cart immediately.
              </p>
              <div className="quiz-options-grid">
                {PACES.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`quiz-option ${pace === opt.id ? "selected" : ""}`}
                    onClick={() => setPace(opt.id)}
                  >
                    <span className="quiz-option-title">{opt.title}</span>
                    <span className="quiz-option-desc">{opt.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="quiz-footer">
            <div className="mono" style={{ fontSize: "0.75rem", color: "#d4d4d8" }}>
              SELECTED: {bodyLook.replace("_", " ").toUpperCase()} ·{" "}
              {workoutStyle.replace(/_/g, " ").toUpperCase()} · {pace.toUpperCase()}
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              {step > 1 && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                >
                  <ChevronLeft size={14} />
                  BACK
                </button>
              )}
              {step < 3 ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                >
                  NEXT STEP
                  <ArrowRight size={14} />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleAdopt}
                >
                  ADOPT MY PLAN
                  <ArrowRight size={16} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
