import { EXERCISE_BY_ID, type StarterTemplateSeed } from "../data/muscles";

export const WORKOUT_TRACKER_STORAGE_KEY = "dp0_workout_tracker_v1";

export interface WorkoutTemplateExercise {
  id: string;
  exerciseId: string;
  sets: number;
  reps: string;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  notes: string;
  exercises: WorkoutTemplateExercise[];
  updatedAtIso: string;
}

export interface LoggedSet {
  id: string;
  weightLbs: string;
  reps: string;
  completed: boolean;
  previousLabel: string;
}

export interface ActiveWorkoutExercise {
  id: string;
  exerciseId: string;
  sets: LoggedSet[];
}

export interface ActiveWorkoutSession {
  id: string;
  name: string;
  templateId: string | null;
  startedAtIso: string;
  exercises: ActiveWorkoutExercise[];
}

export interface CompletedWorkoutSet {
  weightLbs: number;
  reps: number;
}

export interface CompletedWorkoutExercise {
  exerciseId: string;
  name: string;
  sets: CompletedWorkoutSet[];
}

export interface CompletedWorkout {
  id: string;
  name: string;
  startedAtIso: string;
  finishedAtIso: string;
  durationSeconds: number;
  completedSets: number;
  totalVolumeLbs: number;
  exercises: CompletedWorkoutExercise[];
}

