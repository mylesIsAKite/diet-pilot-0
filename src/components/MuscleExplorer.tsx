import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  Clock,
  Copy,
  Dumbbell,
  Edit3,
  Eye,
  History,
  Info,
  Play,
  Plus,
  Search,
  Sparkles,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import { ExerciseFormModal } from "./ExerciseFormModal";
import {
  EQUIPMENT_FILTERS,
  EXERCISE_BY_ID,
  EXERCISE_LIBRARY,
  getMuscleGroupLabel,
  MUSCLE_GROUPS,
  STARTER_TEMPLATES,
  type StarterTemplateSeed,
} from "../data/muscles";
import type {
  ExerciseEquipment,
  Goal,
  LibraryExercise,
  MuscleGroupId,
} from "../lib/types";
import {
  addExerciseToSession,
  addSetToExercise,
  calculateSessionStats,
  cloneStarterTemplate,
  createTemplate,
  deleteTemplate,
  duplicateTemplate,
  finishWorkoutSession,
  formatDuration,
  loadWorkoutTrackerState,
  removeExerciseFromSession,
  removeSetFromExercise,
  saveWorkoutTrackerState,
  startEmptyWorkout,
  startWorkoutFromTemplate,
  toggleSetComplete,
  updateSetValue,
  updateTemplate,
  type WorkoutTemplate,
  type WorkoutTrackerState,
} from "../lib/workoutTracker";

interface MuscleExplorerProps {
  beginnerMode: boolean;
  goal: Goal;
  onToggleBeginnerMode: () => void;
}

type WorkoutSubTab = "workout" | "library" | "history";

interface DraftTemplateExercise {
  exerciseId: string;
  sets: number;
  reps: string;
}

const REST_PRESETS = [60, 90, 120] as const;

