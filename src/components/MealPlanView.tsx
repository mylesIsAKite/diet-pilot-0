import { AlertTriangle, Clock, RefreshCw, Utensils } from "lucide-react";
import type { WeeklyPlanResult } from "../lib/types";

interface MealPlanViewProps {
  plan: WeeklyPlanResult;
  includeWeeklyDessert: boolean;
  includeOnTheGoSnacks: boolean;
  onToggleDessert: () => void;
  onToggleSnacks: () => void;
  onRotateMenu: () => void;
  onOpenCart: () => void;
}

export function MealPlanView({
  plan,
  includeWeeklyDessert,
  includeOnTheGoSnacks,
  onToggleDessert,
  onToggleSnacks,
  onRotateMenu,
  onOpenCart,
}: MealPlanViewProps) {
  const { macros, basketSummary, weeklyDessert, weeklySnacks } = plan;

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <Utensils size={16} />
          <span>ROTATING MEAL PLAN GENERATOR</span>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onRotateMenu}
          >
            <RefreshCw size={13} />
            ROTATE MENU
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onOpenCart}
          >
            OPEN GROCERY CART
          </button>
        </div>
      </div>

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

      {/* Variation & Smart Basket Telemetry */}
      <div
        style={{
          border: "1px solid var(--line)",
          background: "#000000",
          padding: 14,
          marginBottom: 18,
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
            alignItems: "center",
          }}
        >
          <span className="mono" style={{ fontSize: "0.75rem", color: "#e4e4e7" }}>
            LIBRARY MATRIX: {plan.filteredBaseVariations.toLocaleString()} BASE MEALS /{" "}
            {plan.filteredFormatVariations.toLocaleString()} FORMAT VARIATIONS ACTIVE
          </span>
          <span className="badge">
            {basketSummary.mode === "budget"
              ? `SMART BUDGET BASKET · ${basketSummary.uniqueIngredientCount} ITEMS`
              : `VARIETY MODE · ${basketSummary.uniqueIngredientCount} ITEMS`}
          </span>
        </div>

        <div className="mono" style={{ fontSize: "0.72rem", color: "#d4d4d8" }}>
          PROTEINS ({basketSummary.proteinsUsed.length}): {basketSummary.proteinsUsed.join(", ")} ·{" "}
          VEGGIES ({basketSummary.veggiesUsed.length}): {basketSummary.veggiesUsed.join(", ")} ·{" "}
          CARBS ({basketSummary.carbsUsed.length}): {basketSummary.carbsUsed.join(", ")} ·{" "}
          SAUCES ({basketSummary.saucesUsed.length}): {basketSummary.saucesUsed.join(", ")}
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
          background: "#000000",
          padding: 16,
          marginBottom: 14,
          boxShadow: includeWeeklyDessert ? "var(--glow-soft)" : "none",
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
              <span className="mono" style={{ fontSize: "0.72rem", color: "#d4d4d8" }}>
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
              <p style={{ fontSize: "0.84rem", color: "#e4e4e7", marginTop: 4 }}>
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
                background: "#09090b",
              }}
            >
              <span>{weeklyDessert.calories} kcal</span>
              <span>P {weeklyDessert.proteinG}g</span>
              <span>C {weeklyDessert.carbsG}g</span>
              <span>F {weeklyDessert.fatG}g</span>
            </div>
          </div>
        ) : (
          <p className="mono" style={{ fontSize: "0.74rem", color: "#d4d4d8", marginTop: 10 }}>
            EXCLUDED FROM THIS WEEK&apos;S PLAN &amp; AUTOMATIC GROCERY ORDER — MEALS ONLY.
          </p>
        )}
      </div>

      {/* Optional Rotating On-the-Go Snacks */}
      <div
        style={{
          border: includeOnTheGoSnacks ? "1px solid var(--line-strong)" : "1px solid var(--line)",
          background: "#000000",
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
              <span className="mono" style={{ fontSize: "0.72rem", color: "#d4d4d8" }}>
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
                  background: "#09090b",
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
                  <span className="mono" style={{ fontSize: "0.72rem", color: "#d4d4d8" }}>
                    {snack.servingLabel} · ${snack.estimatedCostPerServingUsd.toFixed(2)}
                  </span>
                </div>
                <div className="display" style={{ fontSize: "0.96rem", fontWeight: 600 }}>
                  {snack.name}
                </div>
                <p style={{ fontSize: "0.8rem", color: "#e4e4e7" }}>{snack.description}</p>
                <div className="meal-macros" style={{ borderTop: "1px solid var(--line)", paddingTop: 8 }}>
                  <span>{snack.calories} kcal</span>
                  <span>P {snack.proteinG}g</span>
                  <span>C {snack.carbsG}g</span>
                  <span>F {snack.fatG}g</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mono" style={{ fontSize: "0.74rem", color: "#d4d4d8", marginTop: 10 }}>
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
          </article>
        ))}
      </div>
    </div>
  );
}
