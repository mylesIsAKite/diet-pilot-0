import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  Lock,
  ShoppingCart,
} from "lucide-react";
import { useState } from "react";
import {
  buildInstacartCartStub,
  buildDoorDashCartStub,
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
  const [showStubJson, setShowStubJson] = useState(false);
  const [copied, setCopied] = useState(false);

  const instacartStub = buildInstacartCartStub(groceryList, profile);
  const doorDashStub = buildDoorDashCartStub(groceryList, profile);
  const activeStub =
    profile.preferredProvider === "instacart" ? instacartStub : doorDashStub;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(activeStub, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <ShoppingCart size={16} />
          <span>AUTOMATIC WEEKLY GROCERY DELIVERY (INSTACART &amp; DOORDASH)</span>
        </div>
        <span className="badge">
          {groceryList.activeItemCount} ITEMS · {groceryList.totalServings} SERVINGS
        </span>
      </div>

      {/* Tier Gating / Upsell Banner */}
      {!tierAccess.canOrderSelectedMeals && tierAccess.upsellReason && (
        <div className="banner">
          <div style={{ display: "flex", alignItems: "flex-start", gap: 12, maxWidth: 640 }}>
            <Lock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div className="mono" style={{ fontSize: "0.78rem", fontWeight: 600 }}>
                {tierAccess.requiresBulkUpgrade
                  ? "15-MEAL PRO CUTOFF REACHED → BULK DEAL REQUIRED"
                  : "GROCERY CART ORDERING LOCKED ON FREE TIER"}
              </div>
              <div style={{ fontSize: "0.86rem", color: "#e4e4e7", marginTop: 4 }}>
                {tierAccess.upsellReason}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onSelectTier(tierAccess.recommendedTier)}
          >
            UNLOCK {tierAccess.recommendedTier.toUpperCase()} IN SANDBOX
          </button>
        </div>
      )}

      {/* Cost & Budget Telemetry */}
      <div className="macro-strip">
        <div className="macro-card">
          <div className="macro-val">${groceryList.estimatedTotalUsd.toFixed(2)}</div>
          <div className="macro-sub">EST. WEEKLY CART</div>
        </div>
        <div className="macro-card">
          <div className="macro-val">${groceryList.estimatedCostPerMealUsd.toFixed(2)}</div>
          <div className="macro-sub">COST PER SERVING</div>
        </div>
        <div className="macro-card">
          <div className="macro-val">
            {groceryList.withinBudget
              ? "ON CAP"
              : `+$${groceryList.overBudgetByUsd.toFixed(2)}`}
          </div>
          <div className="macro-sub">BUDGET CAP (${groceryList.weeklyBudgetUsd})</div>
        </div>
        <div className="macro-card">
          <div className="macro-val">{groceryList.skippedPantryCount}</div>
          <div className="macro-sub">PANTRY STAPLES SKIPPED</div>
        </div>
      </div>

      {/* Provider Selector & Partner Cart Stub Controls */}
      <div
        style={{
          border: "1px solid var(--line-strong)",
          background: "#000000",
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
              INSTACART IDP STUB
            </button>
            <button
              type="button"
              className={`chip ${profile.preferredProvider === "doordash" ? "selected" : ""}`}
              onClick={() => onChangeProvider("doordash")}
            >
              DOORDASH AUTO-ORDER STUB
            </button>
          </div>
          <span className="badge">{activeStub.stubStatus}</span>
        </div>

        <div className="mono" style={{ fontSize: "0.74rem", color: "#d4d4d8", marginBottom: 14 }}>
          {activeStub.method} {activeStub.endpoint}
          <br />
          AUTH: {activeStub.authHeaderNote}
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!tierAccess.canOrderSelectedMeals}
            onClick={() => setShowStubJson(true)}
          >
            <ShoppingCart size={14} />
            {tierAccess.canOrderSelectedMeals
              ? `INSPECT AUTO-WEEKLY ${profile.preferredProvider.toUpperCase()} PAYLOAD`
              : "UPGRADE TO BUILD CART"}
          </button>

          {tierAccess.canOrderSelectedMeals && (
            <a
              href={activeStub.previewUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary btn-sm"
            >
              OPEN STORE SEARCH PREVIEW
              <ExternalLink size={13} />
            </a>
          )}

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowStubJson((v) => !v)}
          >
            <Code2 size={13} />
            {showStubJson ? "HIDE API STUB" : "INSPECT API STUB"}
          </button>

          {showStubJson && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleCopy}
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? "COPIED" : "COPY JSON"}
            </button>
          )}
        </div>

        {showStubJson && (
          <pre className="code-box" style={{ marginTop: 14 }}>
            {JSON.stringify(activeStub, null, 2)}
          </pre>
        )}
      </div>

      {/* Aisle-Grouped Grocery List */}
      {AISLES.map((aisle) => {
        const rows = groceryList.byAisle[aisle];
        if (rows.length === 0) return null;
        return (
          <div key={aisle} className="aisle-block">
            <div className="aisle-header">
              <span>{aisle}</span>
              <span>{rows.length} ITEMS</span>
            </div>
            {rows.map((item) => (
              <div
                key={item.ingredientId}
                className={`grocery-row ${item.skippedAsPantryStaple ? "skipped" : ""}`}
              >
                <div>
                  <span>{item.name}</span>
                  {item.skippedAsPantryStaple && (
                    <span className="mono" style={{ marginLeft: 8, fontSize: "0.7rem" }}>
                      (OWNED PANTRY STAPLE)
                    </span>
                  )}
                </div>
                <span className="mono" style={{ fontSize: "0.8rem", color: "#d4d4d8" }}>
                  {item.displayQuantity}
                </span>
                <span className="mono" style={{ fontSize: "0.82rem", fontWeight: 600 }}>
                  ${item.estimatedCostUsd.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
