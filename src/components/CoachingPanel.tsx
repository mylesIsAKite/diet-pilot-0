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
          <span>Subscription Tiers & 1-On-1 Coaching</span>
        </div>
        <span className="badge badge-solid">
          Active: {TIERS[tierAccess.activeTier].name} ({TIERS[tierAccess.activeTier].priceLabel})
        </span>
      </div>

      {tierAccess.hasCoaching ? (
        <div className="banner">
          <div>
            <div className="mono" style={{ fontSize: "0.78rem", fontWeight: 600 }}>
              Premium 1-On-1 Coaching Active
            </div>
            <div style={{ fontSize: "0.88rem", color: "#1F1F1F", marginTop: 4 }}>
              Cadence: <strong>{tierAccess.coachingCadence}</strong>. Includes
              unlimited grocery cart ordering (up to 21 meals/wk) plus custom
              injury, macro, and beginner workout adjustments.
            </div>
          </div>
          <span className="badge badge-solid">
            <Calendar size={12} />
            Month 1: 4 Weekly Calls
          </span>
        </div>
      ) : (
        <div className="banner banner-muted">
          <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
            <Lock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div className="mono" style={{ fontSize: "0.78rem", fontWeight: 600 }}>
                1-On-1 Human Coaching Locked on {TIERS[tierAccess.activeTier].name}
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
            Upgrade to Premium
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
                {active ? "Active Tier" : `Switch to ${t.name}`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
