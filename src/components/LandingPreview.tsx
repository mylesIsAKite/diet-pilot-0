import {
  ArrowRight,
  Activity,
  BookOpen,
  Check,
  Flame,
  RefreshCw,
  Shuffle,
  Sliders,
  Sparkles,
  Truck,
} from "lucide-react";
import { useState } from "react";
import { RecipeModal } from "./RecipeModal";
import {
  buildDessertRecipe,
  buildMealComponentsFromSlots,
  buildMealRecipe,
  buildSnackRecipe,
  type RecipeGuide,
} from "../lib/recipeGenerator";
import { CARBS, PROTEINS, SAUCES, VEGGIES } from "../data/ingredients";
import { PRO_MEAL_LIMIT, TIER_ORDER, TIERS } from "../lib/tiers";
import type {
  DietStyle,
  Goal,
  Pace,
  TierId,
  UserProfile,
  WeeklyPlanResult,
} from "../lib/types";

interface LandingPreviewProps {
  profile: UserProfile;
  plan: WeeklyPlanResult;
  onChangeProfile: (next: UserProfile) => void;
  onRotateMenu: () => void;
  onSelectTier: (tier: TierId) => void;
  onOpenSection: (section: "quiz" | "meals" | "cart" | "muscles" | "calories") => void;
}

const PACE_CARDS: { id: Pace; title: string; desc: string }[] = [
  { id: "gentle", title: "Gentle", desc: "±220 kcal/day — zero overwhelm" },
  { id: "steady", title: "Steady", desc: "±400 kcal/day — consistent weekly progress" },
  { id: "aggressive", title: "Aggressive", desc: "±580 kcal/day — locked-in precision" },
];

const GOALS: { id: Goal; label: string }[] = [
  { id: "weight_loss", label: "Weight Loss" },
  { id: "muscle_gain", label: "Muscle Gain" },
  { id: "powerlifting", label: "Powerlifting" },
  { id: "calisthenics", label: "Calisthenics" },
  { id: "stay_active", label: "Stay Active" },
  { id: "frail_injured", label: "Mobility / Safe" },
];

