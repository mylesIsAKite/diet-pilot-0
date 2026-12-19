import { ArrowDownRight, Check, ShieldCheck, Zap } from "lucide-react";
import { TIER_ORDER, TIERS } from "../lib/tiers";
import type { TierId } from "../lib/types";

interface HeroLandingProps {
  activeTier: TierId;
  onSelectTier: (tier: TierId) => void;
  onJumpToWorkspace: () => void;
}

export function HeroLanding({
  activeTier,
  onSelectTier,
  onJumpToWorkspace,
}: HeroLandingProps) {
  return (
    <section className="hero">
      <div className="container">
        <div className="hero-eyebrow">
          <Zap size={12} />
          <span>SYSTEM 0 // NUTRITION + GROCERY + BEGINNER COACHING</span>
        </div>

        <div className="hero-grid">
          <div>
            <h1 className="hero-title">
              MACRO-MATCHED GROCERIES.
              <br />
              ZERO GYM INTIMIDATION.
            </h1>
            <p className="hero-subtitle">
              Diet Pilot 0 turns your goal, budget cap, allergies, and cooking
              speed into a rotating weekly meal system plus a weekly healthy
              dessert — with automatic weekly Instacart &amp; DoorDash grocery
              delivery. Link your card once and groceries order automatically
              every week with no clicking required.
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={onJumpToWorkspace}
              >
                LAUNCH INTERACTIVE PILOT
                <ArrowDownRight size={16} />
              </button>
              <a href="#pricing-overview" className="btn btn-secondary">
                VIEW 3-TIER ARCHITECTURE
              </a>
            </div>
          </div>

          <div className="telemetry-box">
            <div className="telemetry-header">
              <span>ENGINE TELEMETRY</span>
              <span className="badge">V0.1 LOCAL</span>
            </div>
            <div className="stat-row">
              <div className="stat-cell">
                <div className="stat-value">5,760</div>
                <div className="stat-label">MEAL VARIATIONS</div>
              </div>
              <div className="stat-cell">
                <div className="stat-value">AUTO-WK</div>
                <div className="stat-label">INSTACART & DOORDASH</div>
              </div>
              <div className="stat-cell">
                <div className="stat-value">15 / WK</div>
                <div className="stat-label">PRO MEAL CAP</div>
              </div>
              <div className="stat-cell">
                <div className="stat-value">9 ZONES</div>
                <div className="stat-label">BEGINNER MUSCLE MAP</div>
              </div>
            </div>
            <div
              style={{
                marginTop: 14,
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: "0.78rem",
                color: "rgba(255,255,255,0.65)",
              }}
            >
              <ShieldCheck size={15} />
              <span>
                Link card once — automatic weekly Instacart & DoorDash delivery with zero clicking.
              </span>
            </div>
          </div>
        </div>

        <div id="pricing-overview" className="pricing-strip">
          {TIER_ORDER.map((id) => {
            const tier = TIERS[id];
            const isCurrent = activeTier === id;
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
                      onJumpToWorkspace();
                    }}
                  >
                    {isCurrent ? "ACTIVE IN SANDBOX" : `TEST ${tier.name.toUpperCase()}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
