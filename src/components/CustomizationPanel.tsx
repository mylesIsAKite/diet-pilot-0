import { Sliders } from "lucide-react";
import { PRO_MEAL_LIMIT } from "../lib/tiers";
import type {
  Allergy,
  CookingSkill,
  DietStyle,
  Goal,
  Pace,
  SpiceTolerance,
  UserProfile,
} from "../lib/types";

interface CustomizationPanelProps {
  profile: UserProfile;
  onChange: (next: UserProfile) => void;
}

const GOALS: { id: Goal; label: string }[] = [
  { id: "weight_loss", label: "Weight Loss" },
  { id: "muscle_gain", label: "Muscle Gain" },
  { id: "powerlifting", label: "Powerlifting" },
  { id: "frail_injured", label: "Frail / Injured" },
  { id: "stay_active", label: "Stay Active" },
  { id: "calisthenics", label: "Calisthenics" },
];

const PACES: { id: Pace; label: string }[] = [
  { id: "gentle", label: "Gentle" },
  { id: "steady", label: "Steady" },
  { id: "aggressive", label: "Aggressive" },
];

const DIETS: { id: DietStyle; label: string }[] = [
  { id: "standard", label: "Standard" },
  { id: "high_protein", label: "High-Protein" },
  { id: "keto", label: "Keto" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
  { id: "pescatarian", label: "Pescatarian" },
  { id: "halal", label: "Halal" },
  { id: "kosher", label: "Kosher" },
];

const ALLERGIES: Allergy[] = ["dairy", "gluten", "nuts", "shellfish", "soy"];

const COOKING_SKILLS: { id: CookingSkill; label: string }[] = [
  { id: "no_cook", label: "No-Cook / Microwave" },
  { id: "under_15", label: "Under 15 Min" },
  { id: "under_30", label: "Under 30 Min" },
  { id: "batch_prep", label: "Batch Meal Prep" },
];

const SPICE_LEVELS: SpiceTolerance[] = ["none", "mild", "medium", "hot"];

export function CustomizationPanel({
  profile,
  onChange,
}: CustomizationPanelProps) {
  const update = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) =>
    onChange({ ...profile, [key]: value });

  const toggleAllergy = (allergy: Allergy) => {
    const exists = profile.allergies.includes(allergy);
    update(
      "allergies",
      exists
        ? profile.allergies.filter((a) => a !== allergy)
        : [...profile.allergies, allergy]
    );
  };

  return (
    <aside className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <Sliders size={15} />
          <span>PILOT PARAMETERS</span>
        </div>
        <span className="badge">LIVE</span>
      </div>

      {/* Goal */}
      <div className="field-group">
        <div className="field-label">
          <span>Primary Goal</span>
        </div>
        <div className="chip-grid">
          {GOALS.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`chip ${profile.goal === g.id ? "selected" : ""}`}
              onClick={() => update("goal", g.id)}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* Weight & Pace */}
      <div className="field-group">
        <div className="field-label">
          <span>Body Weight</span>
          <span className="field-value">{profile.weightLbs} lbs</span>
        </div>
        <input
          type="range"
          min={100}
          max={500}
          step={5}
          value={profile.weightLbs}
          onChange={(e) => update("weightLbs", Number(e.target.value))}
          className="range"
        />
        <div className="range-bounds">
          <span>100 lbs</span>
          <span>300 lbs</span>
          <span>500 lbs</span>
        </div>
      </div>

      <div className="field-group">
        <div className="field-label">
          <span>Pace</span>
        </div>
        <div className="chip-grid">
          {PACES.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`chip ${profile.pace === p.id ? "selected" : ""}`}
              onClick={() => update("pace", p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Meals Per Week */}
      <div className="field-group">
        <div className="field-label">
          <span>Weekly Volume Calibrator</span>
          <span className="field-value">
            {profile.mealsPerWeek} meals{" "}
            {profile.mealsPerWeek > PRO_MEAL_LIMIT ? "(BULK)" : "(PRO)"}
          </span>
        </div>
        <input
          type="range"
          min={3}
          max={21}
          step={1}
          value={profile.mealsPerWeek}
          onChange={(e) => update("mealsPerWeek", Number(e.target.value))}
          className="range"
        />
        <div
          className="mono"
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "0.66rem",
            color: "rgba(255,255,255,0.45)",
            marginTop: 4,
          }}
        >
          <span>3</span>
          <span>15 PRO ($14.99) → 16+ BULK ($24.99)</span>
          <span>21 (FULL WK)</span>
        </div>
      </div>

      {/* Diet Style */}
      <div className="field-group">
        <div className="field-label">
          <span>Diet Style</span>
        </div>
        <select
          className="select"
          value={profile.dietStyle}
          onChange={(e) => update("dietStyle", e.target.value as DietStyle)}
        >
          {DIETS.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
      </div>

      {/* Allergies */}
      <div className="field-group">
        <div className="field-label">
          <span>Allergies / Hard Exclusions</span>
        </div>
        <div className="chip-grid">
          {ALLERGIES.map((a) => (
            <button
              key={a}
              type="button"
              className={`chip ${profile.allergies.includes(a) ? "selected" : ""}`}
              onClick={() => toggleAllergy(a)}
            >
              NO {a}
            </button>
          ))}
        </div>
      </div>

      {/* Dislikes */}
      <div className="field-group">
        <div className="field-label">
          <span>Dislikes (comma-separated)</span>
        </div>
        <input
          type="text"
          className="input"
          placeholder="e.g. broccoli, salmon, carrots"
          value={profile.dislikes.join(", ")}
          onChange={(e) =>
            update(
              "dislikes",
              e.target.value
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
            )
          }
        />
      </div>

      {/* Budget Cap & Household */}
      <div className="field-group">
        <div className="field-label">
          <span>Weekly Grocery Budget Cap</span>
          <span className="field-value">${profile.weeklyBudgetUsd}</span>
        </div>
        <input
          type="range"
          min={40}
          max={250}
          step={5}
          value={profile.weeklyBudgetUsd}
          onChange={(e) => update("weeklyBudgetUsd", Number(e.target.value))}
          className="range"
        />
      </div>

      <div className="field-group">
        <div className="field-label">
          <span>Household Size / Servings</span>
          <span className="field-value">
            {profile.householdSize} {profile.householdSize === 1 ? "person" : "people"}
          </span>
        </div>
        <div className="chip-grid">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <button
              key={n}
              type="button"
              className={`chip ${profile.householdSize === n ? "selected" : ""}`}
              onClick={() => update("householdSize", n)}
            >
              {n}×
            </button>
          ))}
        </div>
      </div>

      {/* Cooking Skill & Spice */}
      <div className="field-group">
        <div className="field-label">
          <span>Cooking Skill & Prep Limit</span>
        </div>
        <select
          className="select"
          value={profile.cookingSkill}
          onChange={(e) => update("cookingSkill", e.target.value as CookingSkill)}
        >
          {COOKING_SKILLS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="field-group">
        <div className="field-label">
          <span>Spice Tolerance</span>
        </div>
        <div className="chip-grid">
          {SPICE_LEVELS.map((s) => (
            <button
              key={s}
              type="button"
              className={`chip ${profile.spiceTolerance === s ? "selected" : ""}`}
              onClick={() => update("spiceTolerance", s)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Smart Toggles */}
      <div className="field-group" style={{ marginBottom: 0 }}>
        <div className="field-label">
          <span>System Toggles</span>
        </div>

        <div
          className="toggle-row"
          role="button"
          tabIndex={0}
          onClick={() => update("budgetMode", !profile.budgetMode)}
          onKeyDown={(e) => e.key === "Enter" && update("budgetMode", !profile.budgetMode)}
        >
          <div>
            <div className="toggle-row-title">Smart Weekly Budget Basket</div>
            <div className="toggle-row-sub">
              Overlap 1 protein, 2 veggies, 2 carbs, 3 sauces
            </div>
          </div>
          <div className={`toggle-indicator ${profile.budgetMode ? "on" : ""}`} />
        </div>

        <div
          className="toggle-row"
          role="button"
          tabIndex={0}
          onClick={() => update("pantryStaplesOwned", !profile.pantryStaplesOwned)}
          onKeyDown={(e) =>
            e.key === "Enter" && update("pantryStaplesOwned", !profile.pantryStaplesOwned)
          }
        >
          <div>
            <div className="toggle-row-title">Pantry Staples Owned</div>
            <div className="toggle-row-sub">Skip re-buying oil & dry seasonings</div>
          </div>
          <div
            className={`toggle-indicator ${profile.pantryStaplesOwned ? "on" : ""}`}
          />
        </div>

        <div
          className="toggle-row"
          role="button"
          tabIndex={0}
          onClick={() => update("includeWeeklyDessert", !profile.includeWeeklyDessert)}
          onKeyDown={(e) =>
            e.key === "Enter" && update("includeWeeklyDessert", !profile.includeWeeklyDessert)
          }
        >
          <div>
            <div className="toggle-row-title">Weekly Healthy Dessert</div>
            <div className="toggle-row-sub">
              Include 1 rotating macro dessert in plan &amp; auto-order
            </div>
          </div>
          <div className={`toggle-indicator ${profile.includeWeeklyDessert ? "on" : ""}`} />
        </div>

        <div
          className="toggle-row"
          role="button"
          tabIndex={0}
          onClick={() => update("includeOnTheGoSnacks", !profile.includeOnTheGoSnacks)}
          onKeyDown={(e) =>
            e.key === "Enter" && update("includeOnTheGoSnacks", !profile.includeOnTheGoSnacks)
          }
        >
          <div>
            <div className="toggle-row-title">On-the-Go Snacks</div>
            <div className="toggle-row-sub">
              Include Grab-and-Go + Quick Make-and-Take snacks
            </div>
          </div>
          <div className={`toggle-indicator ${profile.includeOnTheGoSnacks ? "on" : ""}`} />
        </div>

        <div
          className="toggle-row"
          role="button"
          tabIndex={0}
          onClick={() => update("beginnerMode", !profile.beginnerMode)}
          onKeyDown={(e) =>
            e.key === "Enter" && update("beginnerMode", !profile.beginnerMode)
          }
        >
          <div>
            <div className="toggle-row-title">
              Beginner: {profile.beginnerMode ? "ON" : "OFF"}
            </div>
            <div className="toggle-row-sub">
              Extra beginner guidance, simpler workouts &amp; guided machines
            </div>
          </div>
          <div className={`toggle-indicator ${profile.beginnerMode ? "on" : ""}`} />
        </div>
      </div>
    </aside>
  );
}
