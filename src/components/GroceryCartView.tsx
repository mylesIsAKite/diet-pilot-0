import {
  Calendar,
  Clock,
  ExternalLink,
  Lock,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  ShoppingCart,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  computeAdjustedGroceryTotals,
  DELIVERY_DAYS,
  DELIVERY_WINDOWS,
  getNextDeliveryDateLabel,
  loadDeliverySchedule,
  restoreAllSkippedItems,
  saveDeliverySchedule,
  setDeliveryDay,
  setDeliveryWindow,
  togglePauseDelivery,
  toggleSkipGroceryItem,
  type DeliveryScheduleState,
} from "../lib/deliverySchedule";
import {
  buildDoorDashWeeklyDelivery,
  buildInstacartWeeklyDelivery,
} from "../lib/groceryCart";
import type {
  Aisle,
  GroceryListResult,
  TierAccessEvaluation,
  TierId,
  UserProfile,
} from "../lib/types";

interface GroceryCartViewProps {
  groceryList: GroceryListResult;
  profile: UserProfile;
  tierAccess: TierAccessEvaluation;
  onSelectTier: (tier: TierId) => void;
  onChangeProvider: (provider: "instacart" | "doordash") => void;
}

const AISLES: Aisle[] = [
  "Meat & Seafood",
  "Produce",
  "Grains & Bakery",
  "Sauces & Pantry",
  "Healthy Desserts",
  "On-the-Go Snacks",
];