export const MuscleExplorer: React.FC<MuscleExplorerProps> = ({
  beginnerMode,
  onToggleBeginnerMode,
}) => {
  const [tracker, setTracker] = useState<WorkoutTrackerState>(() =>
    loadWorkoutTrackerState()
  );
  const [subTab, setSubTab] = useState<WorkoutSubTab>("workout");

  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [restSecondsLeft, setRestSecondsLeft] = useState<number>(0);
  const [expandedCueIds, setExpandedCueIds] = useState<Record<string, boolean>>({});
  const [formExercise, setFormExercise] = useState<LibraryExercise | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroupId | "all">("chest");
  const [equipmentFilter, setEquipmentFilter] = useState<"ALL" | ExerciseEquipment>("ALL");
  const [librarySearch, setLibrarySearch] = useState<string>("");

  const [showExercisePicker, setShowExercisePicker] = useState<boolean>(false);
  const [pickerSearch, setPickerSearch] = useState<string>("");
  const [pickerMuscle, setPickerMuscle] = useState<MuscleGroupId | "all">("all");
  const [pickerEquipment, setPickerEquipment] = useState<"ALL" | ExerciseEquipment>("ALL");

  const [showTemplateModal, setShowTemplateModal] = useState<boolean>(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState<string>("");
  const [draftNotes, setDraftNotes] = useState<string>("");
  const [draftExercises, setDraftExercises] = useState<DraftTemplateExercise[]>([]);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [tplPickerSearch, setTplPickerSearch] = useState<string>("");
  const [tplPickerMuscle, setTplPickerMuscle] = useState<MuscleGroupId | "all">("all");

  useEffect(() => {
    saveWorkoutTrackerState(tracker);
  }, [tracker]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    if (!tracker.activeSession) {
      setElapsedSeconds(0);
      return;
    }
    const startMs = Date.parse(tracker.activeSession.startedAtIso);
    const tick = () => {
      if (Number.isNaN(startMs)) return;
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [tracker.activeSession?.id, tracker.activeSession?.startedAtIso]);

  useEffect(() => {
    if (restSecondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setRestSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [restSecondsLeft > 0]);

  const activeSession = tracker.activeSession;
  const activeStats = useMemo(
    () => (activeSession ? calculateSessionStats(activeSession) : null),
    [activeSession]
  );

  const filteredLibraryExercises = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    return EXERCISE_LIBRARY.filter((ex) => {
      if (selectedMuscle !== "all" && ex.muscleGroup !== selectedMuscle) return false;
      if (equipmentFilter !== "ALL" && ex.equipment !== equipmentFilter) return false;
      if (q) {
        const hay = `${ex.name} ${ex.equipment} ${ex.difficulty} ${getMuscleGroupLabel(ex.muscleGroup)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [selectedMuscle, equipmentFilter, librarySearch]);

  const filteredPickerExercises = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return EXERCISE_LIBRARY.filter((ex) => {
      if (pickerMuscle !== "all" && ex.muscleGroup !== pickerMuscle) return false;
      if (pickerEquipment !== "ALL" && ex.equipment !== pickerEquipment) return false;
      if (q && !ex.name.toLowerCase().includes(q) && !ex.equipment.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [pickerSearch, pickerMuscle, pickerEquipment]);

  const filteredTplPickerExercises = useMemo(() => {
    const q = tplPickerSearch.trim().toLowerCase();
    return EXERCISE_LIBRARY.filter((ex) => {
      if (tplPickerMuscle !== "all" && ex.muscleGroup !== tplPickerMuscle) return false;
      if (q && !ex.name.toLowerCase().includes(q) && !ex.equipment.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [tplPickerSearch, tplPickerMuscle]);

  const handleStartEmpty = () => {
    setTracker((prev) => ({
      ...prev,
      activeSession: startEmptyWorkout("Quick Workout"),
    }));
    setSubTab("workout");
  };

  const handleStartFromTemplate = (
    tpl: { id: string; name: string; exercises: { exerciseId: string; sets: number; reps: string }[] }
  ) => {
    setTracker((prev) => ({
      ...prev,
      activeSession: startWorkoutFromTemplate(tpl, prev.history),
    }));
    setSubTab("workout");
  };

  const handleFinishWorkout = () => {
    if (!activeSession) return;
    const completed = finishWorkoutSession(activeSession);
    setTracker((prev) => ({
      ...prev,
      activeSession: null,
      history: completed.completedSets > 0 ? [completed, ...prev.history] : prev.history,
    }));
    setRestSecondsLeft(0);
    setToastMessage(
      completed.completedSets > 0
        ? `Workout saved — ${completed.completedSets} sets · ${completed.totalVolumeLbs.toLocaleString()} lbs`
        : "Workout ended (no completed sets logged)"
    );
    if (completed.completedSets > 0) {
      setSubTab("history");
    }
  };

  const handleCancelWorkout = () => {
    setTracker((prev) => ({ ...prev, activeSession: null }));
    setRestSecondsLeft(0);
    setToastMessage("Active workout discarded");
  };

  const handleAddExerciseToLive = (exerciseId: string) => {
    setTracker((prev) => {
      const base = prev.activeSession ?? startEmptyWorkout("Quick Workout");
      return {
        ...prev,
        activeSession: addExerciseToSession(base, exerciseId, prev.history),
      };
    });
    const ex = EXERCISE_BY_ID[exerciseId];
    if (ex) setToastMessage(`Added ${ex.name} to workout`);
  };

  const openNewTemplateModal = (seedExercise?: LibraryExercise) => {
    setEditingTemplateId(null);
    setDraftName("");
    setDraftNotes("");
    setDraftExercises(
      seedExercise
        ? [
            {
              exerciseId: seedExercise.id,
              sets: seedExercise.defaultSets,
              reps: seedExercise.defaultReps,
            },
          ]
        : []
    );
    setDraftError(null);
    setTplPickerSearch("");
    setTplPickerMuscle("all");
    setShowTemplateModal(true);
  };

  const openEditTemplateModal = (tpl: WorkoutTemplate) => {
    setEditingTemplateId(tpl.id);
    setDraftName(tpl.name);
    setDraftNotes(tpl.notes);
    setDraftExercises(
      tpl.exercises.map((e) => ({
        exerciseId: e.exerciseId,
        sets: e.sets,
        reps: e.reps,
      }))
    );
    setDraftError(null);
    setTplPickerSearch("");
    setTplPickerMuscle("all");
    setShowTemplateModal(true);
  };

  const handleSaveTemplate = () => {
    if (draftName.trim().length < 2) {
      setDraftError("Give your template a name (at least 2 characters).");
      return;
    }
    if (draftExercises.length === 0) {
      setDraftError("Add at least 1 exercise to your template.");
      return;
    }
    setTracker((prev) => ({
      ...prev,
      templates: editingTemplateId
        ? updateTemplate(prev.templates, editingTemplateId, {
            name: draftName,
            notes: draftNotes,
            exercises: draftExercises,
          })
        : createTemplate(prev.templates, {
            name: draftName,
            notes: draftNotes,
            exercises: draftExercises,
          }),
    }));
    setShowTemplateModal(false);
    setToastMessage(editingTemplateId ? "Template updated" : "Template created");
  };

  const handleSaveStarterAsMyTemplate = (starter: StarterTemplateSeed) => {
    setTracker((prev) => ({
      ...prev,
      templates: cloneStarterTemplate(prev.templates, starter),
    }));
    setToastMessage(`Saved "${starter.name}" to My Templates`);
  };

  const selectedMuscleObj =
    selectedMuscle === "all"
      ? null
      : MUSCLE_GROUPS.find((m) => m.id === selectedMuscle) ?? null;

  return (
    <div className="workout-hub">
      <div className="workout-hub-header">
        <div>
          <div className="eyebrow">STRENGTH TRACKER &amp; EXERCISE LIBRARY</div>
          <h2 className="workout-hub-title">WORKOUT COMMAND</h2>
          <p className="muted">
            Log live sets, build custom templates, and browse {EXERCISE_LIBRARY.length} exercises across{" "}
            {MUSCLE_GROUPS.length} muscle groups.
          </p>
        </div>

        <div className="workout-header-controls">
          <button
            type="button"
            className={`beginner-pill-btn ${beginnerMode ? "active" : ""}`}
            onClick={onToggleBeginnerMode}
          >
            <Sparkles size={13} />
            BEGINNER CUES: {beginnerMode ? "ON" : "OFF"}
          </button>

          <div className="workout-subtabs" role="tablist" aria-label="Workout sections">
            <button
              type="button"
              role="tab"
              aria-selected={subTab === "workout"}
              className={`workout-subtab ${subTab === "workout" ? "active" : ""}`}
              onClick={() => setSubTab("workout")}
            >
              <Play size={14} />
              WORKOUT
              {activeSession && <span className="live-dot" aria-label="Workout in progress" />}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === "library"}
              className={`workout-subtab ${subTab === "library" ? "active" : ""}`}
              onClick={() => setSubTab("library")}
            >
              <Dumbbell size={14} />
              MUSCLE LIBRARY ({EXERCISE_LIBRARY.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === "history"}
              className={`workout-subtab ${subTab === "history" ? "active" : ""}`}
              onClick={() => setSubTab("history")}
            >
              <History size={14} />
              HISTORY ({tracker.history.length})
            </button>
          </div>
        </div>
      </div>

      {activeSession && subTab !== "workout" && (
        <div className="active-session-banner">
          <div className="active-session-banner-info">
            <span className="live-dot" />
            <strong>{activeSession.name}</strong>
            <span className="muted">
              · {formatDuration(elapsedSeconds)} · {activeStats?.completedSets ?? 0}/
              {activeStats?.totalSets ?? 0} sets
            </span>
          </div>
          <button
            type="button"
            className="btn-primary-mono compact"
            onClick={() => setSubTab("workout")}
          >
            RESUME WORKOUT
          </button>
        </div>
      )}

      {toastMessage && (
        <div className="workout-toast" role="status">
          <Check size={14} />
          <span>{toastMessage}</span>
        </div>
      )}

      {subTab === "workout" && (
        <>
          {activeSession ? (
            <div className="live-workout-shell">
              <div className="live-workout-topbar">
                <div className="live-workout-title-block">
                  <div className="live-pill">
                    <span className="live-dot" />
                    ACTIVE SESSION
                  </div>
                  <input
                    type="text"
                    className="live-workout-name-input"
                    value={activeSession.name}
                    onChange={(e) =>
                      setTracker((prev) =>
                        prev.activeSession
                          ? {
                              ...prev,
                              activeSession: {
                                ...prev.activeSession,
                                name: e.target.value,
                              },
                            }
                          : prev
                      )
                    }
                    aria-label="Workout name"
                  />
                  <div className="live-workout-metrics">
                    <span>
                      <Clock size={13} /> {formatDuration(elapsedSeconds)}
                    </span>
                    <span>
                      SETS: {activeStats?.completedSets ?? 0}/{activeStats?.totalSets ?? 0}
                    </span>
                    <span>
                      VOLUME: {(activeStats?.totalVolumeLbs ?? 0).toLocaleString()} LBS
                    </span>
                  </div>
                </div>

                <div className="live-workout-actions">
                  <button
                    type="button"
                    className="btn-primary-mono"
                    onClick={handleFinishWorkout}
                  >
                    <Check size={15} />
                    FINISH WORKOUT
                  </button>
                  <button
                    type="button"
                    className="btn-outline-mono"
                    onClick={handleCancelWorkout}
                  >
                    CANCEL
                  </button>
                </div>
              </div>

              <div className="rest-timer-bar">
                <div className="rest-timer-left">
                  <Timer size={15} />
                  <span className="rest-timer-label">REST TIMER</span>
                  {restSecondsLeft > 0 ? (
                    <span className="rest-timer-countdown">
                      {formatDuration(restSecondsLeft)}
                    </span>
                  ) : (
                    <span className="muted">Tap a preset or complete a set</span>
                  )}
                </div>
                <div className="rest-timer-presets">
                  {REST_PRESETS.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      className="rest-preset-btn"
                      onClick={() => setRestSecondsLeft(sec)}
                    >
                      {sec}s
                    </button>
                  ))}
                  {restSecondsLeft > 0 && (
                    <button
                      type="button"
                      className="rest-preset-btn"
                      onClick={() => setRestSecondsLeft(0)}
                    >
                      STOP
                    </button>
                  )}
                </div>
              </div>

              {activeSession.exercises.length === 0 ? (
                <div className="workout-empty-state">
                  <Dumbbell size={28} />
                  <h3>NO EXERCISES YET</h3>
                  <p className="muted">
                    Tap below to pick from {EXERCISE_LIBRARY.length} exercises across{" "}
                    {MUSCLE_GROUPS.length} muscle groups.
                  </p>
                  <button
                    type="button"
                    className="btn-primary-mono"
                    onClick={() => setShowExercisePicker(true)}
                  >
                    <Plus size={15} />
                    ADD EXERCISE
                  </button>
                </div>
              ) : (
                <div className="live-exercise-list">
                  {activeSession.exercises.map((entry) => {
                    const meta = EXERCISE_BY_ID[entry.exerciseId];
                    const showCue = Boolean(expandedCueIds[entry.id]);
                    return (
                      <div key={entry.id} className="live-exercise-card">
                        <div className="live-exercise-head">
                          <div>
                            <h3 className="live-exercise-name">
                              {meta?.name ?? entry.exerciseId}
                            </h3>
                            <div className="live-exercise-tags">
                              <span className="mono-tag">
                                {meta ? getMuscleGroupLabel(meta.muscleGroup) : "General"}
                              </span>
                              {meta && <span className="mono-tag">{meta.equipment}</span>}
                              {meta && (
                                <span className="mono-tag">Target {meta.defaultReps}</span>
                              )}
                            </div>
                          </div>
                          <div className="live-exercise-head-btns">
                            {meta && (
                              <button
                                type="button"
                                className="btn-outline-mono compact"
                                title="Open visual form guide"
                                onClick={() => setFormExercise(meta)}
                              >
                                <Eye size={13} />
                                FORM
                              </button>
                            )}
                            {meta && (
                              <button
                                type="button"
                                className="icon-btn-mono"
                                title="Quick cue"
                                onClick={() =>
                                  setExpandedCueIds((prev) => ({
                                    ...prev,
                                    [entry.id]: !prev[entry.id],
                                  }))
                                }
                              >
                                <Info size={14} />
                              </button>
                            )}
                            <button
                              type="button"
                              className="icon-btn-mono"
                              title="Remove exercise"
                              onClick={() =>
                                setTracker((prev) =>
                                  prev.activeSession
                                    ? {
                                        ...prev,
                                        activeSession: removeExerciseFromSession(
                                          prev.activeSession,
                                          entry.id
                                        ),
                                      }
                                    : prev
                                )
                              }
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        {showCue && meta && (
                          <div className="live-form-cue">
                            <strong>FORM CUE:</strong> {meta.formCue}
                            {beginnerMode && meta.beginnerNote && (
                              <div className="live-beginner-tip">
                                <Sparkles size={12} /> {meta.beginnerNote}
                              </div>
                            )}
                          </div>
                        )}

                        <div className="set-table">
                          <div className="set-table-header">
                            <span>SET</span>
                            <span>PREVIOUS</span>
                            <span>LBS</span>
                            <span>REPS</span>
                            <span>✓</span>
                          </div>
                          {entry.sets.map((s, idx) => (
                            <div
                              key={s.id}
                              className={`set-table-row ${s.completed ? "completed" : ""}`}
                            >
                              <button
                                type="button"
                                className="set-num-btn"
                                title={entry.sets.length > 1 ? "Click to remove set" : "Set 1"}
                                onClick={() => {
                                  if (entry.sets.length <= 1) return;
                                  setTracker((prev) =>
                                    prev.activeSession
                                      ? {
                                          ...prev,
                                          activeSession: removeSetFromExercise(
                                            prev.activeSession,
                                            entry.id,
                                            s.id
                                          ),
                                        }
                                      : prev
                                  );
                                }}
                              >
                                {idx + 1}
                              </button>
                              <span className="set-prev-cell">{s.previousLabel}</span>
                              <input
                                type="text"
                                inputMode="decimal"
                                className="set-input"
                                placeholder="0"
                                value={s.weightLbs}
                                aria-label={`Set ${idx + 1} weight in lbs`}
                                onChange={(e) =>
                                  setTracker((prev) =>
                                    prev.activeSession
                                      ? {
                                          ...prev,
                                          activeSession: updateSetValue(
                                            prev.activeSession,
                                            entry.id,
                                            s.id,
                                            "weightLbs",
                                            e.target.value
                                          ),
                                        }
                                      : prev
                                  )
                                }
                              />
                              <input
                                type="text"
                                inputMode="numeric"
                                className="set-input"
                                placeholder="0"
                                value={s.reps}
                                aria-label={`Set ${idx + 1} reps`}
                                onChange={(e) =>
                                  setTracker((prev) =>
                                    prev.activeSession
                                      ? {
                                          ...prev,
                                          activeSession: updateSetValue(
                                            prev.activeSession,
                                            entry.id,
                                            s.id,
                                            "reps",
                                            e.target.value
                                          ),
                                        }
                                      : prev
                                  )
                                }
                              />
                              <button
                                type="button"
                                className={`set-check-btn ${s.completed ? "checked" : ""}`}
                                aria-label={`Mark set ${idx + 1} complete`}
                                onClick={() => {
                                  const willComplete = !s.completed;
                                  setTracker((prev) =>
                                    prev.activeSession
                                      ? {
                                          ...prev,
                                          activeSession: toggleSetComplete(
                                            prev.activeSession,
                                            entry.id,
                                            s.id
                                          ),
                                        }
                                      : prev
                                  );
                                  if (willComplete) setRestSecondsLeft(90);
                                }}
                              >
                                <Check size={14} />
                              </button>
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          className="add-set-btn"
                          onClick={() =>
                            setTracker((prev) =>
                              prev.activeSession
                                ? {
                                    ...prev,
                                    activeSession: addSetToExercise(
                                      prev.activeSession,
                                      entry.id
                                    ),
                                  }
                                : prev
                            )
                          }
                        >
                          <Plus size={14} />
                          ADD SET
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="live-workout-footer">
                <button
                  type="button"
                  className="btn-outline-mono full-width"
                  onClick={() => setShowExercisePicker(true)}
                >
                  <Plus size={15} />
                  ADD EXERCISE
                </button>
              </div>
            </div>
          ) : (
            <div className="strong-hub">
              <div className="quick-start-card">
                <div>
                  <div className="eyebrow">QUICK START</div>
                  <h3 className="quick-start-title">START A WORKOUT</h3>
                  <p className="muted">
                    Launch an empty session on the fly or tap any template below to pre-load
                    your exercises and previous weights.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-primary-mono lg"
                  onClick={handleStartEmpty}
                >
                  <Play size={16} />
                  START EMPTY WORKOUT
                </button>
              </div>

              <div className="templates-section">
                <div className="section-row-head">
                  <div>
                    <div className="eyebrow">CUSTOM ROUTINES</div>
                    <h3>MY TEMPLATES ({tracker.templates.length})</h3>
                  </div>
                  <button
                    type="button"
                    className="btn-primary-mono compact"
                    onClick={() => openNewTemplateModal()}
                  >
                    <Plus size={14} />
                    NEW TEMPLATE
                  </button>
                </div>

                {tracker.templates.length === 0 ? (
                  <div className="templates-empty">
                    <p className="muted">
                      No custom templates yet. Build your own split from {EXERCISE_LIBRARY.length}{" "}
                      exercises or clone a Starter Template below.
                    </p>
                    <button
                      type="button"
                      className="btn-outline-mono"
                      onClick={() => openNewTemplateModal()}
                    >
                      <Plus size={14} />
                      CREATE FIRST TEMPLATE
                    </button>
                  </div>
                ) : (
                  <div className="template-grid">
                    {tracker.templates.map((tpl) => (
                      <div key={tpl.id} className="template-card">
                        <div className="template-card-head">
                          <div>
                            <h4 className="template-card-title">{tpl.name}</h4>
                            {tpl.notes && (
                              <p className="template-card-notes">{tpl.notes}</p>
                            )}
                          </div>
                          <div className="template-card-icons">
                            <button
                              type="button"
                              className="icon-btn-mono"
                              title="Edit template"
                              onClick={() => openEditTemplateModal(tpl)}
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn-mono"
                              title="Duplicate template"
                              onClick={() => {
                                setTracker((prev) => ({
                                  ...prev,
                                  templates: duplicateTemplate(prev.templates, tpl.id),
                                }));
                                setToastMessage(`Duplicated "${tpl.name}"`);
                              }}
                            >
                              <Copy size={13} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn-mono"
                              title="Delete template"
                              onClick={() => {
                                setTracker((prev) => ({
                                  ...prev,
                                  templates: deleteTemplate(prev.templates, tpl.id),
                                }));
                                setToastMessage(`Deleted "${tpl.name}"`);
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        <ul className="template-exercise-preview">
                          {tpl.exercises.slice(0, 5).map((e) => (
                            <li key={e.id}>
                              <span>{EXERCISE_BY_ID[e.exerciseId]?.name ?? e.exerciseId}</span>
                              <span className="muted">
                                {e.sets} × {e.reps}
                              </span>
                            </li>
                          ))}
                          {tpl.exercises.length > 5 && (
                            <li className="muted">
                              +{tpl.exercises.length - 5} more exercises
                            </li>
                          )}
                        </ul>

                        <button
                          type="button"
                          className="btn-primary-mono full-width"
                          onClick={() => handleStartFromTemplate(tpl)}
                        >
                          <Play size={14} />
                          START WORKOUT
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="templates-section">
                <div className="section-row-head">
                  <div>
                    <div className="eyebrow">READY-TO-RUN PROTOCOLS</div>
                    <h3>STARTER TEMPLATES ({STARTER_TEMPLATES.length})</h3>
                  </div>
                </div>

                <div className="template-grid">
                  {STARTER_TEMPLATES.map((starter) => (
                    <div key={starter.id} className="template-card">
                      <div className="template-card-head">
                        <div>
                          <h4 className="template-card-title">{starter.name}</h4>
                          <p className="template-card-notes">{starter.notes}</p>
                        </div>
                      </div>

                      <ul className="template-exercise-preview">
                        {starter.exercises.slice(0, 5).map((e) => (
                          <li key={e.exerciseId}>
                            <span>{EXERCISE_BY_ID[e.exerciseId]?.name ?? e.exerciseId}</span>
                            <span className="muted">
                              {e.sets} × {e.reps}
                            </span>
                          </li>
                        ))}
                        {starter.exercises.length > 5 && (
                          <li className="muted">
                            +{starter.exercises.length - 5} more exercises
                          </li>
                        )}
                      </ul>

                      <div className="template-card-footer-btns">
                        <button
                          type="button"
                          className="btn-primary-mono"
                          onClick={() => handleStartFromTemplate(starter)}
                        >
                          <Play size={14} />
                          START
                        </button>
                        <button
                          type="button"
                          className="btn-outline-mono"
                          onClick={() => handleSaveStarterAsMyTemplate(starter)}
                        >
                          <Copy size={13} />
                          SAVE TO MINE
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {subTab === "library" && (
        <div className="muscle-library-shell">
          <div className="muscle-pill-grid">
            <button
              type="button"
              className={`muscle-pill ${selectedMuscle === "all" ? "active" : ""}`}
              onClick={() => setSelectedMuscle("all")}
            >
              <span>All Muscles</span>
              <span className="muscle-pill-count">{EXERCISE_LIBRARY.length}</span>
            </button>
            {MUSCLE_GROUPS.map((group) => (
              <button
                key={group.id}
                type="button"
                className={`muscle-pill ${selectedMuscle === group.id ? "active" : ""}`}
                onClick={() => setSelectedMuscle(group.id)}
              >
                <span>{group.label}</span>
                <span className="muscle-pill-count">{group.exercises.length}</span>
              </button>
            ))}
          </div>

          <div className="library-filter-bar">
            <div className="library-search-wrap">
              <Search size={15} />
              <input
                type="text"
                className="library-search-input"
                placeholder="Search exercises (e.g. Bench, Lat Pulldown, RDL, Cable)..."
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
              />
              {librarySearch && (
                <button
                  type="button"
                  className="icon-btn-mono"
                  onClick={() => setLibrarySearch("")}
                  aria-label="Clear search"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="equipment-filter-row">
              {EQUIPMENT_FILTERS.map((eq) => (
                <button
                  key={eq}
                  type="button"
                  className={`equip-chip ${equipmentFilter === eq ? "active" : ""}`}
                  onClick={() => setEquipmentFilter(eq)}
                >
                  {eq}
                </button>
              ))}
            </div>
          </div>

          {selectedMuscleObj && (
            <div className="muscle-coaching-strip">
              <div className="muscle-coaching-label">
                {selectedMuscleObj.label.toUpperCase()} · {selectedMuscleObj.region.toUpperCase()}
              </div>
              <p>{selectedMuscleObj.beginnerNote}</p>
            </div>
          )}

          <div className="library-results-count">
            SHOWING {filteredLibraryExercises.length} OF {EXERCISE_LIBRARY.length} EXERCISES
          </div>

          {filteredLibraryExercises.length === 0 ? (
            <div className="workout-empty-state">
              <p className="muted">No exercises match that filter. Clear search or switch equipment.</p>
            </div>
          ) : (
            <div className="library-exercise-grid">
              {filteredLibraryExercises.map((ex) => (
                <div key={ex.id} className="library-exercise-card">
                  <div className="library-ex-top">
                    <h4 className="library-ex-name">{ex.name}</h4>
                    <span className="mono-tag">{ex.difficulty}</span>
                  </div>
                  <div className="live-exercise-tags">
                    <span className="mono-tag">{getMuscleGroupLabel(ex.muscleGroup)}</span>
                    <span className="mono-tag">{ex.equipment}</span>
                    <span className="mono-tag">
                      {ex.defaultSets} × {ex.defaultReps}
                    </span>
                  </div>
                  <p className="library-ex-cue">{ex.formCue}</p>
                  {beginnerMode && ex.beginnerNote && (
                    <p className="library-ex-beginner">
                      <Sparkles size={12} /> {ex.beginnerNote}
                    </p>
                  )}
                  <div className="library-ex-actions">
                    <button
                      type="button"
                      className="btn-primary-mono compact"
                      onClick={() => handleAddExerciseToLive(ex.id)}
                    >
                      <Plus size={13} />
                      {activeSession ? "ADD TO WORKOUT" : "START WITH THIS"}
                    </button>
                    <button
                      type="button"
                      className="btn-outline-mono compact"
                      onClick={() => setFormExercise(ex)}
                    >
                      <Eye size={13} />
                      FORM
                    </button>
                    <button
                      type="button"
                      className="btn-outline-mono compact"
                      onClick={() => openNewTemplateModal(ex)}
                    >
                      + TEMPLATE
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === "history" && (
        <div className="workout-history-shell">
          {tracker.history.length === 0 ? (
            <div className="workout-empty-state">
              <History size={28} />
              <h3>NO COMPLETED WORKOUTS YET</h3>
              <p className="muted">
                Start a workout, check off your sets, and tap FINISH WORKOUT to log your
                session and unlock PREVIOUS weight tracking.
              </p>
              <button
                type="button"
                className="btn-primary-mono"
                onClick={handleStartEmpty}
              >
                <Play size={14} />
                START FIRST WORKOUT
              </button>
            </div>
          ) : (
            <div className="history-list">
              {tracker.history.map((item) => (
                <div key={item.id} className="history-card">
                  <div className="history-card-head">
                    <div>
                      <h4>{item.name}</h4>
                      <span className="muted">
                        {new Date(item.finishedAtIso).toLocaleString()}
                      </span>
                    </div>
                    <div className="history-stats-pills">
                      <span className="mono-tag">{formatDuration(item.durationSeconds)}</span>
                      <span className="mono-tag">{item.completedSets} SETS</span>
                      <span className="mono-tag">
                        {item.totalVolumeLbs.toLocaleString()} LBS
                      </span>
                    </div>
                  </div>
                  <div className="history-exercises">
                    {item.exercises.map((ex, i) => (
                      <div key={`${item.id}_${ex.exerciseId}_${i}`} className="history-ex-row">
                        <span className="history-ex-name">{ex.name}</span>
                        <span className="muted">
                          {ex.sets
                            .map((s) => `${s.weightLbs}lb×${s.reps}`)
                            .join("  ·  ")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showExercisePicker && (
        <div className="mono-modal-backdrop" role="dialog" aria-modal="true" aria-label="Add exercise">
          <div className="mono-modal">
            <div className="mono-modal-head">
              <h3>ADD EXERCISE</h3>
              <button
                type="button"
                className="icon-btn-mono"
                onClick={() => setShowExercisePicker(false)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            <div className="library-search-wrap">
              <Search size={15} />
              <input
                type="text"
                className="library-search-input"
                placeholder="Search 77 exercises..."
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
              />
            </div>

            <div className="modal-filter-scroll">
              <button
                type="button"
                className={`equip-chip ${pickerMuscle === "all" ? "active" : ""}`}
                onClick={() => setPickerMuscle("all")}
              >
                All Muscles
              </button>
              {MUSCLE_GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`equip-chip ${pickerMuscle === g.id ? "active" : ""}`}
                  onClick={() => setPickerMuscle(g.id)}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <div className="modal-filter-scroll">
              {EQUIPMENT_FILTERS.map((eq) => (
                <button
                  key={eq}
                  type="button"
                  className={`equip-chip ${pickerEquipment === eq ? "active" : ""}`}
                  onClick={() => setPickerEquipment(eq)}
                >
                  {eq}
                </button>
              ))}
            </div>

            <div className="modal-exercise-list">
              {filteredPickerExercises.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  className="modal-exercise-row"
                  onClick={() => {
                    handleAddExerciseToLive(ex.id);
                    setShowExercisePicker(false);
                  }}
                >
                  <div>
                    <div className="modal-ex-name">{ex.name}</div>
                    <div className="muted">
                      {getMuscleGroupLabel(ex.muscleGroup)} · {ex.equipment} ·{" "}
                      {ex.defaultSets}×{ex.defaultReps}
                    </div>
                  </div>
                  <Plus size={16} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showTemplateModal && (
        <div
          className="mono-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Template builder"
        >
          <div className="mono-modal large">
            <div className="mono-modal-head">
              <h3>{editingTemplateId ? "EDIT TEMPLATE" : "NEW WORKOUT TEMPLATE"}</h3>
              <button
                type="button"
                className="icon-btn-mono"
                onClick={() => setShowTemplateModal(false)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            <div className="tpl-form-fields">
              <label className="tpl-field">
                <span>TEMPLATE NAME</span>
                <input
                  type="text"
                  className="tpl-text-input"
                  placeholder="e.g. Upper Body A, Push Day, Home Full Body"
                  value={draftName}
                  onChange={(e) => {
                    setDraftName(e.target.value);
                    setDraftError(null);
                  }}
                />
              </label>

              <label className="tpl-field">
                <span>NOTES (OPTIONAL)</span>
                <input
                  type="text"
                  className="tpl-text-input"
                  placeholder="e.g. Focus on controlled eccentric & 90s rest"
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                />
              </label>
            </div>

            <div className="tpl-selected-block">
              <div className="eyebrow">
                SELECTED EXERCISES ({draftExercises.length})
              </div>
              {draftExercises.length === 0 ? (
                <p className="muted">Pick exercises from the library below to build your template.</p>
              ) : (
                <div className="tpl-selected-list">
                  {draftExercises.map((item, idx) => (
                    <div key={`${item.exerciseId}_${idx}`} className="tpl-selected-row">
                      <span className="tpl-selected-name">
                        {EXERCISE_BY_ID[item.exerciseId]?.name ?? item.exerciseId}
                      </span>
                      <div className="tpl-selected-controls">
                        <label>
                          Sets
                          <input
                            type="text"
                            inputMode="numeric"
                            className="set-input sm"
                            value={String(item.sets)}
                            onChange={(e) => {
                              const n = Math.max(
                                1,
                                Math.min(12, Number(e.target.value.replace(/[^0-9]/g, "")) || 1)
                              );
                              setDraftExercises((prev) =>
                                prev.map((x, i) => (i === idx ? { ...x, sets: n } : x))
                              );
                            }}
                          />
                        </label>
                        <label>
                          Reps
                          <input
                            type="text"
                            className="set-input md"
                            value={item.reps}
                            onChange={(e) =>
                              setDraftExercises((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, reps: e.target.value } : x
                                )
                              )
                            }
                          />
                        </label>
                        <button
                          type="button"
                          className="icon-btn-mono"
                          onClick={() =>
                            setDraftExercises((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove from template"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="tpl-picker-block">
              <div className="eyebrow">ADD EXERCISES FROM LIBRARY</div>
              <div className="library-search-wrap">
                <Search size={14} />
                <input
                  type="text"
                  className="library-search-input"
                  placeholder="Search exercises to add..."
                  value={tplPickerSearch}
                  onChange={(e) => setTplPickerSearch(e.target.value)}
                />
              </div>
              <div className="modal-filter-scroll">
                <button
                  type="button"
                  className={`equip-chip ${tplPickerMuscle === "all" ? "active" : ""}`}
                  onClick={() => setTplPickerMuscle("all")}
                >
                  All
                </button>
                {MUSCLE_GROUPS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className={`equip-chip ${tplPickerMuscle === g.id ? "active" : ""}`}
                    onClick={() => setTplPickerMuscle(g.id)}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
              <div className="modal-exercise-list compact">
                {filteredTplPickerExercises.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    className="modal-exercise-row"
                    onClick={() => {
                      setDraftExercises((prev) => [
                        ...prev,
                        {
                          exerciseId: ex.id,
                          sets: ex.defaultSets,
                          reps: ex.defaultReps,
                        },
                      ]);
                      setDraftError(null);
                    }}
                  >
                    <div>
                      <div className="modal-ex-name">{ex.name}</div>
                      <div className="muted">
                        {getMuscleGroupLabel(ex.muscleGroup)} · {ex.equipment}
                      </div>
                    </div>
                    <Plus size={15} />
                  </button>
                ))}
              </div>
            </div>

            {draftError && <div className="tpl-error-hint">{draftError}</div>}

            <div className="mono-modal-footer">
              <button
                type="button"
                className="btn-outline-mono"
                onClick={() => setShowTemplateModal(false)}
              >
                CANCEL
              </button>
              <button
                type="button"
                className="btn-primary-mono"
                onClick={handleSaveTemplate}
              >
                <Check size={14} />
                {editingTemplateId ? "SAVE CHANGES" : "SAVE TEMPLATE"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ExerciseFormModal
        exercise={formExercise}
        beginnerMode={beginnerMode}
        onClose={() => setFormExercise(null)}
      />
    </div>
  );
};
