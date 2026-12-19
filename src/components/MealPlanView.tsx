import {
  AlertTriangle,
  BookOpen,
  Clock,
  RefreshCw,
  Lock,
  LockOpen,
  Shuffle,
  Utensils,
} from "lucide-react";
import { useMemo, useState } from "react";
import { RecipeModal } from "./RecipeModal";
import {
  buildDessertRecipe,
  buildMealComponentsFromSlots,
  buildMealRecipe,
  buildSnackRecipe,
  type RecipeGuide,
} from "../lib/recipeGenerator";
import type { GeneratedMeal } from "../lib/types";
import {
  canModifyPlan,
  type PlanLockState,
  type SlotSelection,
} from "../lib/planLock";
import {
  CARBS,
  KETO_FALLBACK_CARB,
  MEAL_FORMATS,
  PROTEINS,
  SAUCES,
  VEGGIES,
} from "../data/ingredients";
import { filterLibrary } from "../lib/mealGenerator";
import type { UserProfile, WeeklyPlanResult } from "../lib/types";

interface MealPlanViewProps {
  plan: WeeklyPlanResult;
  profile: UserProfile;
  includeWeeklyDessert: boolean;
  includeOnTheGoSnacks: boolean;
  onToggleDessert: () => void;
  onToggleSnacks: () => void;
  onRotateMenu: () => void;
  onOpenCart: () => void;
  planLock: PlanLockState;
  onLockPlan: (slots: SlotSelection) => void;
  onUnlockPlan: () => void;
}