export interface WorkoutTrackerState {
  templates: WorkoutTemplate[];
  activeSession: ActiveWorkoutSession | null;
  history: CompletedWorkout[];
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createInitialWorkoutTrackerState(): WorkoutTrackerState {
  return {
    templates: [],
    activeSession: null,
    history: [],
  };
}

// ==========================================================================
// CUSTOM TEMPLATES CRUD
// ==========================================================================

export function createTemplate(
  templates: WorkoutTemplate[],
  input: {
    name: string;
    notes?: string;
    exercises: { exerciseId: string; sets: number; reps: string }[];
    now?: Date;
  }
): WorkoutTemplate[] {
  const name = input.name.trim();
  if (name.length < 2) {
    throw new Error("Template name must be at least 2 characters.");
  }
  const tpl: WorkoutTemplate = {
    id: uid("tpl"),
    name,
    notes: (input.notes ?? "").trim(),
    exercises: input.exercises
      .filter((e) => Boolean(EXERCISE_BY_ID[e.exerciseId]))
      .map((e) => ({
        id: uid("tex"),
        exerciseId: e.exerciseId,
        sets: Math.max(1, Math.min(12, Math.round(e.sets || 3))),
        reps: e.reps.trim() || "8-12",
      })),
    updatedAtIso: (input.now ?? new Date()).toISOString(),
  };
  return [tpl, ...templates];
}

export function updateTemplate(
  templates: WorkoutTemplate[],
  templateId: string,
  input: {
    name: string;
    notes?: string;
    exercises: { exerciseId: string; sets: number; reps: string }[];
    now?: Date;
  }
): WorkoutTemplate[] {
  const name = input.name.trim();
  if (name.length < 2) {
    throw new Error("Template name must be at least 2 characters.");
  }
  return templates.map((t) =>
    t.id === templateId
      ? {
          ...t,
          name,
          notes: (input.notes ?? "").trim(),
          exercises: input.exercises
            .filter((e) => Boolean(EXERCISE_BY_ID[e.exerciseId]))
            .map((e) => ({
              id: uid("tex"),
              exerciseId: e.exerciseId,
              sets: Math.max(1, Math.min(12, Math.round(e.sets || 3))),
              reps: e.reps.trim() || "8-12",
            })),
          updatedAtIso: (input.now ?? new Date()).toISOString(),
        }
      : t
  );
}

export function duplicateTemplate(
  templates: WorkoutTemplate[],
  templateId: string,
  now?: Date
): WorkoutTemplate[] {
  const found = templates.find((t) => t.id === templateId);
  if (!found) return templates;
  const copy: WorkoutTemplate = {
    ...found,
    id: uid("tpl"),
    name: `${found.name} (Copy)`,
    exercises: found.exercises.map((e) => ({ ...e, id: uid("tex") })),
    updatedAtIso: (now ?? new Date()).toISOString(),
  };
  return [copy, ...templates];
}

export function deleteTemplate(
  templates: WorkoutTemplate[],
  templateId: string
): WorkoutTemplate[] {
  return templates.filter((t) => t.id !== templateId);
}

export function cloneStarterTemplate(
  templates: WorkoutTemplate[],
  starter: StarterTemplateSeed,
  now?: Date
): WorkoutTemplate[] {
  return createTemplate(templates, {
    name: starter.name,
    notes: starter.notes,
    exercises: starter.exercises,
    now,
  });
}

// ==========================================================================
// PREVIOUS-SET LOOKUP & ACTIVE WORKOUT SESSION
// ==========================================================================

export function getPreviousSetsForExercise(
  exerciseId: string,
  history: CompletedWorkout[]
): CompletedWorkoutSet[] {
  for (const workout of history) {
    const match = workout.exercises.find((e) => e.exerciseId === exerciseId);
    if (match && match.sets.length > 0) {
      return match.sets;
    }
  }
  return [];
}

function formatPrevLabel(set?: CompletedWorkoutSet): string {
  if (!set) return "—";
  return `${set.weightLbs} × ${set.reps}`;
}

function buildActiveExercise(
  exerciseId: string,
  setCount: number,
  history: CompletedWorkout[]
): ActiveWorkoutExercise {
  const prevSets = getPreviousSetsForExercise(exerciseId, history);
  const count = Math.max(1, Math.min(12, Math.round(setCount || 3)));
  const sets: LoggedSet[] = Array.from({ length: count }, (_, idx) => {
    const prev = prevSets[idx];
    return {
      id: uid("set"),
      weightLbs: prev ? String(prev.weightLbs) : "",
      reps: prev ? String(prev.reps) : "",
      completed: false,
      previousLabel: formatPrevLabel(prev),
    };
  });
  return {
    id: uid("aex"),
    exerciseId,
    sets,
  };
}

export function startEmptyWorkout(
  name = "Quick Workout",
  now?: Date
): ActiveWorkoutSession {
  return {
    id: uid("wrk"),
    name: name.trim() || "Quick Workout",
    templateId: null,
    startedAtIso: (now ?? new Date()).toISOString(),
    exercises: [],
  };
}

export function startWorkoutFromTemplate(
  template: {
    id: string;
    name: string;
    exercises: { exerciseId: string; sets: number; reps: string }[];
  },
  history: CompletedWorkout[],
  now?: Date
): ActiveWorkoutSession {
  return {
    id: uid("wrk"),
    name: template.name,
    templateId: template.id,
    startedAtIso: (now ?? new Date()).toISOString(),
    exercises: template.exercises
      .filter((e) => Boolean(EXERCISE_BY_ID[e.exerciseId]))
      .map((e) => buildActiveExercise(e.exerciseId, e.sets, history)),
  };
}

export function addExerciseToSession(
  session: ActiveWorkoutSession,
  exerciseId: string,
  history: CompletedWorkout[]
): ActiveWorkoutSession {
  const meta = EXERCISE_BY_ID[exerciseId];
  if (!meta) return session;
  return {
    ...session,
    exercises: [
      ...session.exercises,
      buildActiveExercise(exerciseId, meta.defaultSets, history),
    ],
  };
}

export function removeExerciseFromSession(
  session: ActiveWorkoutSession,
  entryId: string
): ActiveWorkoutSession {
  return {
    ...session,
    exercises: session.exercises.filter((e) => e.id !== entryId),
  };
}

export function addSetToExercise(
  session: ActiveWorkoutSession,
  entryId: string
): ActiveWorkoutSession {
  return {
    ...session,
    exercises: session.exercises.map((ex) => {
      if (ex.id !== entryId) return ex;
      const last = ex.sets[ex.sets.length - 1];
      return {
        ...ex,
        sets: [
          ...ex.sets,
          {
            id: uid("set"),
            weightLbs: last?.weightLbs ?? "",
            reps: last?.reps ?? "",
            completed: false,
            previousLabel: "—",
          },
        ],
      };
    }),
  };
}

export function removeSetFromExercise(
  session: ActiveWorkoutSession,
  entryId: string,
  setId: string
): ActiveWorkoutSession {
  return {
    ...session,
    exercises: session.exercises.map((ex) => {
      if (ex.id !== entryId) return ex;
      if (ex.sets.length <= 1) return ex;
      return { ...ex, sets: ex.sets.filter((s) => s.id !== setId) };
    }),
  };
}

export function sanitizeSetNumber(raw: string, allowDecimal: boolean): string {
  let cleaned = raw.replace(allowDecimal ? /[^0-9.]/g : /[^0-9]/g, "");
  if (allowDecimal) {
    const first = cleaned.indexOf(".");
    if (first !== -1) {
      cleaned =
        cleaned.slice(0, first + 1) + cleaned.slice(first + 1).replace(/\./g, "");
    }
  }
  return cleaned.slice(0, 6);
}

export function updateSetValue(
  session: ActiveWorkoutSession,
  entryId: string,
  setId: string,
  field: "weightLbs" | "reps",
  rawValue: string
): ActiveWorkoutSession {
  const cleaned = sanitizeSetNumber(rawValue, field === "weightLbs");
  return {
    ...session,
    exercises: session.exercises.map((ex) => {
      if (ex.id !== entryId) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s) =>
          s.id === setId ? { ...s, [field]: cleaned } : s
        ),
      };
    }),
  };
}

