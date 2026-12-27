import { Check, Flame, Link2, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  addEntry,
  addPreset,
  BEGINNER_STAPLE_PRESETS,
  buildPlanPresets,
  computeCalorieProgress,
  computeMacroRows,
  deleteEntry,
  formatDateKey,
  getDayEntries,
  groupBySlot,
  linkGoalToPlan,
  loadCalorieTrackerState,
  MAX_CALORIE_GOAL,
  MEAL_SLOT_LABELS,
  MEAL_SLOTS,
  MIN_CALORIE_GOAL,
  normalizeCalorieGoal,
  resetDay,
  resolveCalorieGoal,
  saveCalorieTrackerState,
  setCustomCalorieGoal,
  sumEntries,
  validateEntryInput,
  type MealSlot,
  type QuickAddPreset,
} from "../lib/calorieTracker";
import type { UserProfile, WeeklyPlanResult } from "../lib/types";

interface CalorieTrackerViewProps {
  profile: UserProfile;
  plan: WeeklyPlanResult;
}

const EMPTY_FORM = {
  name: "",
  calories: "",
  proteinG: "",
  carbsG: "",
  fatG: "",
  slot: "breakfast" as MealSlot,
};

function fmtG(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function CalorieTrackerView({ profile, plan }: CalorieTrackerViewProps) {
  const [state, setState] = useState(() => loadCalorieTrackerState());
  const [todayKey, setTodayKey] = useState(() => formatDateKey());
  const [form, setForm] = useState(EMPTY_FORM);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState("");
  const [goalMessage, setGoalMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [lastAdded, setLastAdded] = useState<string | null>(null);

  useEffect(() => {
    saveCalorieTrackerState(state);
  }, [state]);

  // Roll over to the new day if the tab stays open past midnight.
  useEffect(() => {
    const id = window.setInterval(() => {
      const key = formatDateKey();
      setTodayKey((prev) => (prev === key ? prev : key));
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  const entries = getDayEntries(state, todayKey);
  const totals = useMemo(() => sumEntries(entries), [entries]);
  const grouped = useMemo(() => groupBySlot(entries), [entries]);
  const { goal, linkedToPlan } = resolveCalorieGoal(state, plan.macros);
  const progress = computeCalorieProgress(totals.calories, goal, entries.length);
  const macroRows = computeMacroRows(totals, plan.macros);
  const planPresets = useMemo(() => buildPlanPresets(plan), [plan]);

  const flashAdded = (name: string) => {
    setLastAdded(name);
    window.setTimeout(() => setLastAdded((cur) => (cur === name ? null : cur)), 2200);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateEntryInput(form);
    if (!result.ok) {
      setFormMessage(result.message);
      return;
    }
    setState((prev) => addEntry(prev, todayKey, result.entry));
    setForm({ ...EMPTY_FORM, slot: form.slot });
    setFormMessage(null);
    flashAdded(result.entry.name);
  };

  const handlePreset = (preset: QuickAddPreset) => {
    setState((prev) => addPreset(prev, todayKey, preset));
    flashAdded(preset.name);
  };

  const handleDelete = (id: string) => {
    setState((prev) => deleteEntry(prev, todayKey, id));
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setState((prev) => resetDay(prev, todayKey));
    setConfirmReset(false);
  };

  const startEditGoal = () => {
    setGoalDraft(String(goal));
    setGoalMessage(null);
    setEditingGoal(true);
  };

  const saveGoal = (e: FormEvent) => {
    e.preventDefault();
    const normalized = normalizeCalorieGoal(goalDraft);
    if (normalized === null) {
      setGoalMessage(
        `Pick a goal between ${MIN_CALORIE_GOAL.toLocaleString()} and ${MAX_CALORIE_GOAL.toLocaleString()} kcal.`
      );
      return;
    }
    setState((prev) => setCustomCalorieGoal(prev, normalized));
    setEditingGoal(false);
    setGoalMessage(null);
  };

  const relinkGoal = () => {
    setState((prev) => linkGoalToPlan(prev));
    setEditingGoal(false);
    setGoalMessage(null);
  };

  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="calorie-shell">
      <div className="progress-header">
        <div>
          <div className="eyebrow">DAILY FUEL LOG // JUDGMENT-FREE</div>
          <h2 className="workout-hub-title">CALORIE &amp; MACRO TRACKER</h2>
          <p className="muted">
            Log meals and snacks in seconds, see calories and protein, carbs, and fat add up
            against your Diet Pilot 0 targets. Your log stays saved on this device.
          </p>
        </div>
        <span className="private-device-badge">{todayLabel.toUpperCase()}</span>
      </div>

      {/* DAILY GOAL + PROGRESS */}
      <section className="progress-panel calorie-summary" aria-label="Daily calorie progress">
        <div className="calorie-summary-grid">
          <div className="calorie-ring-block">
            <div className="calorie-big-number display">{progress.consumed.toLocaleString()}</div>
            <div className="calorie-big-label mono">KCAL CONSUMED</div>
          </div>

          <div className="calorie-progress-block">
            <div className="calorie-goal-row">
              <div>
                <div className="eyebrow">DAILY CALORIE GOAL</div>
                {!editingGoal ? (
                  <div className="calorie-goal-value">
                    <span className="display">{goal.toLocaleString()} kcal</span>
                    <span className="badge">
                      {linkedToPlan ? (
                        <>
                          <Link2 size={11} /> LINKED TO YOUR PLAN
                        </>
                      ) : (
                        "CUSTOM GOAL"
                      )}
                    </span>
                  </div>
                ) : (
                  <form className="calorie-goal-edit" onSubmit={saveGoal}>
                    <input
                      className="input"
                      type="text"
                      inputMode="numeric"
                      aria-label="Daily calorie goal"
                      value={goalDraft}
                      autoFocus
                      onChange={(e) => setGoalDraft(e.target.value)}
                    />
                    <button type="submit" className="btn btn-primary btn-sm">
                      <Check size={13} /> SAVE
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setEditingGoal(false)}
                    >
                      <X size={13} /> CANCEL
                    </button>
                  </form>
                )}
                {goalMessage && <div className="calorie-note mono">{goalMessage}</div>}
              </div>

              {!editingGoal && (
                <div className="calorie-goal-actions">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={startEditGoal}>
                    <Pencil size={12} /> EDIT GOAL
                  </button>
                  {!linkedToPlan && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={relinkGoal}>
                      <Link2 size={12} /> USE PLAN TARGET ({plan.macros.dailyCalories.toLocaleString()})
                    </button>
                  )}
                </div>
              )}
            </div>

            <div
              className={`calorie-bar ${progress.status === "over" ? "is-over" : ""}`}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={progress.goal}
              aria-valuenow={Math.min(progress.consumed, progress.goal)}
              aria-label="Calories consumed toward daily goal"
            >
              <div className="calorie-bar-fill" style={{ width: `${progress.percent}%` }} />
            </div>

            <div className="calorie-bar-meta mono">
              <span>{progress.percent}% OF GOAL</span>
              <span>
                {progress.remaining >= 0
                  ? `${progress.remaining.toLocaleString()} KCAL LEFT`
                  : `${Math.abs(progress.remaining).toLocaleString()} KCAL PAST GOAL`}
              </span>
            </div>

            <div className="calorie-feedback" aria-live="polite">
              <div className="calorie-feedback-headline display">{progress.headline}</div>
              <div className="calorie-feedback-message">{progress.message}</div>
            </div>
          </div>
        </div>

        <div className="calorie-macro-grid">
          {macroRows.map((row) => (
            <div key={row.key} className="calorie-macro-card">
              <div className="calorie-macro-top mono">
                <span>{row.label.toUpperCase()}</span>
                <span>
                  {fmtG(row.consumed)}g / {row.target}g
                </span>
              </div>
              <div className="calorie-macro-bar" aria-hidden="true">
                <div className="calorie-macro-fill" style={{ width: `${row.percent}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="calorie-columns">
        {/* QUICK ADD + FORM */}
        <section className="progress-panel">
          <div className="progress-panel-head">
            <div>
              <div className="eyebrow">ONE-TAP LOGGING</div>
              <h3>QUICK ADD</h3>
            </div>
            {lastAdded && (
              <span className="badge badge-solid" aria-live="polite">
                <Check size={11} /> LOGGED {lastAdded.toUpperCase()}
              </span>
            )}
          </div>

          {planPresets.length > 0 && (
            <>
              <div className="calorie-preset-label mono">FROM YOUR DIET PILOT 0 PLAN</div>
              <div className="calorie-preset-grid">
                {planPresets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="calorie-preset-btn"
                    onClick={() => handlePreset(p)}
                    aria-label={`Log ${p.name}, ${p.calories} calories`}
                  >
                    <span className="calorie-preset-name">{p.name}</span>
                    <span className="calorie-preset-meta mono">
                      {p.calories} kcal · P {fmtG(p.proteinG)}g
                    </span>
                    <Plus size={14} className="calorie-preset-plus" />
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="calorie-preset-label mono">
            HIGH-PROTEIN BEGINNER STAPLES{profile.beginnerMode ? " · BEGINNER MODE" : ""}
          </div>
          <div className="calorie-preset-grid">
            {BEGINNER_STAPLE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="calorie-preset-btn"
                onClick={() => handlePreset(p)}
                aria-label={`Log ${p.name}, ${p.calories} calories`}
              >
                <span className="calorie-preset-name">{p.name}</span>
                <span className="calorie-preset-meta mono">
                  {p.calories} kcal · P {fmtG(p.proteinG)}g
                </span>
                <Plus size={14} className="calorie-preset-plus" />
              </button>
            ))}
          </div>

          <div className="calorie-form-divider mono">OR LOG ANYTHING ELSE</div>

          <form className="calorie-form" onSubmit={handleSubmit} noValidate>
            <div className="calorie-form-row">
              <label className="calorie-field calorie-field-grow">
                <span className="mono">ITEM</span>
                <input
                  className="input"
                  type="text"
                  placeholder="e.g. Turkey sandwich"
                  value={form.name}
                  maxLength={80}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>
              <label className="calorie-field">
                <span className="mono">CALORIES</span>
                <input
                  className="input"
                  type="text"
                  inputMode="decimal"
                  placeholder="kcal"
                  value={form.calories}
                  onChange={(e) => setForm({ ...form, calories: e.target.value })}
                />
              </label>
            </div>

            <div className="calorie-form-row">
              <label className="calorie-field">
                <span className="mono">PROTEIN (G) · OPTIONAL</span>
                <input
                  className="input"
                  type="text"
                  inputMode="decimal"
                  placeholder="0"
                  value={form.proteinG}
                  onChange={(e) => setForm({ ...form, proteinG: e.target.value })}
                />
              </label>
              <label className="calorie-field">
                <span className="mono">CARBS (G) · OPTIONAL</span>
                <input
                  className="input"
                  type="text"
                  inputMode="decimal"
                  placeholder="0"
                  value={form.carbsG}
                  onChange={(e) => setForm({ ...form, carbsG: e.target.value })}
                />
              </label>
              <label className="calorie-field">
                <span className="mono">FAT (G) · OPTIONAL</span>
                <input
                  className="input"
                  type="text"
                  inputMode="decimal"
                  placeholder="0"
                  value={form.fatG}
                  onChange={(e) => setForm({ ...form, fatG: e.target.value })}
                />
              </label>
            </div>

            <div className="calorie-slot-row" role="group" aria-label="Meal slot">
              {MEAL_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  className={`chip ${form.slot === slot ? "selected" : ""}`}
                  aria-pressed={form.slot === slot}
                  onClick={() => setForm({ ...form, slot })}
                >
                  {MEAL_SLOT_LABELS[slot]}
                </button>
              ))}
            </div>

            {formMessage && (
              <div className="calorie-note mono" role="status">
                {formMessage}
              </div>
            )}

            <button type="submit" className="btn btn-primary">
              <Plus size={15} /> ADD TO TODAY
            </button>
          </form>
        </section>

        {/* TODAY'S LOG */}
        <section className="progress-panel">
          <div className="progress-panel-head">
            <div>
              <div className="eyebrow">
                {entries.length} {entries.length === 1 ? "ENTRY" : "ENTRIES"} · {todayKey}
              </div>
              <h3>TODAY&apos;S LOG</h3>
            </div>
            {entries.length > 0 && (
              <div className="calorie-reset-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleReset}
                >
                  <RotateCcw size={12} /> {confirmReset ? "CONFIRM RESET" : "RESET DAY"}
                </button>
                {confirmReset && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setConfirmReset(false)}
                  >
                    KEEP
                  </button>
                )}
              </div>
            )}
          </div>

          {entries.length === 0 ? (
            <div className="progress-chart-empty calorie-empty">
              <Flame size={18} />
              <span>Nothing logged yet today. Tap a quick-add preset to try it in two seconds.</span>
            </div>
          ) : (
            <div className="calorie-log">
              {MEAL_SLOTS.map((slot) => {
                const list = grouped[slot];
                if (list.length === 0) return null;
                const slotTotals = sumEntries(list);
                return (
                  <div key={slot} className="calorie-slot-group">
                    <div className="calorie-slot-head mono">
                      <span>{MEAL_SLOT_LABELS[slot].toUpperCase()}</span>
                      <span>{slotTotals.calories.toLocaleString()} KCAL</span>
                    </div>
                    <ul className="calorie-entry-list">
                      {list.map((entry) => (
                        <li key={entry.id} className="calorie-entry">
                          <div className="calorie-entry-main">
                            <div className="calorie-entry-name">{entry.name}</div>
                            <div className="calorie-entry-macros mono">
                              P {fmtG(entry.proteinG)}g · C {fmtG(entry.carbsG)}g · F {fmtG(entry.fatG)}g
                            </div>
                          </div>
                          <div className="calorie-entry-kcal mono">{entry.calories.toLocaleString()} kcal</div>
                          <button
                            type="button"
                            className="calorie-delete-btn"
                            onClick={() => handleDelete(entry.id)}
                            aria-label={`Delete ${entry.name}`}
                            title="Delete entry"
                          >
                            <Trash2 size={14} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}

              <div className="calorie-log-total mono">
                <span>TOTAL TODAY</span>
                <span>
                  {totals.calories.toLocaleString()} kcal · P {fmtG(totals.proteinG)}g · C{" "}
                  {fmtG(totals.carbsG)}g · F {fmtG(totals.fatG)}g
                </span>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