export function GroceryCartView({
  groceryList,
  profile,
  tierAccess,
  onSelectTier,
  onChangeProvider,
}: GroceryCartViewProps) {
  const [schedule, setSchedule] = useState<DeliveryScheduleState>(() =>
    loadDeliverySchedule()
  );

  useEffect(() => {
    saveDeliverySchedule(schedule);
  }, [schedule]);

  const adjusted = useMemo(
    () => computeAdjustedGroceryTotals(groceryList, schedule.skippedItemIds),
    [groceryList, schedule.skippedItemIds]
  );

  const nextDateLabel = useMemo(
    () => getNextDeliveryDateLabel(schedule.day, schedule.pausedThisWeek),
    [schedule.day, schedule.pausedThisWeek]
  );

  const skippedSet = useMemo(
    () => new Set(schedule.skippedItemIds),
    [schedule.skippedItemIds]
  );

  const deliveryOrder =
    profile.preferredProvider === "instacart"
      ? buildInstacartWeeklyDelivery(groceryList, profile)
      : buildDoorDashWeeklyDelivery(groceryList, profile);

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <ShoppingCart size={16} />
          <span>AUTOMATIC WEEKLY GROCERY DELIVERY (INSTACART &amp; DOORDASH)</span>
        </div>
        <span className="badge">
          {adjusted.activeItemCount} ITEMS · {groceryList.totalServings} SERVINGS
        </span>
      </div>

      {!tierAccess.canOrderSelectedMeals && tierAccess.upsellReason && (
        <div className="banner">
          <div style={{ display: "flex", alignItems: "flex-start", gap: 12, maxWidth: 640 }}>
            <Lock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div className="mono" style={{ fontSize: "0.78rem", fontWeight: 700 }}>
                {tierAccess.requiresBulkUpgrade
                  ? "15-MEAL PRO CUTOFF REACHED → BULK DEAL REQUIRED"
                  : "GROCERY CART ORDERING LOCKED ON FREE TIER"}
              </div>
              <div style={{ fontSize: "0.86rem", color: "#1F1F1F", marginTop: 4 }}>
                {tierAccess.upsellReason}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onSelectTier(tierAccess.recommendedTier)}
          >
            UNLOCK {tierAccess.recommendedTier.toUpperCase()}
          </button>
        </div>
      )}

      <div className="macro-strip">
        <div className="macro-card">
          <div className="macro-val">${adjusted.adjustedTotalUsd.toFixed(2)}</div>
          <div className="macro-sub">EST. WEEKLY CART</div>
        </div>
        <div className="macro-card">
          <div className="macro-val">${adjusted.adjustedCostPerMealUsd.toFixed(2)}</div>
          <div className="macro-sub">COST PER SERVING</div>
        </div>
        <div className="macro-card">
          <div className="macro-val">
            {adjusted.withinBudget
              ? "ON CAP"
              : `+$${adjusted.overBudgetByUsd.toFixed(2)}`}
          </div>
          <div className="macro-sub">BUDGET CAP (${groceryList.weeklyBudgetUsd})</div>
        </div>
        <div className="macro-card">
          <div className="macro-val">
            {groceryList.skippedPantryCount + adjusted.skippedThisWeekCount}
          </div>
          <div className="macro-sub">ITEMS SKIPPED</div>
        </div>
      </div>

      <div className="delivery-schedule-panel">
        <div className="delivery-schedule-head">
          <div>
            <div className="eyebrow">
              <Calendar size={12} /> AUTOMATIC DELIVERY SCHEDULE
            </div>
            <div className="delivery-schedule-summary">
              {schedule.pausedThisWeek
                ? `DELIVERY PAUSED FOR THIS WEEK — RESUMES ${nextDateLabel.toUpperCase()} (${schedule.window})`
                : `NEXT AUTOMATIC ORDER: ${nextDateLabel.toUpperCase()} · ${schedule.window}`}
            </div>
          </div>

          <button
            type="button"
            className={`btn btn-sm ${schedule.pausedThisWeek ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setSchedule((prev) => togglePauseDelivery(prev))}
          >
            {schedule.pausedThisWeek ? (
              <>
                <PlayCircle size={14} />
                RESUME DELIVERY
              </>
            ) : (
              <>
                <PauseCircle size={14} />
                PAUSE THIS WEEK
              </>
            )}
          </button>
        </div>

        {schedule.pausedThisWeek && (
          <div className="delivery-paused-strip" role="status">
            <span className="plan-locked-pill">PAUSED</span>
            <span>
              DELIVERY PAUSED FOR THIS WEEK — NO CARD CHARGE UNTIL {nextDateLabel.toUpperCase()} (
              {schedule.window}).
            </span>
          </div>
        )}

        <div className="schedule-controls-grid">
          <div className="schedule-control-block">
            <div className="schedule-control-label">DELIVERY DAY</div>
            <div className="schedule-day-row">
              {DELIVERY_DAYS.map((day) => (
                <button
                  key={day}
                  type="button"
                  className={`equip-chip ${schedule.day === day ? "active" : ""}`}
                  onClick={() => setSchedule((prev) => setDeliveryDay(prev, day))}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          <div className="schedule-control-block">
            <div className="schedule-control-label">
              <Clock size={11} /> TIME WINDOW
            </div>
            <div className="schedule-window-row">
              {DELIVERY_WINDOWS.map((win) => (
                <button
                  key={win}
                  type="button"
                  className={`equip-chip ${schedule.window === win ? "active" : ""}`}
                  onClick={() => setSchedule((prev) => setDeliveryWindow(prev, win))}
                >
                  {win}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          border: "1px solid var(--line-strong)",
          background: "#FFFFFF",
          padding: 16,
          marginBottom: 20,
        }}
      >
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
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className={`chip ${profile.preferredProvider === "instacart" ? "selected" : ""}`}
              onClick={() => onChangeProvider("instacart")}
            >
              INSTACART
            </button>
            <button
              type="button"
              className={`chip ${profile.preferredProvider === "doordash" ? "selected" : ""}`}
              onClick={() => onChangeProvider("doordash")}
            >
              DOORDASH
            </button>
          </div>
          <span className="badge badge-solid">
            {schedule.pausedThisWeek ? "PAUSED THIS WEEK" : "AUTOMATIC WEEKLY DELIVERY"}
          </span>
        </div>

        <div style={{ fontSize: "0.88rem", color: "#2E2E2E", marginBottom: 14, lineHeight: 1.5 }}>
          Your macro-matched weekly basket is delivered automatically every {schedule.day} (
          {schedule.window}) by{" "}
          <strong>
            {profile.preferredProvider === "instacart" ? "Instacart" : "DoorDash"}
          </strong>
          . Link your card once — groceries arrive on autopilot with no weekly clicking.
        </div>

        <div className="delivery-summary-grid">
          <div className="delivery-summary-cell">
            <span className="delivery-summary-label">DELIVERY PARTNER</span>
            <span className="delivery-summary-val">
              {profile.preferredProvider === "instacart" ? "Instacart" : "DoorDash"}
            </span>
          </div>
          <div className="delivery-summary-cell">
            <span className="delivery-summary-label">SCHEDULE</span>
            <span className="delivery-summary-val">
              {schedule.pausedThisWeek
                ? `Paused · Next ${nextDateLabel}`
                : `Every ${schedule.day} · ${schedule.window}`}
            </span>
          </div>
          <div className="delivery-summary-cell">
            <span className="delivery-summary-label">WEEKLY BASKET</span>
            <span className="delivery-summary-val">
              {profile.mealsPerWeek} meals
              {profile.includeWeeklyDessert ? " + healthy dessert" : ""}
              {profile.includeOnTheGoSnacks ? " + on-the-go snacks" : ""}
            </span>
          </div>
          <div className="delivery-summary-cell">
            <span className="delivery-summary-label">HOUSEHOLD</span>
            <span className="delivery-summary-val">
              {profile.householdSize} {profile.householdSize === 1 ? "person" : "people"}
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 14 }}>
          <a
            href={deliveryOrder.storeUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary btn-sm"
          >
            BROWSE {profile.preferredProvider === "instacart" ? "INSTACART" : "DOORDASH"}
            <ExternalLink size={13} />
          </a>
          {adjusted.skippedThisWeekCount > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSchedule((prev) => restoreAllSkippedItems(prev))}
            >
              <RotateCcw size={13} />
              RESTORE {adjusted.skippedThisWeekCount} SKIPPED ITEM
              {adjusted.skippedThisWeekCount === 1 ? "" : "S"}
            </button>
          )}
        </div>
      </div>

      {AISLES.map((aisle) => {
        const items = groceryList.byAisle[aisle] ?? [];
        if (items.length === 0) return null;
        return (
          <div key={aisle} className="aisle-group">
            <div className="aisle-head">
              <span>{aisle}</span>
              <span>{items.length} ITEMS</span>
            </div>
            {items.map((item) => {
              const skippedThisWeek =
                !item.skippedAsPantryStaple && skippedSet.has(item.ingredientId);
              return (
                <div
                  key={item.ingredientId}
                  className={`grocery-row ${
                    item.skippedAsPantryStaple || skippedThisWeek ? "skipped" : ""
                  }`}
                >
                  <div className="grocery-item-left">
                    <span>{item.name}</span>
                    {item.skippedAsPantryStaple && (
                      <span className="badge" style={{ marginLeft: 8 }}>
                        OWNED PANTRY
                      </span>
                    )}
                    {skippedThisWeek && (
                      <span className="badge" style={{ marginLeft: 8 }}>
                        SKIPPED THIS WEEK
                      </span>
                    )}
                  </div>
                  <div className="grocery-item-right">
                    <span className="mono" style={{ fontSize: "0.8rem", color: "#2E2E2E" }}>
                      {item.displayQuantity}
                    </span>
                    <span className="mono" style={{ fontSize: "0.82rem", fontWeight: 700 }}>
                      {item.skippedAsPantryStaple || skippedThisWeek
                        ? "$0.00"
                        : `$${item.estimatedCostUsd.toFixed(2)}`}
                    </span>
                    {!item.skippedAsPantryStaple && (
                      <button
                        type="button"
                        className="skip-item-btn"
                        onClick={() =>
                          setSchedule((prev) =>
                            toggleSkipGroceryItem(prev, item.ingredientId)
                          )
                        }
                      >
                        {skippedThisWeek ? "RESTORE" : "SKIP THIS WEEK"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