export function MealPlanView({
  plan,
  profile,
  includeWeeklyDessert,
  includeOnTheGoSnacks,
  onToggleDessert,
  onToggleSnacks,
  onRotateMenu,
  onOpenCart,
  planLock,
  onLockPlan,
  onUnlockPlan,
}: MealPlanViewProps) {
  const locked = planLock.locked;
  const editable = canModifyPlan(planLock);
  const { macros, basketSummary, weeklyDessert, weeklySnacks } = plan;

  const filtered = useMemo(() => filterLibrary(profile), [profile]);
  const proteins = filtered.proteins.length > 0 ? filtered.proteins : PROTEINS;
  const veggies = filtered.veggies.length > 0 ? filtered.veggies : VEGGIES;
  const carbs =
    profile.dietStyle === "keto"
      ? [KETO_FALLBACK_CARB]
      : filtered.carbs.length > 0
      ? filtered.carbs
      : CARBS;
  const sauces = filtered.sauces.length > 0 ? filtered.sauces : SAUCES;

  const [slotIdx, setSlotIdx] = useState<SlotSelection>(() => ({ ...planLock.slots }));
  const [recipe, setRecipe] = useState<RecipeGuide | null>(null);
  const household = Math.max(1, profile.householdSize || 1);

  const openMealRecipe = (meal: GeneratedMeal) =>
    setRecipe(buildMealRecipe(meal, profile));

  const swapSlot = (slot: keyof SlotSelection, length: number) => {
    if (!editable) return;
    setSlotIdx((prev) => ({ ...prev, [slot]: (prev[slot] + 1) % length }));
  };

  const activeProtein = proteins[slotIdx.protein % proteins.length];
  const activeVeggie = veggies[slotIdx.veggie % veggies.length];
  const activeCarb = carbs[slotIdx.carb % carbs.length];
  const activeSauce = sauces[slotIdx.sauce % sauces.length];
  const activeFormat = MEAL_FORMATS[slotIdx.format % MEAL_FORMATS.length];

  const openComboRecipe = () =>
    setRecipe(
      buildMealRecipe(
        buildMealComponentsFromSlots(
          activeProtein,
          activeVeggie,
          activeCarb,
          activeSauce,
          activeFormat,
          macros
        ),
        profile
      )
    );

  const handleShuffleMeal = () => {
    if (!editable) return;
    setSlotIdx((prev) => ({
      protein:
        proteins.length > 1
          ? (prev.protein + 1 + Math.floor(Math.random() * (proteins.length - 1))) %
            proteins.length
          : 0,
      veggie:
        veggies.length > 1
          ? (prev.veggie + 1 + Math.floor(Math.random() * (veggies.length - 1))) %
            veggies.length
          : 0,
      carb:
        carbs.length > 1
          ? (prev.carb + 1 + Math.floor(Math.random() * (carbs.length - 1))) %
            carbs.length
          : 0,
      sauce:
        sauces.length > 1
          ? (prev.sauce + 1 + Math.floor(Math.random() * (sauces.length - 1))) %
            sauces.length
          : 0,
      format: (prev.format + 1) % MEAL_FORMATS.length,
    }));
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <Utensils size={16} />
          <span>EATING SYSTEM // ROTATING MEAL PLAN</span>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleShuffleMeal}
            disabled={locked}
            title={locked ? "Unlock plan to shuffle" : undefined}
          >
            <Shuffle size={13} />
            SHUFFLE MEAL
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => editable && onRotateMenu()}
            disabled={locked}
            title={locked ? "Unlock plan to rotate" : undefined}
          >
            <RefreshCw size={13} />
            ROTATE WEEK
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onOpenCart}
          >
            AUTO-DELIVERY CART
          </button>
          {locked ? (
            <button
              type="button"
              className="btn btn-secondary lock-plan-btn"
              onClick={onUnlockPlan}
            >
              <LockOpen size={14} />
              UNLOCK PLAN
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary lock-plan-btn"
              onClick={() => onLockPlan(slotIdx)}
            >
              <Lock size={14} />
              LOCK PLAN
            </button>
          )}
        </div>
      </div>

      {locked && (
        <div className="plan-locked-strip" role="status">
          <span className="plan-locked-pill">
            <Lock size={13} />
            PLAN LOCKED
          </span>
          <span className="plan-locked-text">
            WEEKLY MENU LOCKED — READY FOR AUTOMATIC WEEKLY DELIVERY
          </span>
          {planLock.lockedAtIso && (
            <span className="mono plan-locked-time">
              LOCKED {new Date(planLock.lockedAtIso).toLocaleString("en-US", {
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })}
            </span>
          )}
        </div>
      )}

      {/* Macro Telemetry */}
      <div className="macro-strip">
        <div className="macro-card">
          <div className="macro-val">{macros.dailyCalories}</div>
          <div className="macro-sub">DAILY KCAL ({macros.perMealCalories}/MEAL)</div>
        </div>
        <div className="macro-card">
          <div className="macro-val">{macros.dailyProteinG}g</div>
          <div className="macro-sub">PROTEIN ({macros.perMealProteinG}g/MEAL)</div>
        </div>
        <div className="macro-card">
          <div className="macro-val">{macros.dailyCarbsG}g</div>
          <div className="macro-sub">CARBS ({macros.perMealCarbsG}g/MEAL)</div>
        </div>
        <div className="macro-card">
          <div className="macro-val">{macros.dailyFatG}g</div>
          <div className="macro-sub">FATS ({macros.perMealFatG}g/MEAL)</div>
        </div>
      </div>

      {/* Interactive Eating System Slot Swapper (1,920+ base / 5,760 format variations) */}
      <div className="eating-system-card">
        <div className="eating-system-top">
          <div>
            <div className="mono" style={{ fontSize: "0.72rem", color: "#3A3A3A" }}>
              EATING SYSTEM // TAP ANY SLOT TO SWAP LIVE ·{" "}
              {plan.filteredBaseVariations.toLocaleString()} BASE /{" "}
              {plan.filteredFormatVariations.toLocaleString()} FORMAT VARIATIONS
            </div>
            <h3 className="display" style={{ fontSize: "1.08rem", marginTop: 4 }}>
              {activeSauce.name} {activeProtein.name} {activeFormat.label}
            </h3>
          </div>
          <div className="recipe-btn-row">
            <button
              type="button"
              className="btn btn-primary btn-sm recipe-btn"
              onClick={openComboRecipe}
            >
              <BookOpen size={13} />
              RECIPE
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleShuffleMeal}
              disabled={locked}
              title={locked ? "Unlock plan to shuffle" : undefined}
            >
              {locked ? <Lock size={13} /> : <Shuffle size={13} />}
              {locked ? "PLAN LOCKED" : "SHUFFLE MEAL"}
            </button>
          </div>
        </div>

        <div className="slot-swapper-grid">
          <button
            type="button"
            className={"slot-swap-btn" + (locked ? " locked" : "")}
            onClick={() => swapSlot("protein", proteins.length)}
            disabled={locked}
            aria-disabled={locked}
          >
            <span className="slot-swap-kicker">{locked ? "PROTEIN · LOCKED" : "PROTEIN · TAP TO SWAP"}</span>
            <span className="slot-swap-val">{activeProtein.name}</span>
          </button>
          <button
            type="button"
            className={"slot-swap-btn" + (locked ? " locked" : "")}
            onClick={() => swapSlot("veggie", veggies.length)}
            disabled={locked}
            aria-disabled={locked}
          >
            <span className="slot-swap-kicker">{locked ? "VEGGIE · LOCKED" : "VEGGIE · TAP TO SWAP"}</span>
            <span className="slot-swap-val">{activeVeggie.name}</span>
          </button>
          <button
            type="button"
            className={"slot-swap-btn" + (locked ? " locked" : "")}
            onClick={() => swapSlot("carb", carbs.length)}
            disabled={locked}
            aria-disabled={locked}
          >
            <span className="slot-swap-kicker">{locked ? "CARB · LOCKED" : "CARB · TAP TO SWAP"}</span>
            <span className="slot-swap-val">{activeCarb.name}</span>
          </button>
          <button
            type="button"
            className={"slot-swap-btn" + (locked ? " locked" : "")}
            onClick={() => swapSlot("sauce", sauces.length)}
            disabled={locked}
            aria-disabled={locked}
          >
            <span className="slot-swap-kicker">{locked ? "SAUCE · LOCKED" : "SAUCE · TAP TO SWAP"}</span>
            <span className="slot-swap-val">{activeSauce.name}</span>
          </button>
        </div>

        <div className="eating-system-foot mono">
          <span>
            TARGET PER MEAL: {macros.perMealCalories} KCAL · P {macros.perMealProteinG}G · C{" "}
            {macros.perMealCarbsG}G · F {macros.perMealFatG}G
          </span>
          <span className="badge">
            {basketSummary.mode === "budget"
              ? `SMART BUDGET BASKET · ${basketSummary.uniqueIngredientCount} ITEMS`
              : `VARIETY MODE · ${basketSummary.uniqueIngredientCount} ITEMS`}
          </span>
        </div>
      </div>

      {plan.warnings.length > 0 && (
        <div className="banner banner-muted" style={{ marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "0.84rem" }}>
            <AlertTriangle size={16} />
            <span>{plan.warnings.join(" ")}</span>
          </div>
        </div>
      )}

      {/* Optional Rotating Weekly Healthy Dessert */}
      <div
        style={{
          border: includeWeeklyDessert ? "1px solid var(--fg)" : "1px solid var(--line)",
          background: "#F7F7F7",
          padding: 16,
          marginBottom: 14,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span className={`badge ${includeWeeklyDessert ? "badge-solid" : ""}`}>
              WEEKLY HEALTHY DESSERT: {includeWeeklyDessert ? "ON" : "OFF"}
            </span>
            {includeWeeklyDessert && weeklyDessert && (
              <span className="mono" style={{ fontSize: "0.72rem", color: "#2E2E2E" }}>
                {weeklyDessert.servingLabel} · ${weeklyDessert.estimatedCostPerServingUsd.toFixed(2)}
              </span>
            )}
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onToggleDessert}
          >
            {includeWeeklyDessert ? "TURN OFF DESSERT" : "ADD WEEKLY DESSERT"}
          </button>
        </div>

        {includeWeeklyDessert && weeklyDessert ? (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 16,
              flexWrap: "wrap",
              marginTop: 12,
            }}
          >
            <div>
              <h3 className="display" style={{ fontSize: "1.06rem" }}>
                {weeklyDessert.name}
              </h3>
              <p style={{ fontSize: "0.84rem", color: "#2E2E2E", marginTop: 4 }}>
                {weeklyDessert.description} Auto-included in your weekly Instacart &amp; DoorDash order.
              </p>
            </div>
            <div
              className="mono"
              style={{
                display: "flex",
                gap: 12,
                fontSize: "0.76rem",
                border: "1px solid var(--line-strong)",
                padding: "8px 12px",
                background: "#F2F2F2",
              }}
            >
              <span>{weeklyDessert.calories} kcal</span>
              <span>P {weeklyDessert.proteinG}g</span>
              <span>C {weeklyDessert.carbsG}g</span>
              <span>F {weeklyDessert.fatG}g</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm recipe-btn"
              onClick={() =>
                setRecipe(
                  buildDessertRecipe(weeklyDessert, household, {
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
          <p className="mono" style={{ fontSize: "0.74rem", color: "#3A3A3A", marginTop: 10 }}>
            EXCLUDED FROM THIS WEEK&apos;S PLAN &amp; AUTOMATIC GROCERY ORDER — MEALS ONLY.
          </p>
        )}
      </div>

      {/* Optional Rotating On-the-Go Snacks */}
      <div
        style={{
          border: includeOnTheGoSnacks ? "1px solid var(--line-strong)" : "1px solid var(--line)",
          background: "#F7F7F7",
          padding: 16,
          marginBottom: 18,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span className={`badge ${includeOnTheGoSnacks ? "badge-solid" : ""}`}>
              ON-THE-GO SNACKS: {includeOnTheGoSnacks ? "ON" : "OFF"}
            </span>
            {includeOnTheGoSnacks && (
              <span className="mono" style={{ fontSize: "0.72rem", color: "#2E2E2E" }}>
                GRAB-AND-GO + QUICK MAKE-AND-TAKE · ROTATING WEEKLY
              </span>
            )}
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onToggleSnacks}
          >
            {includeOnTheGoSnacks ? "TURN OFF SNACKS" : "ADD ON-THE-GO SNACKS"}
          </button>
        </div>

        {includeOnTheGoSnacks && weeklySnacks.length > 0 ? (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
              gap: 12,
              marginTop: 12,
            }}
          >
            {weeklySnacks.map((snack) => (
              <div
                key={snack.id}
                style={{
                  border: "1px solid var(--line)",
                  background: "#F2F2F2",
                  padding: 14,
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span className="badge">
                    {snack.kind === "grab_and_go" ? "GRAB-AND-GO" : "QUICK MAKE-AND-TAKE"}
                  </span>
                  <span className="mono" style={{ fontSize: "0.72rem", color: "#2E2E2E" }}>
                    {snack.servingLabel} · ${snack.estimatedCostPerServingUsd.toFixed(2)}
                  </span>
                </div>
                <div className="display" style={{ fontSize: "0.96rem", fontWeight: 600 }}>
                  {snack.name}
                </div>
                <p style={{ fontSize: "0.8rem", color: "#2E2E2E" }}>{snack.description}</p>
                <div className="meal-macros" style={{ borderTop: "1px solid var(--line)", paddingTop: 8 }}>
                  <span>{snack.calories} kcal</span>
                  <span>P {snack.proteinG}g</span>
                  <span>C {snack.carbsG}g</span>
                  <span>F {snack.fatG}g</span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm recipe-btn"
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
          <p className="mono" style={{ fontSize: "0.74rem", color: "#3A3A3A", marginTop: 10 }}>
            EXCLUDED FROM THIS WEEK&apos;S PLAN &amp; AUTOMATIC GROCERY ORDER — MEALS ONLY.
          </p>
        )}
      </div>

      {/* Meal Grid */}
      <div className="meal-grid">
        {plan.meals.map((meal) => (
          <article key={meal.id} className="meal-card">
            <div className="meal-meta">
              <span>{meal.mealSlotLabel}</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <Clock size={11} />
                {meal.prepMinutes}m · ${meal.estimatedCostPerServingUsd.toFixed(2)}
              </span>
            </div>
            <h3 className="meal-title">{meal.title}</h3>
            <ul className="meal-slots">
              <li>
                <span>{meal.protein.item.name}</span>
                <span className="mono">{meal.protein.grams}g</span>
              </li>
              <li>
                <span>{meal.veggie.item.name}</span>
                <span className="mono">{meal.veggie.grams}g</span>
              </li>
              <li>
                <span>{meal.carb.item.name}</span>
                <span className="mono">{meal.carb.grams}g</span>
              </li>
              <li>
                <span>{meal.sauce.item.name}</span>
                <span className="mono">{meal.sauce.grams}g</span>
              </li>
            </ul>
            <div className="meal-macros">
              <span>{meal.totalCalories} kcal</span>
              <span>P {meal.totalProteinG}g</span>
              <span>C {meal.totalCarbsG}g</span>
              <span>F {meal.totalFatG}g</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm recipe-btn meal-recipe-btn"
              onClick={() => openMealRecipe(meal)}
            >
              <BookOpen size={13} />
              RECIPE
            </button>
          </article>
        ))}
      </div>

      <RecipeModal recipe={recipe} onClose={() => setRecipe(null)} />
    </div>
  );
}
