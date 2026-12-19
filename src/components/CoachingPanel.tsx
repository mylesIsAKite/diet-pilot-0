import { Calendar, Check, Lock, PhoneCall } from "lucide-react";
import { TIER_ORDER, TIERS } from "../lib/tiers";
import type { TierAccessEvaluation, TierId } from "../lib/types";

interface CoachingPanelProps {
  tierAccess: TierAccessEvaluation;
  onSelectTier: (tier: TierId) => void;
}

export function CoachingPanel({
  tierAccess,
  onSelectTier,
}: CoachingPanelProps) {
  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <PhoneCall size={16} />
          <span>SUBSCRIPTION TIERS & 1-ON-1 COACHING</span>
        </div>
        <span className="badge badge-solid">
          ACTIVE: {TIERS[tierAccess.activeTier].name.toUpperCase()} ({TIERS[tierAccess.activeTier].priceLabel})
        </span>
      </div>

      {tierAccess.hasCoaching ? (
        <div className="banner">
          <div>
            <div className="mono" style={{ fontSize: "0.78rem", fontWeight: 600 }}>
              PREMIUM 1-ON-1 COACHING ACTIVE
            </div>
            <div style={{ fontSize: "0.88rem", color: "#1F1F1F", marginTop: 4 }}>
              Cadence: <strong>{tierAccess.coachingCadence}</strong>. Includes
              unlimited grocery cart ordering (up to 21 meals/wk) plus custom
              injury, macro, and beginner workout adjustments.
            </div>
          </div>
          <span className="badge badge-solid">
            <Calendar size={12} />
            MONTH 1: 4 WEEKLY CALLS
          </span>
        </div>
      ) : (
        <div className="banner banner-muted">
          <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
            <Lock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div className="mono" style={{ fontSize: "0.78rem", fontWeight: 600 }}>
                1-ON-1 HUMAN COACHING LOCKED ON {TIERS[tierAccess.activeTier].name.toUpperCase()}
              </div>
              <div style={{ fontSize: "0.86rem", color: "#1F1F1F", marginTop: 4 }}>
                Premium ($79–$99/mo) pairs your weekly macro grocery cart with
                weekly 1-on-1 calls in Month 1, stepping down to biweekly or
                monthly check-ins after Month 1.
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onSelectTier("premium")}
          >
            UPGRADE TO PREMIUM
          </button>
        </div>
      )}

      <div className="pricing-strip" style={{ marginTop: 18 }}>
        {TIER_ORDER.map((id) => {
          const t = TIERS[id];
          const active = tierAccess.activeTier === id;
          return (
            <div key={id} className={`tier-card ${active ? "active-tier" : ""}`}>
              <div>
                <div className="tier-card-top">
                  <div>
                    <div className="tier-name">{t.name}</div>
                    <div className="tier-sub">{t.subtitle}</div>
                  </div>
                  <div className="tier-price">{t.priceLabel}</div>
                </div>
                <ul className="tier-list" style={{ marginTop: 14 }}>
                  {t.highlights.map((h) => (
                    <li key={h}>
                      <Check size={13} style={{ flexShrink: 0, marginTop: 3 }} />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${active ? "btn-primary" : "btn-secondary"}`}
                onClick={() => onSelectTier(id)}
              >
                {active ? "ACTIVE TIER" : `SWITCH TO ${t.name.toUpperCase()}`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