const DIETS: { id: DietStyle; label: string }[] = [
  { id: "high_protein", label: "High-Protein" },
  { id: "standard", label: "Standard" },
  { id: "keto", label: "Keto" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
  { id: "pescatarian", label: "Pescatarian" },
  { id: "halal", label: "Halal" },
  { id: "kosher", label: "Kosher" },
];

const BUDGET_PRESETS = [75, 95, 130];

export function LandingPreview({
  profile,
  plan,
  onChangeProfile,
  onRotateMenu,
  onSelectTier,
  onOpenSection,
}: LandingPreviewProps) {
  const [email, setEmail] = useState("");
  const [joined, setJoined] = useState(false);

  // Interactive 4-slot tap-to-swap indices
  const [pIdx, setPIdx] = useState(0);
  const [vIdx, setVIdx] = useState(0);
  const [cIdx, setCIdx] = useState(0);
  const [sIdx, setSIdx] = useState(0);
  const [recipe, setRecipe] = useState<RecipeGuide | null>(null);
  const household = Math.max(1, profile.householdSize || 1);

  const slotProtein = PROTEINS[pIdx % PROTEINS.length];
  const slotVeggie = VEGGIES[vIdx % VEGGIES.length];
  const slotCarb = CARBS[cIdx % CARBS.length];
  const slotSauce = SAUCES[sIdx % SAUCES.length];

  const shuffleMeal = () => {
    setPIdx((n) => (n + 1 + Math.floor(Math.random() * (PROTEINS.length - 1))) % PROTEINS.length);
    setVIdx((n) => (n + 1 + Math.floor(Math.random() * (VEGGIES.length - 1))) % VEGGIES.length);
    setCIdx((n) => (n + 1 + Math.floor(Math.random() * (CARBS.length - 1))) % CARBS.length);
    setSIdx((n) => (n + 1 + Math.floor(Math.random() * (SAUCES.length - 1))) % SAUCES.length);
  };

  const update = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) =>
    onChangeProfile({ ...profile, [key]: value });

  const calibratorTier: TierId =
    profile.mealsPerWeek > PRO_MEAL_LIMIT ? "bulk" : "pro";
  const calibratorDef = TIERS[calibratorTier];

  const sample5Days = plan.meals.slice(0, 5);

  return (
    <div>
      {/* HERO */}
      <section className="hero">
        <div className="container">
          <div className="hero-eyebrow">
            <Sparkles size={12} />
            <span>DIET PILOT 0 // AUTOMATIC WEEKLY NUTRITION &amp; TRAINING</span>
          </div>

          <div className="hero-grid">
            <div>
              <h1 className="hero-title">
                Look better.
                <br />
                Get stronger.
              </h1>
              <p className="hero-subtitle">
                Macro-matched weekly meal plans, rotating healthy desserts &amp;
                on-the-go snacks, a built-in calorie &amp; macro tracker, beginner
                workouts, and automatic weekly Instacart &amp; DoorDash grocery
                delivery — link your card once and groceries order automatically
                every week with no clicking required.
              </p>

              <form
                className="lp-email-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (email.trim()) setJoined(true);
                }}
              >
                <input
                  type="email"
                  required
                  className="input"
                  placeholder="Enter your email for early access..."
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (joined) setJoined(false);
                  }}
                />
                <button type="submit" className="btn btn-primary">
                  {joined ? "ON THE LIST ✓" : "GET EARLY ACCESS"}
                </button>
              </form>

              <div className="hero-actions" style={{ marginBottom: 0 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={shuffleMeal}
                >
                  <Shuffle size={15} />
                  SHUFFLE MEAL
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => onOpenSection("quiz")}
                >
                  TAKE 60-SEC QUIZ
                  <ArrowRight size={15} />
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => onOpenSection("calories")}
                >
                  <Flame size={15} />
                  CALORIE TRACKER
                </button>
              </div>
            </div>

            {/* Live Hero Telemetry Card */}
            <div className="telemetry-box">
              <div className="telemetry-header">
                <span>LIVE TELEMETRY // SHUFFLED MEAL</span>
                <span className="badge badge-solid">ACTIVE</span>
              </div>

              <div
                style={{
                  border: "1px solid var(--line-strong)",
                  background: "#FFFFFF",
                  padding: 16,
                  marginBottom: 14,
                }}
              >
                <div className="mono" style={{ fontSize: "0.7rem", color: "#2E2E2E", marginBottom: 6 }}>
                  MACRO-SCALED COMBO
                </div>
                <div className="display" style={{ fontSize: "1.12rem", fontWeight: 700 }}>
                  {slotSauce.name.split(" / ")[0]} {slotProtein.name.split(" / ")[0]} Bowl
                </div>
                <div style={{ fontSize: "0.84rem", color: "#1F1F1F", marginTop: 6 }}>
                  {slotProtein.name} · {slotVeggie.name} · {slotCarb.name} · {slotSauce.name}
                </div>
                <div
                  className="mono"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.74rem",
                    marginTop: 12,
                    paddingTop: 10,
                    borderTop: "1px solid var(--line)",
                  }}
                >
                  <span>{plan.macros.perMealCalories} kcal</span>
                  <span>P {plan.macros.perMealProteinG}g</span>
                  <span>C {plan.macros.perMealCarbsG}g</span>
                  <span>F {plan.macros.perMealFatG}g</span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm recipe-btn"
                  style={{ width: "100%", marginTop: 12 }}
                  onClick={() =>
                    setRecipe(
                      buildMealRecipe(
                        buildMealComponentsFromSlots(
                          slotProtein,
                          slotVeggie,
                          slotCarb,
                          slotSauce,
                          { id: "bowl", label: "Macro Bowl" },
                          plan.macros
                        ),
                        profile
                      )
                    )
                  }
                >
                  <BookOpen size={13} />
                  RECIPE
                </button>
              </div>

              <div className="stat-row">
                <div className="stat-cell">
                  <div className="stat-value">1,920+</div>
                  <div className="stat-label">MACRO-SCALED COMBOS</div>
                </div>
                <div className="stat-cell">
                  <div className="stat-value">AUTO-WK</div>
                  <div className="stat-label">INSTACART · DOORDASH</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BUILT-IN FEATURES STRIP */}
      <section id="built-in-features" className="lp-section" aria-label="What Diet Pilot 0 includes">
        <div className="container">
          <div className="lp-section-head">
            <div>
              <div className="lp-section-num">BUILT IN // EVERYTHING IN ONE PILOT</div>
              <h2 className="lp-section-title">Plan, Track &amp; Train</h2>
            </div>
            <span className="badge">INCLUDES CALORIE &amp; MACRO TRACKER</span>
          </div>

          <div className="lp-feature-grid">
            <div className="lp-feature-card">
              <span className="lp-feature-icon">
                <Flame size={18} />
              </span>
              <div className="lp-feature-title">Calorie &amp; Macro Tracker</div>
              <p className="lp-feature-copy">
                A judgment-free daily log with one-tap presets, your plan-linked
                calorie goal, and protein, carb, and fat totals. Log a meal in
                about two seconds.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onOpenSection("calories")}
              >
                OPEN CALORIE TRACKER
                <ArrowRight size={13} />
              </button>
            </div>

            <div className="lp-feature-card">
              <span className="lp-feature-icon">
                <Truck size={18} />
              </span>
              <div className="lp-feature-title">Automatic Weekly Groceries</div>
              <p className="lp-feature-copy">
                Link your card once and your macro-matched groceries order
                automatically every week through Instacart or DoorDash, with
                zero clicking.
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onOpenSection("cart")}
              >
                SEE AUTO-ORDER CART
                <ArrowRight size={13} />
              </button>
            </div>

            <div className="lp-feature-card">
              <span className="lp-feature-icon">
                <Activity size={18} />
              </span>
              <div className="lp-feature-title">Beginner Workouts &amp; Muscle Map</div>
              <p className="lp-feature-copy">
                Beginner-friendly workout tracks, an interactive muscle map, and
                step-by-step exercise form guides so you always know what to do
                next.
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onOpenSection("muscles")}
              >
                EXPLORE MUSCLE MAP
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 01: PACE & CUSTOMIZATION SETTINGS */}
      <section id="section-01" className="lp-section">
        <div className="container">
          <div className="lp-section-head">
            <div>
              <div className="lp-section-num">SECTION 01 // CALIBRATION</div>
              <h2 className="lp-section-title">Pace &amp; Customization Settings</h2>
            </div>
            <span className="badge">LIVE MACRO ENGINE</span>
          </div>

          <div className="lp-pace-grid">
            {PACE_CARDS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`lp-pace-card ${profile.pace === p.id ? "selected" : ""}`}
                onClick={() => update("pace", p.id)}
              >
                <div className="display" style={{ fontWeight: 700, fontSize: "1.05rem", textTransform: "uppercase" }}>
                  {p.title}
                </div>
                <div className="lp-card-sub">{p.desc}</div>
              </button>
            ))}
          </div>

          <div className="panel" style={{ marginBottom: 18 }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 18,
              }}
            >
              <div>
                <div className="field-label">
                  <span>Goal</span>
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

              <div>
                <div className="field-label">
                  <span>Diet Style</span>
                </div>
                <div className="chip-grid">
                  {DIETS.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      className={`chip ${profile.dietStyle === d.id ? "selected" : ""}`}
                      onClick={() => update("dietStyle", d.id)}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="field-label">
                  <span>Weekly Budget Cap</span>
                  <span className="field-value">${profile.weeklyBudgetUsd}/wk</span>
                </div>
                <div className="chip-grid" style={{ marginBottom: 14 }}>
                  {BUDGET_PRESETS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      className={`chip ${profile.weeklyBudgetUsd === amt ? "selected" : ""}`}
                      onClick={() => update("weeklyBudgetUsd", amt)}
                    >
                      ${amt}
                    </button>
                  ))}
                </div>

                <div className="field-label">
                  <span>Quick Toggles</span>
                </div>
                <div className="chip-grid">
                  <button
                    type="button"
                    className={`chip ${profile.beginnerMode ? "selected" : ""}`}
                    onClick={() => update("beginnerMode", !profile.beginnerMode)}
                  >
                    Beginner: {profile.beginnerMode ? "ON" : "OFF"}
                  </button>
                  <button
                    type="button"
                    className={`chip ${profile.includeOnTheGoSnacks ? "selected" : ""}`}
                    onClick={() =>
                      update("includeOnTheGoSnacks", !profile.includeOnTheGoSnacks)
                    }
                  >
                    On-the-Go Snacks: {profile.includeOnTheGoSnacks ? "ON" : "OFF"}
                  </button>
                  <button
                    type="button"
                    className={`chip ${profile.includeWeeklyDessert ? "selected" : ""}`}
                    onClick={() =>
                      update("includeWeeklyDessert", !profile.includeWeeklyDessert)
                    }
                  >
                    Weekly Dessert: {profile.includeWeeklyDessert ? "ON" : "OFF"}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Live Daily Macro Bar */}
          <div className="macro-strip" style={{ marginBottom: 0 }}>
            <div className="macro-card">
              <div className="macro-val">{plan.macros.dailyCalories}</div>
              <div className="macro-sub">DAILY CALORIES</div>
            </div>
            <div className="macro-card">
              <div className="macro-val">{plan.macros.dailyProteinG}g</div>
              <div className="macro-sub">DAILY PROTEIN</div>
            </div>
            <div className="macro-card">
              <div className="macro-val">{plan.macros.dailyCarbsG}g</div>
              <div className="macro-sub">DAILY CARBS</div>
            </div>
            <div className="macro-card">
              <div className="macro-val">{plan.macros.dailyFatG}g</div>
              <div className="macro-sub">DAILY FATS</div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02: THE EATING SYSTEM (1,920+ VARIATIONS) */}
      <section id="section-02" className="lp-section">
        <div className="container">
          <div className="lp-section-head">
            <div>
              <div className="lp-section-num">SECTION 02 // 1,920+ VARIATIONS</div>
              <h2 className="lp-section-title">The Eating System</h2>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={onRotateMenu}
              >
                <RefreshCw size={13} />
                ROTATE WEEKLY PLAN
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onOpenSection("meals")}
              >
                FULL MEAL PLANNER
              </button>
            </div>
          </div>

          {/* Interactive 4-slot tap-to-swap builder */}
          <div className="mono" style={{ fontSize: "0.74rem", color: "#2E2E2E", marginBottom: 10 }}>
            TAP ANY SLOT BELOW TO SWAP INGREDIENTS LIVE (5 PROTEINS × 8 VEGGIES × 6 CARBS × 8 SAUCES = 1,920 BASE MEALS):
          </div>
          <div className="lp-slot-grid">
            <button
              type="button"
              className="lp-slot-btn"
              onClick={() => setPIdx((n) => (n + 1) % PROTEINS.length)}
            >
              <span className="mono" style={{ fontSize: "0.68rem", color: "#2E2E2E" }}>
                01 // PROTEIN (TAP TO SWAP)
              </span>
              <span className="display" style={{ fontSize: "1rem", fontWeight: 700 }}>
                {slotProtein.name}
              </span>
              <span className="mono" style={{ fontSize: "0.72rem", color: "#1F1F1F" }}>
                {slotProtein.proteinPer100g}g P / 100g
              </span>
            </button>

            <button
              type="button"
              className="lp-slot-btn"
              onClick={() => setVIdx((n) => (n + 1) % VEGGIES.length)}
            >
              <span className="mono" style={{ fontSize: "0.68rem", color: "#2E2E2E" }}>
                02 // VEGGIE (TAP TO SWAP)
              </span>
              <span className="display" style={{ fontSize: "1rem", fontWeight: 700 }}>
                {slotVeggie.name}
              </span>
              <span className="mono" style={{ fontSize: "0.72rem", color: "#1F1F1F" }}>
                {slotVeggie.kcalPer100g} kcal / 100g
              </span>
            </button>

            <button
              type="button"
              className="lp-slot-btn"
              onClick={() => setCIdx((n) => (n + 1) % CARBS.length)}
            >
              <span className="mono" style={{ fontSize: "0.68rem", color: "#2E2E2E" }}>
                03 // CARB BASE (TAP TO SWAP)
              </span>
              <span className="display" style={{ fontSize: "1rem", fontWeight: 700 }}>
                {slotCarb.name}
              </span>
              <span className="mono" style={{ fontSize: "0.72rem", color: "#1F1F1F" }}>
                {slotCarb.carbsPer100g}g C / 100g
              </span>
            </button>

            <button
              type="button"
              className="lp-slot-btn"
              onClick={() => setSIdx((n) => (n + 1) % SAUCES.length)}
            >
              <span className="mono" style={{ fontSize: "0.68rem", color: "#2E2E2E" }}>
                04 // SAUCE (TAP TO SWAP)
              </span>
              <span className="display" style={{ fontSize: "1rem", fontWeight: 700 }}>
                {slotSauce.name}
              </span>
              <span className="mono" style={{ fontSize: "0.72rem", color: "#1F1F1F" }}>
                {slotSauce.kcalPer100g} kcal / 100g
              </span>
            </button>
          </div>

          {/* Rotating 5-Day Sample */}
          <div className="mono" style={{ fontSize: "0.74rem", color: "#2E2E2E", marginBottom: 10 }}>
            YOUR ROTATING 5-DAY MENU FROM YOUR ACTIVE PLAN:
          </div>
          <div className="lp-5day-grid">
            {sample5Days.map((m, idx) => (
              <div key={m.id} className="meal-card">
                <div className="meal-meta">
                  <span>DAY 0{idx + 1}</span>
                  <span>{m.prepMinutes}m</span>
                </div>
                <div className="meal-title">{m.title}</div>
                <div style={{ fontSize: "0.78rem", color: "#2E2E2E" }}>
                  {m.protein.item.name.split(" / ")[0]} · {m.veggie.item.name} ·{" "}
                  {m.carb.item.name.split(" / ")[0]}
                </div>
                <div className="meal-macros" style={{ borderTop: "1px solid var(--line)", paddingTop: 8 }}>
                  <span>{m.totalCalories} kcal</span>
                  <span>P {m.totalProteinG}g</span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm recipe-btn"
                  onClick={() => setRecipe(buildMealRecipe(m, profile))}
                >
                  <BookOpen size={13} />
                  RECIPE
                </button>
              </div>
            ))}
          </div>

          {/* Toggleable On-the-Go Snacks + Weekly Healthy Dessert */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
              gap: 14,
              marginBottom: 18,
            }}
          >
            <div className="panel">
              <div className="panel-header" style={{ marginBottom: 12 }}>
                <span className="panel-title">ON-THE-GO SNACKS</span>
                <button
                  type="button"
                  className={`chip ${profile.includeOnTheGoSnacks ? "selected" : ""}`}
                  onClick={() =>
                    update("includeOnTheGoSnacks", !profile.includeOnTheGoSnacks)
                  }
                >
                  {profile.includeOnTheGoSnacks ? "ON" : "OFF"}
                </button>
              </div>
              {profile.includeOnTheGoSnacks && plan.weeklySnacks.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {plan.weeklySnacks.map((snack) => (
                    <div
                      key={snack.id}
                      style={{
                        border: "1px solid var(--line)",
                        background: "#FFFFFF",
                        padding: 12,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                        <span className="badge">
                          {snack.kind === "grab_and_go" ? "GRAB-AND-GO" : "QUICK MAKE-AND-TAKE"}
                        </span>
                        <span className="mono" style={{ fontSize: "0.72rem", color: "#2E2E2E" }}>
                          {snack.calories} kcal · P {snack.proteinG}g
                        </span>
                      </div>
                      <div className="display" style={{ fontWeight: 600, marginTop: 6 }}>
                        {snack.name}
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm recipe-btn"
                        style={{ marginTop: 8 }}
                        onClick={() =>
                          setRecipe(
                            buildSnackRecipe(snack, household, {
                              beginnerMode: profile.beginnerMode,
                            })
                          )
                        }
                      >
                        <BookOpen size={13} />
                        RECIPE
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mono" style={{ fontSize: "0.75rem", color: "#2E2E2E" }}>
                  OFF — Excluded from your weekly plan and automatic grocery order.
                </p>
              )}
            </div>

            <div className="panel">
              <div className="panel-header" style={{ marginBottom: 12 }}>
                <span className="panel-title">WEEKLY HEALTHY DESSERT</span>
                <button
                  type="button"
                  className={`chip ${profile.includeWeeklyDessert ? "selected" : ""}`}
                  onClick={() =>
                    update("includeWeeklyDessert", !profile.includeWeeklyDessert)
                  }
                >
                  {profile.includeWeeklyDessert ? "ON" : "OFF"}
                </button>
              </div>
              {profile.includeWeeklyDessert && plan.weeklyDessert ? (
                <div
                  style={{
                    border: "1px solid var(--line)",
                    background: "#FFFFFF",
                    padding: 14,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <span className="badge badge-solid">1 / WEEK INCLUDED</span>
                    <span className="mono" style={{ fontSize: "0.72rem", color: "#2E2E2E" }}>
                      {plan.weeklyDessert.calories} kcal · P {plan.weeklyDessert.proteinG}g
                    </span>
                  </div>
                  <div className="display" style={{ fontWeight: 700, fontSize: "1.02rem", marginTop: 8 }}>
                    {plan.weeklyDessert.name}
                  </div>
                  <p style={{ fontSize: "0.82rem", color: "#1F1F1F", marginTop: 4 }}>
                    {plan.weeklyDessert.description}
                  </p>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm recipe-btn"
                    style={{ marginTop: 10 }}
                    onClick={() =>
                      plan.weeklyDessert &&
                      setRecipe(
                        buildDessertRecipe(plan.weeklyDessert, household, {
                          beginnerMode: profile.beginnerMode,
                        })
                      )
                    }
                  >
                    <BookOpen size={13} />
                    RECIPE
                  </button>
                </div>
              ) : (
                <p className="mono" style={{ fontSize: "0.75rem", color: "#2E2E2E" }}>
                  OFF — Excluded from your weekly plan and automatic grocery order.
                </p>
              )}
            </div>
          </div>

          {/* Smart Cart Overlap Strip */}
          <div className="banner" style={{ marginBottom: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Truck size={18} />
              <div>
                <div className="mono" style={{ fontSize: "0.76rem", fontWeight: 600 }}>
                  SMART CART OVERLAP · {plan.basketSummary.uniqueIngredientCount} OVERLAPPING GROCERY ITEMS
                </div>
                <div style={{ fontSize: "0.86rem", color: "#1F1F1F", marginTop: 2 }}>
                  Ordered automatically via Instacart or DoorDash — link your card once, groceries arrive every week with zero clicking.
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onOpenSection("cart")}
            >
              INSPECT AUTO-ORDER CART
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 03: WEEKLY VOLUME CALIBRATOR */}
      <section id="section-03" className="lp-section">
        <div className="container">
          <div className="lp-section-head">
            <div>
              <div className="lp-section-num">SECTION 03 // VOLUME CALIBRATOR</div>
              <h2 className="lp-section-title">Weekly Volume Calibrator</h2>
            </div>
            <span className="badge badge-solid">
              <Sliders size={12} />
              15-MEAL PRO CUTOFF
            </span>
          </div>

          <div className="lp-calibrator-box">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div>
                <div className="mono" style={{ fontSize: "0.74rem", color: "#2E2E2E" }}>
                  PLANNED MEALS PER WEEK
                </div>
                <div className="display" style={{ fontSize: "2rem", fontWeight: 700 }}>
                  {profile.mealsPerWeek} MEALS / WK
                </div>
              </div>

              <div style={{ textAlign: "right" }}>
                <div className="mono" style={{ fontSize: "0.72rem", color: "#2E2E2E" }}>
                  AUTO-MATCHED PLAN
                </div>
                <div className="display" style={{ fontSize: "1.4rem", fontWeight: 700 }}>
                  {calibratorDef.name.toUpperCase()} — {calibratorDef.priceLabel}
                </div>
                <div className="mono" style={{ fontSize: "0.72rem", color: "#1F1F1F" }}>
                  {profile.mealsPerWeek > PRO_MEAL_LIMIT
                    ? "16+ meals/week unlocks Bulk Deal full-week automatic delivery"
                    : "Up to 15 meals/week covered by Pro automatic delivery"}
                </div>
              </div>
            </div>

            <input
              type="range"
              min={5}
              max={21}
              step={1}
              value={Math.max(5, profile.mealsPerWeek)}
              onChange={(e) => {
                const nextMeals = Number(e.target.value);
                onChangeProfile({
                  ...profile,
                  mealsPerWeek: nextMeals,
                  activeTier:
                    profile.activeTier === "pro" && nextMeals > PRO_MEAL_LIMIT
                      ? "bulk"
                      : profile.activeTier === "bulk" && nextMeals <= PRO_MEAL_LIMIT
                        ? "pro"
                        : profile.activeTier,
                });
              }}
              className="range"
            />
            <div
              className="mono"
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "0.72rem",
                color: "#2E2E2E",
                marginTop: 8,
              }}
            >
              <span>5 MEALS (PRO $14.99)</span>
              <span>15 MEALS (CUTOFF)</span>
              <span>21 MEALS (BULK DEAL $24.99)</span>
            </div>
          </div>
        </div>
      </section>

      {/* PLANS & PRICING */}
      <section id="pricing-overview" className="lp-section">
        <div className="container">
          <div className="lp-section-head">
            <div>
              <div className="lp-section-num">SECTION 04 // MEMBERSHIP</div>
              <h2 className="lp-section-title">Plans &amp; Pricing</h2>
            </div>
            <span className="badge">4 MEMBERSHIP PLANS</span>
          </div>

          <div className="pricing-strip" style={{ marginTop: 0 }}>
            {TIER_ORDER.map((id) => {
              const tier = TIERS[id];
              const isCurrent = profile.activeTier === id;
              return (
                <div
                  key={tier.id}
                  className={`tier-card ${isCurrent ? "active-tier" : ""}`}
                >
                  <div>
                    <div className="tier-card-top">
                      <div>
                        <div className="tier-name">{tier.name}</div>
                        <div className="tier-sub">{tier.subtitle}</div>
                      </div>
                      <div className="tier-price">{tier.priceLabel}</div>
                    </div>
                    <ul className="tier-list" style={{ marginTop: 16 }}>
                      {tier.highlights.map((h) => (
                        <li key={h}>
                          <Check size={14} style={{ flexShrink: 0, marginTop: 3 }} />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="tier-trigger">{tier.upsellTrigger}</div>
                    <button
                      type="button"
                      className={`btn btn-sm ${isCurrent ? "btn-primary" : "btn-secondary"}`}
                      style={{ width: "100%", marginTop: 12 }}
                      onClick={() => {
                        onSelectTier(tier.id);
                        onOpenSection("cart");
                      }}
                    >
                      {isCurrent ? "CURRENT PLAN" : `CHOOSE ${tier.name.toUpperCase()}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      <RecipeModal recipe={recipe} onClose={() => setRecipe(null)} />
    </div>
  );
}
