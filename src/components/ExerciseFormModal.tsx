import { AlertTriangle, Sparkles, Wind, X } from "lucide-react";
import { useEffect } from "react";
import { getMuscleGroupLabel } from "../data/muscles";
import {
  getExerciseFormGuide,
  type MovementPattern,
} from "../lib/exerciseFormGuide";
import type { LibraryExercise } from "../lib/types";

interface ExerciseFormModalProps {
  exercise: LibraryExercise | null;
  beginnerMode: boolean;
  onClose: () => void;
}

/** Crisp black-on-white geometric stick-figure START -> FINISH movement diagrams */
function MovementDiagramSvg({ pattern }: { pattern: MovementPattern }) {
  const arrowMarker = (
    <defs>
      <marker
        id="dp0-arrow"
        viewBox="0 0 10 10"
        refX="7"
        refY="5"
        markerWidth="6"
        markerHeight="6"
        orient="auto-start-reverse"
      >
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#000000" />
      </marker>
    </defs>
  );

  // Two clean frames: Left = START (x: 10..150), Right = PEAK/FINISH (x: 190..330)
  const renderPoses = () => {
    switch (pattern) {
      case "horizontal_push":
        return (
          <>
            {/* START: Lying on bench, bar at chest */}
            <line x1="30" y1="106" x2="128" y2="106" stroke="#000000" strokeWidth="3" />
            <circle cx="48" cy="94" r="7" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="56" y1="98" x2="112" y2="98" stroke="#000000" strokeWidth="2.5" />
            <line x1="72" y1="98" x2="64" y2="82" stroke="#000000" strokeWidth="2.2" />
            <line x1="64" y1="82" x2="78" y2="76" stroke="#000000" strokeWidth="2.2" />
            <line x1="64" y1="74" x2="94" y2="74" stroke="#000000" strokeWidth="3.5" />
            <line x1="79" y1="68" x2="79" y2="46" stroke="#000000" strokeWidth="1.8" markerEnd="url(#dp0-arrow)" />
            {/* FINISH: Arms extended overhead */}
            <line x1="210" y1="106" x2="308" y2="106" stroke="#000000" strokeWidth="3" />
            <circle cx="228" cy="94" r="7" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="236" y1="98" x2="292" y2="98" stroke="#000000" strokeWidth="2.5" />
            <line x1="252" y1="98" x2="256" y2="54" stroke="#000000" strokeWidth="2.2" />
            <line x1="240" y1="52" x2="274" y2="52" stroke="#000000" strokeWidth="3.5" />
          </>
        );
      case "vertical_push":
        return (
          <>
            {/* START: Standing, bar at shoulders */}
            <circle cx="80" cy="48" r="8" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="80" y1="56" x2="80" y2="96" stroke="#000000" strokeWidth="2.5" />
            <line x1="80" y1="96" x2="70" y2="128" stroke="#000000" strokeWidth="2.2" />
            <line x1="80" y1="96" x2="90" y2="128" stroke="#000000" strokeWidth="2.2" />
            <line x1="58" y1="62" x2="102" y2="62" stroke="#000000" strokeWidth="3.5" />
            <line x1="80" y1="68" x2="62" y2="62" stroke="#000000" strokeWidth="2.2" />
            <line x1="80" y1="68" x2="98" y2="62" stroke="#000000" strokeWidth="2.2" />
            <line x1="112" y1="64" x2="112" y2="34" stroke="#000000" strokeWidth="1.8" markerEnd="url(#dp0-arrow)" />
            {/* FINISH: Overhead lockout */}
            <circle cx="260" cy="54" r="8" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="260" y1="62" x2="260" y2="98" stroke="#000000" strokeWidth="2.5" />
            <line x1="260" y1="98" x2="250" y2="128" stroke="#000000" strokeWidth="2.2" />
            <line x1="260" y1="98" x2="270" y2="128" stroke="#000000" strokeWidth="2.2" />
            <line x1="248" y1="68" x2="248" y2="32" stroke="#000000" strokeWidth="2.2" />
            <line x1="272" y1="68" x2="272" y2="32" stroke="#000000" strokeWidth="2.2" />
            <line x1="234" y1="32" x2="286" y2="32" stroke="#000000" strokeWidth="3.5" />
          </>
        );
      case "vertical_pull":
        return (
          <>
            {/* START: Arms stretched overhead */}
            <line x1="44" y1="26" x2="116" y2="26" stroke="#000000" strokeWidth="3.5" />
            <line x1="60" y1="26" x2="74" y2="62" stroke="#000000" strokeWidth="2.2" />
            <line x1="100" y1="26" x2="86" y2="62" stroke="#000000" strokeWidth="2.2" />
            <circle cx="80" cy="56" r="7" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="80" y1="63" x2="80" y2="108" stroke="#000000" strokeWidth="2.5" />
            <line x1="116" y1="36" x2="116" y2="74" stroke="#000000" strokeWidth="1.8" markerEnd="url(#dp0-arrow)" />
            {/* FINISH: Bar pulled to collarbone */}
            <line x1="226" y1="68" x2="294" y2="68" stroke="#000000" strokeWidth="3.5" />
            <circle cx="260" cy="54" r="7" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="260" y1="61" x2="260" y2="108" stroke="#000000" strokeWidth="2.5" />
            <line x1="260" y1="68" x2="240" y2="86" stroke="#000000" strokeWidth="2.2" />
            <line x1="240" y1="86" x2="236" y2="68" stroke="#000000" strokeWidth="2.2" />
            <line x1="260" y1="68" x2="280" y2="86" stroke="#000000" strokeWidth="2.2" />
            <line x1="280" y1="86" x2="284" y2="68" stroke="#000000" strokeWidth="2.2" />
          </>
        );
      case "horizontal_pull":
        return (
          <>
            {/* START: Reaching forward */}
            <circle cx="62" cy="50" r="8" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="62" y1="58" x2="62" y2="102" stroke="#000000" strokeWidth="2.5" />
            <line x1="62" y1="102" x2="102" y2="102" stroke="#000000" strokeWidth="2.2" />
            <line x1="62" y1="70" x2="112" y2="70" stroke="#000000" strokeWidth="2.2" />
            <rect x="112" y="64" width="8" height="12" fill="#000000" />
            <line x1="106" y1="52" x2="72" y2="52" stroke="#000000" strokeWidth="1.8" markerEnd="url(#dp0-arrow)" />
            {/* FINISH: Elbow pulled back */}
            <circle cx="242" cy="50" r="8" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="242" y1="58" x2="242" y2="102" stroke="#000000" strokeWidth="2.5" />
            <line x1="242" y1="102" x2="282" y2="102" stroke="#000000" strokeWidth="2.2" />
            <line x1="242" y1="70" x2="220" y2="82" stroke="#000000" strokeWidth="2.2" />
            <line x1="220" y1="82" x2="254" y2="76" stroke="#000000" strokeWidth="2.2" />
            <rect x="254" y="70" width="8" height="12" fill="#000000" />
          </>
        );
      case "squat":
        return (
          <>
            {/* START: Standing tall */}
            <circle cx="80" cy="38" r="8" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="80" y1="46" x2="80" y2="86" stroke="#000000" strokeWidth="2.5" />
            <line x1="80" y1="86" x2="74" y2="128" stroke="#000000" strokeWidth="2.2" />
            <line x1="80" y1="86" x2="86" y2="128" stroke="#000000" strokeWidth="2.2" />
            <line x1="56" y1="50" x2="104" y2="50" stroke="#000000" strokeWidth="3.5" />
            <line x1="112" y1="56" x2="112" y2="96" stroke="#000000" strokeWidth="1.8" markerEnd="url(#dp0-arrow)" />
            {/* FINISH: Parallel squat */}
            <circle cx="268" cy="60" r="8" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="264" y1="68" x2="246" y2="98" stroke="#000000" strokeWidth="2.5" />
            <line x1="246" y1="98" x2="278" y2="98" stroke="#000000" strokeWidth="2.5" />
            <line x1="278" y1="98" x2="272" y2="128" stroke="#000000" strokeWidth="2.2" />
            <line x1="230" y1="128" x2="294" y2="128" stroke="#000000" strokeWidth="1.2" strokeDasharray="3 3" />
          </>
        );
      case "hinge":
        return (
          <>
            {/* START: Tall neutral spine */}
            <circle cx="80" cy="38" r="8" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="80" y1="46" x2="80" y2="86" stroke="#000000" strokeWidth="2.5" />
            <line x1="80" y1="86" x2="80" y2="128" stroke="#000000" strokeWidth="2.2" />
            <line x1="80" y1="56" x2="86" y2="88" stroke="#000000" strokeWidth="2.2" />
            <circle cx="86" cy="92" r="5" fill="#000000" />
            <line x1="68" y1="84" x2="46" y2="84" stroke="#000000" strokeWidth="1.8" markerEnd="url(#dp0-arrow)" />
            {/* FINISH: Hips back, flat spine */}
            <circle cx="288" cy="64" r="8" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="280" y1="68" x2="244" y2="84" stroke="#000000" strokeWidth="2.5" />
            <line x1="244" y1="84" x2="256" y2="128" stroke="#000000" strokeWidth="2.2" />
            <line x1="274" y1="72" x2="270" y2="112" stroke="#000000" strokeWidth="2.2" />
            <circle cx="270" cy="116" r="5" fill="#000000" />
          </>
        );
      case "hip_thrust":
        return (
          <>
            {/* START: Hips lowered */}
            <rect x="26" y="76" width="26" height="44" fill="none" stroke="#000000" strokeWidth="2" />
            <circle cx="52" cy="70" r="7" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="56" y1="78" x2="80" y2="108" stroke="#000000" strokeWidth="2.5" />
            <line x1="80" y1="108" x2="106" y2="92" stroke="#000000" strokeWidth="2.2" />
            <line x1="106" y1="92" x2="110" y2="120" stroke="#000000" strokeWidth="2.2" />
            <line x1="80" y1="100" x2="80" y2="72" stroke="#000000" strokeWidth="1.8" markerEnd="url(#dp0-arrow)" />
            {/* FINISH: Flat tabletop */}
            <rect x="206" y="76" width="26" height="44" fill="none" stroke="#000000" strokeWidth="2" />
            <circle cx="232" cy="70" r="7" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="236" y1="78" x2="294" y2="78" stroke="#000000" strokeWidth="2.5" />
            <line x1="294" y1="78" x2="294" y2="120" stroke="#000000" strokeWidth="2.2" />
          </>
        );
      case "curl":
        return (
          <>
            {/* START: Arm down */}
            <circle cx="76" cy="40" r="8" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="76" y1="48" x2="76" y2="100" stroke="#000000" strokeWidth="2.5" />
            <line x1="76" y1="58" x2="80" y2="98" stroke="#000000" strokeWidth="2.2" />
            <circle cx="80" cy="103" r="5" fill="#000000" />
            <path d="M 94 102 Q 112 80 96 58" fill="none" stroke="#000000" strokeWidth="1.8" markerEnd="url(#dp0-arrow)" />
            {/* FINISH: Forearm curled up */}
            <circle cx="256" cy="40" r="8" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="256" y1="48" x2="256" y2="100" stroke="#000000" strokeWidth="2.5" />
            <line x1="256" y1="58" x2="258" y2="82" stroke="#000000" strokeWidth="2.2" />
            <line x1="258" y1="82" x2="274" y2="62" stroke="#000000" strokeWidth="2.2" />
            <circle cx="277" cy="59" r="5" fill="#000000" />
          </>
        );
      case "tricep_extension":
        return (
          <>
            {/* START: Elbow bent 90 deg */}
            <circle cx="74" cy="40" r="8" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="74" y1="48" x2="74" y2="104" stroke="#000000" strokeWidth="2.5" />
            <line x1="74" y1="58" x2="78" y2="80" stroke="#000000" strokeWidth="2.2" />
            <line x1="78" y1="80" x2="102" y2="76" stroke="#000000" strokeWidth="2.2" />
            <path d="M 108 78 Q 114 96 96 106" fill="none" stroke="#000000" strokeWidth="1.8" markerEnd="url(#dp0-arrow)" />
            {/* FINISH: Straight lockout */}
            <circle cx="254" cy="40" r="8" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="254" y1="48" x2="254" y2="104" stroke="#000000" strokeWidth="2.5" />
            <line x1="254" y1="58" x2="262" y2="106" stroke="#000000" strokeWidth="2.2" />
            <circle cx="263" cy="110" r="4.5" fill="#000000" />
          </>
        );
      case "raise_fly":
        return (
          <>
            {/* START: Arms at sides */}
            <circle cx="80" cy="42" r="8" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="80" y1="50" x2="80" y2="100" stroke="#000000" strokeWidth="2.5" />
            <line x1="80" y1="58" x2="68" y2="94" stroke="#000000" strokeWidth="2.2" />
            <line x1="80" y1="58" x2="92" y2="94" stroke="#000000" strokeWidth="2.2" />
            <path d="M 58 92 Q 44 74 52 56" fill="none" stroke="#000000" strokeWidth="1.6" markerEnd="url(#dp0-arrow)" />
            <path d="M 102 92 Q 116 74 108 56" fill="none" stroke="#000000" strokeWidth="1.6" markerEnd="url(#dp0-arrow)" />
            {/* FINISH: Arms raised to T */}
            <circle cx="260" cy="42" r="8" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="260" y1="50" x2="260" y2="100" stroke="#000000" strokeWidth="2.5" />
            <line x1="224" y1="60" x2="296" y2="60" stroke="#000000" strokeWidth="2.5" />
            <circle cx="222" cy="60" r="4" fill="#000000" />
            <circle cx="298" cy="60" r="4" fill="#000000" />
          </>
        );
      case "calf_raise":
        return (
          <>
            {/* START: Heel dropped */}
            <rect x="64" y="102" width="44" height="22" fill="none" stroke="#000000" strokeWidth="2" />
            <line x1="76" y1="40" x2="76" y2="102" stroke="#000000" strokeWidth="2.5" />
            <line x1="76" y1="102" x2="54" y2="112" stroke="#000000" strokeWidth="2.5" />
            <line x1="118" y1="98" x2="118" y2="66" stroke="#000000" strokeWidth="1.8" markerEnd="url(#dp0-arrow)" />
            {/* FINISH: Tall on toes */}
            <rect x="244" y="102" width="44" height="22" fill="none" stroke="#000000" strokeWidth="2" />
            <line x1="258" y1="28" x2="258" y2="86" stroke="#000000" strokeWidth="2.5" />
            <line x1="258" y1="86" x2="268" y2="102" stroke="#000000" strokeWidth="2.5" />
          </>
        );
      case "core":
        return (
          <>
            {/* START: Neutral brace */}
            <line x1="28" y1="110" x2="132" y2="110" stroke="#000000" strokeWidth="1.5" />
            <circle cx="44" cy="96" r="7" fill="none" stroke="#000000" strokeWidth="2.2" />
            <line x1="52" y1="98" x2="122" y2="102" stroke="#000000" strokeWidth="2.5" />
            <line x1="56" y1="98" x2="56" y2="110" stroke="#000000" strokeWidth="2.2" />
            <line x1="86" y1="88" x2="86" y2="70" stroke="#000000" strokeWidth="1.6" markerEnd="url(#dp0-arrow)" />
            {/* FINISH: Tight brace / flexion */}
            <line x1="208" y1="110" x2="312" y2="110" stroke="#000000" strokeWidth="1.5" />
            <circle cx="228" cy="82" r="7" fill="none" stroke="#000000" strokeWidth="2.2" />
            <path d="M 235 86 Q 262 98 292 84" fill="none" stroke="#000000" strokeWidth="2.5" />
            <line x1="292" y1="84" x2="306" y2="108" stroke="#000000" strokeWidth="2.2" />
          </>
        );
      case "forearm":
      default:
        return (
          <>
            {/* START: Wrist extended */}
            <line x1="34" y1="84" x2="96" y2="84" stroke="#000000" strokeWidth="3" />
            <line x1="96" y1="84" x2="118" y2="96" stroke="#000000" strokeWidth="2.5" />
            <circle cx="122" cy="98" r="6" fill="#000000" />
            <path d="M 122 86 Q 124 68 108 62" fill="none" stroke="#000000" strokeWidth="1.6" markerEnd="url(#dp0-arrow)" />
            {/* FINISH: Wrist flexed */}
            <line x1="214" y1="84" x2="276" y2="84" stroke="#000000" strokeWidth="3" />
            <line x1="276" y1="84" x2="296" y2="66" stroke="#000000" strokeWidth="2.5" />
            <circle cx="300" cy="63" r="6" fill="#000000" />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 340 144"
      className="form-diagram-svg"
      role="img"
      aria-label="Exercise start and finish movement diagram"
    >
      {arrowMarker}
      <rect x="6" y="6" width="148" height="132" fill="#FFFFFF" stroke="#DCDCDC" strokeWidth="1" />
      <rect x="186" y="6" width="148" height="132" fill="#FFFFFF" stroke="#000000" strokeWidth="1.2" />
      <line x1="160" y1="72" x2="180" y2="72" stroke="#000000" strokeWidth="2" markerEnd="url(#dp0-arrow)" />
      {renderPoses()}
    </svg>
  );
}

export function ExerciseFormModal({
  exercise,
  beginnerMode,
  onClose,
}: ExerciseFormModalProps) {
  useEffect(() => {
    if (!exercise) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [exercise, onClose]);

  if (!exercise) return null;

  const guide = getExerciseFormGuide(exercise);

  return (
    <div
      className="recipe-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="recipe-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="form-modal-title"
      >
        <div className="recipe-modal-head">
          <div>
            <div className="recipe-eyebrow">
              FORM VISUAL GUIDE // {guide.patternLabel}
            </div>
            <h2 id="form-modal-title" className="recipe-title display">
              {exercise.name}
            </h2>
            <div className="live-exercise-tags" style={{ marginTop: 6 }}>
              <span className="mono-tag">{getMuscleGroupLabel(exercise.muscleGroup)}</span>
              <span className="mono-tag">{exercise.equipment}</span>
              <span className="mono-tag">{exercise.difficulty}</span>
              <span className="mono-tag">
                {exercise.defaultSets} × {exercise.defaultReps}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="recipe-close-btn"
            onClick={onClose}
            aria-label="Close form guide"
          >
            <X size={16} />
          </button>
        </div>

        {/* Geometric Start -> Finish SVG Diagram */}
        <div className="form-diagram-panel">
          <div className="form-diagram-labels mono">
            <span>{guide.startLabel}</span>
            <span>{guide.finishLabel}</span>
          </div>
          <MovementDiagramSvg pattern={guide.pattern} />
        </div>

        {beginnerMode && exercise.beginnerNote && (
          <div className="recipe-tip recipe-tip-beginner">
            <div className="recipe-tip-label">
              <Sparkles size={12} /> BEGINNER COACHING NOTE
            </div>
            <p>{exercise.beginnerNote}</p>
          </div>
        )}

        <div className="recipe-section">
          <div className="recipe-section-head">
            <h3>SETUP</h3>
          </div>
          <p className="form-guide-copy">{guide.setup}</p>
        </div>

        <div className="recipe-section">
          <div className="recipe-section-head">
            <h3>EXECUTION</h3>
            <span className="mono">{guide.execution.length} STEPS</span>
          </div>
          <ol className="form-steps-list">
            {guide.execution.map((step, i) => (
              <li key={i} className="form-step-item">
                <span className="recipe-step-num">{i + 1}</span>
                <span className="recipe-step-text">{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="recipe-tip">
          <div className="recipe-tip-label">
            <Wind size={12} /> BREATHING
          </div>
          <p>{guide.breathing}</p>
        </div>

        <div className="recipe-section">
          <div className="recipe-section-head">
            <h3>
              <AlertTriangle size={13} /> AVOID THESE MISTAKES
            </h3>
          </div>
          <ul className="form-mistakes-list">
            {guide.mistakes.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </div>

        <div className="recipe-modal-foot">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            BACK TO WORKOUT
          </button>
        </div>
      </div>
    </div>
  );
}
