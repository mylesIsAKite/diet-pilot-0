import { Activity, Play, Shield } from "lucide-react";
import { useState } from "react";
import { MUSCLE_GROUPS } from "../data/muscles";
import type { Goal, MuscleGroupId } from "../lib/types";

interface MuscleExplorerProps {
  beginnerMode: boolean;
  goal: Goal;
  onToggleBeginnerMode: () => void;
}

export function MuscleExplorer({
  beginnerMode,
  goal,
  onToggleBeginnerMode,
}: MuscleExplorerProps) {
  const [selectedId, setSelectedId] = useState<MuscleGroupId>("chest");
  const selected =
    MUSCLE_GROUPS.find((m) => m.id === selectedId) ?? MUSCLE_GROUPS[0];

  const isMobilityTrack = goal === "frail_injured";

  const sortedExercises = [...selected.exercises].sort((a, b) => {
    if (isMobilityTrack) {
      return Number(b.mobilityFriendly) - Number(a.mobilityFriendly);
    }
    if (beginnerMode) {
      return Number(b.beginnerFriendly) - Number(a.beginnerFriendly);
    }
    return 0;
  });

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <Activity size={16} />
          <span>INTERACTIVE MUSCLE MAP & BEGINNER TRACKS</span>
        </div>
        <button
          type="button"
          className={`btn btn-sm ${beginnerMode ? "btn-primary" : "btn-secondary"}`}
          onClick={onToggleBeginnerMode}
        >
          <Shield size={13} />
          {beginnerMode ? "BEGINNER: ON" : "BEGINNER: OFF"}
        </button>
      </div>

      <div className="muscle-layout">
        <div className="muscle-list">
          {MUSCLE_GROUPS.map((group) => (
            <button
              key={group.id}
              type="button"
              className={`muscle-btn ${group.id === selected.id ? "active" : ""}`}
              onClick={() => setSelectedId(group.id)}
            >
              <span className="display" style={{ fontSize: "0.9rem" }}>
                {group.label.toUpperCase()}
              </span>
              <span className="mono" style={{ fontSize: "0.68rem", opacity: 0.85 }}>
                {group.region}
              </span>
            </button>
          ))}
        </div>

        <div>
          <div
            style={{
              border: "1px solid var(--line-strong)",
              background: "#000000",
              padding: 16,
              marginBottom: 14,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <h3 className="display" style={{ fontSize: "1.2rem" }}>
                {selected.label.toUpperCase()} // {selected.region.toUpperCase()}
              </h3>
              <span className="badge">
                {isMobilityTrack
                  ? "MOBILITY / INJURY-SAFE PRIORITY"
                  : beginnerMode
                    ? "GUIDED MACHINE PRIORITY"
                    : "FULL GYM TRACK"}
              </span>
            </div>
            <p style={{ color: "#e4e4e7", fontSize: "0.88rem", marginTop: 8 }}>
              {selected.beginnerNote}
            </p>
          </div>

          {sortedExercises.map((ex) => (
            <div key={ex.name} className="exercise-card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <h4 className="display" style={{ fontSize: "1rem" }}>
                    {ex.name}
                  </h4>
                  <div className="mono" style={{ fontSize: "0.74rem", color: "#d4d4d8", marginTop: 2 }}>
                    {ex.equipment} · {ex.setsReps}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {ex.beginnerFriendly && (
                    <span className="badge badge-solid">BEGINNER-FRIENDLY</span>
                  )}
                  {ex.mobilityFriendly && (
                    <span className="badge">JOINT-SAFE</span>
                  )}
                  <span className="badge">
                    <Play size={10} />
                    {ex.videoDuration} CUE
                  </span>
                </div>
              </div>

              <ul className="cue-list">
                {ex.formCues.map((cue) => (
                  <li key={cue}>{cue}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
