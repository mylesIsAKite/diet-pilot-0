import { BookOpen, Check, Clock, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { RecipeGuide } from "../lib/recipeGenerator";

interface RecipeModalProps {
  recipe: RecipeGuide | null;
  onClose: () => void;
}

export function RecipeModal({ recipe, onClose }: RecipeModalProps) {
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setCheckedIngredients({});
    setCheckedSteps({});
  }, [recipe?.id]);

  useEffect(() => {
    if (!recipe) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [recipe, onClose]);

  if (!recipe) return null;

  const doneSteps = recipe.steps.filter((_, i) => checkedSteps[i]).length;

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
        aria-labelledby="recipe-modal-title"
      >
        <div className="recipe-modal-head">
          <div>
            <div className="recipe-eyebrow">
              <BookOpen size={13} />
              {recipe.eyebrow}
            </div>
            <h2 id="recipe-modal-title" className="recipe-title display">
              {recipe.title}
            </h2>
            <p className="recipe-subtitle">{recipe.subtitle}</p>
          </div>
          <button
            type="button"
            className="recipe-close-btn"
            onClick={onClose}
            aria-label="Close recipe"
          >
            <X size={16} />
          </button>
        </div>

        <div className="recipe-meta-grid">
          <div className="recipe-meta-cell">
            <span className="recipe-meta-label">PREP</span>
            <span className="recipe-meta-value">{recipe.prepMinutes} min</span>
          </div>
          <div className="recipe-meta-cell">
            <span className="recipe-meta-label">COOK</span>
            <span className="recipe-meta-value">{recipe.cookMinutes} min</span>
          </div>
          <div className="recipe-meta-cell">
            <span className="recipe-meta-label">
              <Clock size={11} /> TOTAL
            </span>
            <span className="recipe-meta-value">{recipe.totalMinutes} min</span>
          </div>
          <div className="recipe-meta-cell">
            <span className="recipe-meta-label">
              <Users size={11} /> SERVINGS
            </span>
            <span className="recipe-meta-value">{recipe.servingsLabel}</span>
          </div>
        </div>

        <div className="recipe-macro-strip mono">
          <span>{recipe.macrosPerServing.calories} kcal</span>
          <span>P {recipe.macrosPerServing.proteinG}g</span>
          <span>C {recipe.macrosPerServing.carbsG}g</span>
          <span>F {recipe.macrosPerServing.fatG}g</span>
          <span className="recipe-macro-note">PER SERVING</span>
        </div>

        {recipe.showBeginnerTip && recipe.beginnerTip && (
          <div className="recipe-tip recipe-tip-beginner">
            <div className="recipe-tip-label">BEGINNER TIP</div>
            <p>{recipe.beginnerTip}</p>
          </div>
        )}

        <div className="recipe-section">
          <div className="recipe-section-head">
            <h3>INGREDIENTS</h3>
            <span className="mono">TAP TO CHECK OFF</span>
          </div>
          <ul className="recipe-check-list">
            {recipe.ingredients.map((ing, i) => {
              const checked = Boolean(checkedIngredients[i]);
              return (
                <li key={ing.group + ing.name + i}>
                  <button
                    type="button"
                    className={`recipe-check-row ${checked ? "checked" : ""}`}
                    aria-pressed={checked}
                    onClick={() =>
                      setCheckedIngredients((prev) => ({ ...prev, [i]: !prev[i] }))
                    }
                  >
                    <span className="recipe-checkbox" aria-hidden="true">
                      {checked && <Check size={12} />}
                    </span>
                    <span className="recipe-ing-group mono">{ing.group}</span>
                    <span className="recipe-ing-name">{ing.name}</span>
                    <span className="recipe-ing-amount mono">{ing.amount}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="recipe-section">
          <div className="recipe-section-head">
            <h3>EQUIPMENT</h3>
          </div>
          <div className="recipe-equipment">
            {recipe.equipment.map((item) => (
              <span key={item} className="recipe-equip-chip">
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className="recipe-section">
          <div className="recipe-section-head">
            <h3>STEP-BY-STEP</h3>
            <span className="mono">
              {doneSteps}/{recipe.steps.length} DONE
            </span>
          </div>
          <ol className="recipe-steps">
            {recipe.steps.map((step, i) => {
              const checked = Boolean(checkedSteps[i]);
              return (
                <li key={i}>
                  <button
                    type="button"
                    className={`recipe-step-row ${checked ? "checked" : ""}`}
                    aria-pressed={checked}
                    onClick={() => setCheckedSteps((prev) => ({ ...prev, [i]: !prev[i] }))}
                  >
                    <span className="recipe-step-num" aria-hidden="true">
                      {checked ? <Check size={14} /> : i + 1}
                    </span>
                    <span className="recipe-step-text">{step}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="recipe-tip">
          <div className="recipe-tip-label">STORAGE &amp; REHEAT</div>
          <p>{recipe.storageTip}</p>
        </div>

        <div className="recipe-modal-foot">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            DONE COOKING
          </button>
        </div>
      </div>
    </div>
  );
}