export function toggleSetComplete(
  session: ActiveWorkoutSession,
  entryId: string,
  setId: string
): ActiveWorkoutSession {
  return {
    ...session,
    exercises: session.exercises.map((ex) => {
      if (ex.id !== entryId) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s) =>
          s.id === setId ? { ...s, completed: !s.completed } : s
        ),
      };
    }),
  };
}

export function calculateSessionStats(session: ActiveWorkoutSession): {
  completedSets: number;
  totalSets: number;
  totalVolumeLbs: number;
} {
  let completedSets = 0;
  let totalSets = 0;
  let totalVolumeLbs = 0;

  for (const ex of session.exercises) {
    for (const s of ex.sets) {
      totalSets += 1;
      if (s.completed) {
        completedSets += 1;
        const w = Number(s.weightLbs) || 0;
        const r = Number(s.reps) || 0;
        totalVolumeLbs += w * r;
      }
    }
  }

  return {
    completedSets,
    totalSets,
    totalVolumeLbs: Math.round(totalVolumeLbs),
  };
}

export function finishWorkoutSession(
  session: ActiveWorkoutSession,
  now?: Date
): CompletedWorkout {
  const finished = now ?? new Date();
  const startedMs = Date.parse(session.startedAtIso);
  const durationSeconds = Number.isNaN(startedMs)
    ? 0
    : Math.max(1, Math.round((finished.getTime() - startedMs) / 1000));

  const exercises: CompletedWorkoutExercise[] = [];
  let completedSets = 0;
  let totalVolumeLbs = 0;

  for (const ex of session.exercises) {
    const doneSets = ex.sets
      .filter((s) => s.completed)
      .map((s) => ({
        weightLbs: Math.max(0, Number(s.weightLbs) || 0),
        reps: Math.max(0, Math.round(Number(s.reps) || 0)),
      }));

    if (doneSets.length > 0) {
      completedSets += doneSets.length;
      for (const s of doneSets) {
        totalVolumeLbs += s.weightLbs * s.reps;
      }
      exercises.push({
        exerciseId: ex.exerciseId,
        name: EXERCISE_BY_ID[ex.exerciseId]?.name ?? ex.exerciseId,
        sets: doneSets,
      });
    }
  }

  return {
    id: uid("done"),
    name: session.name.trim() || "Workout",
    startedAtIso: session.startedAtIso,
    finishedAtIso: finished.toISOString(),
    durationSeconds,
    completedSets,
    totalVolumeLbs: Math.round(totalVolumeLbs),
    exercises,
  };
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function loadWorkoutTrackerState(): WorkoutTrackerState {
  if (typeof window === "undefined" || !window.localStorage) {
    return createInitialWorkoutTrackerState();
  }
  try {
    const raw = window.localStorage.getItem(WORKOUT_TRACKER_STORAGE_KEY);
    if (!raw) return createInitialWorkoutTrackerState();
    const parsed = JSON.parse(raw) as Partial<WorkoutTrackerState>;
    return {
      templates: Array.isArray(parsed.templates) ? parsed.templates : [],
      activeSession: parsed.activeSession ?? null,
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
  } catch {
    return createInitialWorkoutTrackerState();
  }
}

export function saveWorkoutTrackerState(state: WorkoutTrackerState): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(WORKOUT_TRACKER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}
