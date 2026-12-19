import {
  Camera,
  Check,
  Flame,
  Lock,
  Plus,
  Share2,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  addPrivatePhoto,
  addWeightEntry,
  calculateStreaks,
  deletePrivatePhoto,
  deleteWeightEntry,
  formatDateKey,
  formatWeightDisplay,
  getLast14DateKeys,
  getWeightTrendSummary,
  isDayCheckedIn,
  loadProgressState,
  sanitizeWeightDraft,
  saveProgressState,
  toggleCheckInField,
  type PrivateProgressPhoto,
  type ProgressTrackerState,
  type ProgressWeightUnit,
} from "../lib/progressTracker";
import type { UserProfile } from "../lib/types";

export interface CommunityShareDraft {
  body: string;
  photoDataUrl?: string;
  photoFileName?: string;
}

interface ProgressViewProps {
  profile: UserProfile;
  onShareToCommunity: (draft: CommunityShareDraft) => void;
}

function WeightTrendChart({
  entries,
  goalWeightLbs,
  unit,
}: {
  entries: { dateKey: string; weightLbs: number }[];
  goalWeightLbs: number;
  unit: ProgressWeightUnit;
}) {
  const width = 560;
  const height = 200;
  const padL = 46;
  const padR = 24;
  const padT = 20;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const allVals = [...entries.map((e) => e.weightLbs), goalWeightLbs];
  const minVal = Math.min(...allVals) - 4;
  const maxVal = Math.max(...allVals) + 4;
  const span = Math.max(2, maxVal - minVal);

  const toY = (lbs: number) => padT + ((maxVal - lbs) / span) * plotH;
  const toX = (idx: number) =>
    entries.length <= 1
      ? padL + plotW / 2
      : padL + (idx / (entries.length - 1)) * plotW;

  const goalY = toY(goalWeightLbs);
  const points = entries.map((e, i) => ({ x: toX(i), y: toY(e.weightLbs), ...e }));
  const linePath = points
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");

  const formatAxis = (lbs: number) =>
    unit === "kg"
      ? `${Math.round(lbs * 0.45359237)}kg`
      : `${Math.round(lbs)}lb`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="progress-trend-svg"
      role="img"
      aria-label="Weight trend chart"
    >
      {/* Horizontal guide lines */}
      {[0, 0.5, 1].map((t) => {
        const y = padT + t * plotH;
        const val = maxVal - t * span;
        return (
          <g key={t}>
            <line
              x1={padL}
              y1={y}
              x2={width - padR}
              y2={y}
              stroke="#E0E0E0"
              strokeWidth="1"
            />
            <text
              x={padL - 8}
              y={y + 4}
              textAnchor="end"
              fontSize="10"
              fontWeight="600"
              fill="#3A3A3A"
            >
              {formatAxis(val)}
            </text>
          </g>
        );
      })}

      {/* Dashed goal weight line */}
      <line
        x1={padL}
        y1={goalY}
        x2={width - padR}
        y2={goalY}
        stroke="#000000"
        strokeWidth="1.25"
        strokeDasharray="5 4"
      />
      <text
        x={width - padR}
        y={Math.max(14, goalY - 6)}
        textAnchor="end"
        fontSize="10"
        fontWeight="700"
        fill="#000000"
      >
        GOAL {formatAxis(goalWeightLbs)}
      </text>

      {/* Weight line */}
      {points.length >= 2 && (
        <path
          d={linePath}
          fill="none"
          stroke="#000000"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      {/* Data nodes */}
      {points.map((pt, i) => (
        <g key={pt.dateKey + i}>
          <circle
            cx={pt.x}
            cy={pt.y}
            r={i === points.length - 1 ? 4.5 : 3.5}
            fill={i === points.length - 1 ? "#000000" : "#FFFFFF"}
            stroke="#000000"
            strokeWidth="2"
          />
          {(i === 0 || i === points.length - 1 || points.length <= 5) && (
            <text
              x={pt.x}
              y={height - 10}
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="600"
              fill="#3A3A3A"
            >
              {pt.dateKey.slice(5)}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

export function ProgressView({ profile, onShareToCommunity }: ProgressViewProps) {
  const [state, setState] = useState<ProgressTrackerState>(() => loadProgressState());
  const todayKey = useMemo(() => formatDateKey(), []);
  const last14 = useMemo(() => getLast14DateKeys(todayKey), [todayKey]);

  // Weight log inputs (direct typing only — no spinner arrows)
  const [weightDraft, setWeightDraft] = useState("");
  const [weightNote, setWeightNote] = useState("");
  const [weightError, setWeightError] = useState<string | null>(null);

  // Private photo form
  const [photoCaption, setPhotoCaption] = useState("");
  const [photoWeightDraft, setPhotoWeightDraft] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState("");
  const [photoFileName, setPhotoFileName] = useState("");
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    saveProgressState(state);
  }, [state]);

  const todayEntry = state.checkIns[todayKey] ?? {
    dateKey: todayKey,
    mealsHit: false,
    workoutDone: false,
  };

  const streaks = useMemo(
    () => calculateStreaks(state.checkIns, todayKey),
    [state.checkIns, todayKey]
  );

  const summary = useMemo(
    () => getWeightTrendSummary(state.weightEntries, profile.weightLbs),
    [state.weightEntries, profile.weightLbs]
  );

  const goalWeightLbs = useMemo(() => {
    if (profile.goal === "weight_loss") return Math.max(100, profile.weightLbs - 15);
    if (profile.goal === "muscle_gain" || profile.goal === "powerlifting") {
      return Math.min(500, profile.weightLbs + 10);
    }
    return profile.weightLbs;
  }, [profile.goal, profile.weightLbs]);

  const handleLogWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addWeightEntry(state, {
      weightRaw: weightDraft,
      note: weightNote,
      dateKey: todayKey,
    });
    if (res.error) {
      setWeightError(res.error);
      return;
    }
    setState(res.state);
    setWeightDraft("");
    setWeightNote("");
    setWeightError(null);
  };

  const handleSelectPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Please select an image file (JPG, PNG, or WebP).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoDataUrl(reader.result);
        setPhotoFileName(file.name);
        setPhotoError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSavePrivatePhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoDataUrl) {
      setPhotoError("Choose a progress photo first.");
      return;
    }
    const parsedW = photoWeightDraft.trim() ? Number(photoWeightDraft.trim()) : null;
    const weightLbs =
      parsedW && Number.isFinite(parsedW)
        ? state.weightUnit === "kg"
          ? Math.round((parsedW / 0.45359237) * 10) / 10
          : parsedW
        : summary.currentLbs;

    setState((prev) =>
      addPrivatePhoto(prev, {
        photoDataUrl,
        fileName: photoFileName,
        caption: photoCaption || "Progress check-in",
        weightLbs,
        dateKey: todayKey,
      })
    );
    setPhotoCaption("");
    setPhotoWeightDraft("");
    setPhotoDataUrl("");
    setPhotoFileName("");
    setPhotoError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleShareMilestone = (photo: PrivateProgressPhoto) => {
    const weightTag = photo.weightLbs
      ? ` (${formatWeightDisplay(photo.weightLbs, state.weightUnit)})`
      : "";
    onShareToCommunity({
      body: `${photo.caption}${weightTag} — Logged ${photo.dateKey} on Diet Pilot Ø.`,
      photoDataUrl: photo.photoDataUrl,
      photoFileName: photo.fileName,
    });
  };

  const deltaSign = summary.deltaLbs > 0 ? "+" : "";
  const deltaDisplay =
    state.weightUnit === "kg"
      ? `${deltaSign}${(summary.deltaLbs * 0.45359237).toFixed(1)} kg`
      : `${deltaSign}${summary.deltaLbs.toFixed(1)} lbs`;

  return (
    <div className="progress-shell">
      <div className="progress-header">
        <div>
          <div className="eyebrow">PRIVATE TELEMETRY // ON-DEVICE ONLY</div>
          <h2 className="workout-hub-title">PROGRESS &amp; STREAK TRACKER</h2>
          <p className="muted">
            Log daily consistency, track weight trend against your goal, and keep private
            progress photos stored only on this device.
          </p>
        </div>
        <span className="private-device-badge">
          <Lock size={13} />
          PRIVATE — ONLY ON THIS DEVICE
        </span>
      </div>

      {/* SECTION 1: DAILY CHECK-IN & 14-DAY STREAK */}
      <section className="progress-panel">
        <div className="progress-panel-head">
          <div>
            <div className="eyebrow">TODAY&apos;S 2-TAP CHECK-IN ({todayKey})</div>
            <h3>DAILY CONSISTENCY &amp; STREAK</h3>
          </div>
          <div className="streak-stat-pills">
            <div className="streak-stat-box">
              <span className="streak-stat-num">
                <Flame size={15} /> {streaks.currentStreak}
              </span>
              <span className="streak-stat-label">CURRENT STREAK</span>
            </div>
            <div className="streak-stat-box">
              <span className="streak-stat-num">{streaks.bestStreak}</span>
              <span className="streak-stat-label">BEST STREAK</span>
            </div>
          </div>
        </div>

        <div className="checkin-toggle-grid">
          <button
            type="button"
            className={`checkin-big-btn ${todayEntry.mealsHit ? "active" : ""}`}
            onClick={() =>
              setState((prev) => toggleCheckInField(prev, todayKey, "mealsHit"))
            }
          >
            <span className="checkin-box-mark">
              {todayEntry.mealsHit && <Check size={16} />}
            </span>
            <div>
              <div className="checkin-big-title">MEALS HIT</div>
              <div className="checkin-big-sub">
                {todayEntry.mealsHit
                  ? "Macros & meal plan completed today"
                  : "Tap when you hit today's planned meals"}
              </div>
            </div>
          </button>

          <button
            type="button"
            className={`checkin-big-btn ${todayEntry.workoutDone ? "active" : ""}`}
            onClick={() =>
              setState((prev) => toggleCheckInField(prev, todayKey, "workoutDone"))
            }
          >
            <span className="checkin-box-mark">
              {todayEntry.workoutDone && <Check size={16} />}
            </span>
            <div>
              <div className="checkin-big-title">WORKOUT DONE</div>
              <div className="checkin-big-sub">
                {todayEntry.workoutDone
                  ? "Training session logged today"
                  : "Tap when you finish today's workout"}
              </div>
            </div>
          </button>
        </div>

        {/* 14-Day Monochrome Grid */}
        <div className="streak-grid-wrap">
          <div className="eyebrow">14-DAY CHECK-IN GRID</div>
          <div className="streak-14-grid">
            {last14.map((key) => {
              const c = state.checkIns[key];
              const both = Boolean(c?.mealsHit && c?.workoutDone);
              const partial = isDayCheckedIn(c) && !both;
              const isToday = key === todayKey;
              return (
                <button
                  key={key}
                  type="button"
                  title={`${key}: ${both ? "Meals + Workout" : partial ? "Partial check-in" : "Not logged"}`}
                  className={`streak-day-cell ${both ? "full" : partial ? "partial" : ""} ${isToday ? "today" : ""}`}
                  onClick={() =>
                    setState((prev) => toggleCheckInField(prev, key, "mealsHit"))
                  }
                >
                  <span className="streak-day-num">{key.slice(8)}</span>
                  <span className="streak-day-dot" />
                </button>
              );
            })}
          </div>
          <div className="streak-legend mono">
            <span>■ SOLID = MEALS + WORKOUT</span>
            <span>◧ OUTLINED = 1 OF 2</span>
            <span>□ EMPTY = NOT LOGGED</span>
          </div>
        </div>
      </section>

      {/* SECTION 2: WEIGHT LOG & SVG TREND CHART */}
      <section className="progress-panel">
        <div className="progress-panel-head">
          <div>
            <div className="eyebrow">BODY WEIGHT TELEMETRY</div>
            <h3>WEIGHT LOG &amp; TREND CHART</h3>
          </div>
          <div className="unit-toggle-group">
            <button
              type="button"
              className={`equip-chip ${state.weightUnit === "lbs" ? "active" : ""}`}
              onClick={() => setState((prev) => ({ ...prev, weightUnit: "lbs" }))}
            >
              LBS
            </button>
            <button
              type="button"
              className={`equip-chip ${state.weightUnit === "kg" ? "active" : ""}`}
              onClick={() => setState((prev) => ({ ...prev, weightUnit: "kg" }))}
            >
              KG
            </button>
          </div>
        </div>

        {/* Summary Callouts */}
        <div className="weight-summary-grid">
          <div className="weight-stat-card">
            <span className="weight-stat-label">STARTING</span>
            <span className="weight-stat-val">
              {formatWeightDisplay(summary.startLbs, state.weightUnit)}
            </span>
          </div>
          <div className="weight-stat-card">
            <span className="weight-stat-label">CURRENT</span>
            <span className="weight-stat-val">
              {formatWeightDisplay(summary.currentLbs, state.weightUnit)}
            </span>
          </div>
          <div className="weight-stat-card">
            <span className="weight-stat-label">CHANGE</span>
            <span className="weight-stat-val">
              {summary.deltaLbs <= 0 ? (
                <TrendingDown size={15} />
              ) : (
                <TrendingUp size={15} />
              )}{" "}
              {deltaDisplay}
            </span>
          </div>
          <div className="weight-stat-card">
            <span className="weight-stat-label">GOAL TARGET</span>
            <span className="weight-stat-val">
              {formatWeightDisplay(goalWeightLbs, state.weightUnit)}
            </span>
          </div>
        </div>

        {/* Direct-Type Weight Log Form */}
        <form className="weight-log-form" onSubmit={handleLogWeight}>
          <input
            type="text"
            inputMode="decimal"
            className="tpl-text-input weight-direct-input"
            placeholder={
              state.weightUnit === "kg"
                ? "Type weight (45–227 kg)"
                : "Type weight (100–500 lbs)"
            }
            value={weightDraft}
            onChange={(e) => {
              setWeightDraft(sanitizeWeightDraft(e.target.value));
              setWeightError(null);
            }}
            aria-label="Log weight"
          />
          <input
            type="text"
            className="tpl-text-input weight-note-input"
            placeholder="Optional note (e.g. Morning weigh-in)"
            value={weightNote}
            onChange={(e) => setWeightNote(e.target.value)}
            aria-label="Weight note"
          />
          <button type="submit" className="btn-primary-mono">
            <Plus size={14} />
            LOG WEIGHT
          </button>
        </form>
        {weightError && <div className="tpl-error-hint">{weightError}</div>}

        {/* SVG Chart */}
        <div className="progress-chart-box">
          {state.weightEntries.length === 0 ? (
            <div className="progress-chart-empty">
              <p className="muted">
                Log your first weigh-in above to plot your weight trend against your{" "}
                <strong>{formatWeightDisplay(goalWeightLbs, state.weightUnit)}</strong> goal line.
              </p>
            </div>
          ) : (
            <WeightTrendChart
              entries={state.weightEntries}
              goalWeightLbs={goalWeightLbs}
              unit={state.weightUnit}
            />
          )}
        </div>

        {/* Recent Weight Entries */}
        {state.weightEntries.length > 0 && (
          <div className="weight-history-list">
            {[...state.weightEntries].reverse().slice(0, 7).map((entry) => (
              <div key={entry.id} className="weight-history-row">
                <span className="mono">{entry.dateKey}</span>
                <strong>{formatWeightDisplay(entry.weightLbs, state.weightUnit)}</strong>
                <span className="muted">{entry.note || "Weigh-in logged"}</span>
                <button
                  type="button"
                  className="icon-btn-mono"
                  aria-label="Delete weight entry"
                  onClick={() => setState((prev) => deleteWeightEntry(prev, entry.id))}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 3: PRIVATE PROGRESS PHOTO LOG + SHARE TO COMMUNITY */}
      <section className="progress-panel">
        <div className="progress-panel-head">
          <div>
            <div className="eyebrow">PRIVATE PHOTO VAULT // STORED LOCALLY</div>
            <h3>PROGRESS PHOTOS</h3>
          </div>
          <span className="mono-tag">
            <Lock size={11} /> PRIVATE — ONLY ON THIS DEVICE
          </span>
        </div>

        <form className="photo-log-form" onSubmit={handleSavePrivatePhoto}>
          <div className="photo-form-row">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="photo-file-hidden"
              id="private-progress-photo-input"
              onChange={handleSelectPhoto}
            />
            <label htmlFor="private-progress-photo-input" className="btn-outline-mono">
              <Camera size={14} />
              {photoFileName ? `SELECTED: ${photoFileName}` : "CHOOSE PHOTO"}
            </label>
            <input
              type="text"
              inputMode="decimal"
              className="tpl-text-input"
              style={{ maxWidth: 160 }}
              placeholder={`Weight (${state.weightUnit})`}
              value={photoWeightDraft}
              onChange={(e) => setPhotoWeightDraft(sanitizeWeightDraft(e.target.value))}
            />
          </div>

          <div className="photo-form-row">
            <input
              type="text"
              className="tpl-text-input"
              style={{ flex: 1 }}
              placeholder="Milestone caption (e.g. Week 4 check-in — feeling stronger)"
              value={photoCaption}
              onChange={(e) => setPhotoCaption(e.target.value)}
            />
            <button type="submit" className="btn-primary-mono">
              SAVE PRIVATE PHOTO
            </button>
          </div>

          {photoDataUrl && (
            <div className="photo-draft-preview">
              <img src={photoDataUrl} alt="Selected progress preview" />
            </div>
          )}

          {photoError && <div className="community-error">{photoError}</div>}
                  </form>

        {state.photos.length === 0 ? (
          <div className="progress-chart-empty">
            <span className="muted">
              No private photos saved yet. Add a check-in photo above — it stays strictly on this device unless you tap Share to Community.
            </span>
          </div>
        ) : (
          <div className="private-photo-grid">
            {state.photos.map((photo) => (
              <article key={photo.id} className="private-photo-card">
                <div className="private-photo-img-wrap">
                  <img src={photo.photoDataUrl} alt={photo.caption} />
                  <span className="private-photo-pill">
                    <Lock size={10} /> PRIVATE
                  </span>
                </div>
                <div className="private-photo-meta mono">
                  <span>{photo.dateKey}</span>
                  {photo.weightLbs != null && (
                    <strong>{formatWeightDisplay(photo.weightLbs, state.weightUnit)}</strong>
                  )}
                </div>
                <p className="private-photo-caption">{photo.caption}</p>
                <div className="private-photo-actions">
                  <button
                    type="button"
                    className="btn-primary-mono compact"
                    onClick={() => handleShareMilestone(photo)}
                  >
                    <Share2 size={12} />
                    SHARE TO COMMUNITY
                  </button>
                  <button
                    type="button"
                    className="icon-btn-mono"
                    title="Delete private photo"
                    onClick={() =>
                      setState((prev) => deletePrivatePhoto(prev, photo.id))
                    }
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
