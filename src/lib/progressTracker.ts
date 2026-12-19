export const PROGRESS_STORAGE_KEY = "dp0_progress_tracker_v1";

export type ProgressWeightUnit = "lbs" | "kg";

export interface DailyCheckIn {
  dateKey: string; // YYYY-MM-DD
  mealsHit: boolean;
  workoutDone: boolean;
}

export interface WeightLogEntry {
  id: string;
  dateKey: string; // YYYY-MM-DD
  weightLbs: number;
  note: string;
  loggedAtIso: string;
}

export interface PrivateProgressPhoto {
  id: string;
  dateKey: string;
  weightLbs: number | null;
  caption: string;
  photoDataUrl: string;
  fileName: string;
  createdAtIso: string;
}

export interface ProgressTrackerState {
  checkIns: Record<string, DailyCheckIn>;
  weightEntries: WeightLogEntry[];
  photos: PrivateProgressPhoto[];
  weightUnit: ProgressWeightUnit;
}

export function formatDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysToKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return formatDateKey(dt);
}

export function getLast14DateKeys(todayKey: string = formatDateKey()): string[] {
  const keys: string[] = [];
  for (let i = 13; i >= 0; i--) {
    keys.push(addDaysToKey(todayKey, -i));
  }
  return keys;
}

export function createInitialProgressState(): ProgressTrackerState {
  return {
    checkIns: {},
    weightEntries: [],
    photos: [],
    weightUnit: "lbs",
  };
}

export function toggleCheckInField(
  state: ProgressTrackerState,
  dateKey: string,
  field: "mealsHit" | "workoutDone"
): ProgressTrackerState {
  const existing = state.checkIns[dateKey] ?? {
    dateKey,
    mealsHit: false,
    workoutDone: false,
  };
  return {
    ...state,
    checkIns: {
      ...state.checkIns,
      [dateKey]: {
        ...existing,
        [field]: !existing[field],
      },
    },
  };
}

export function isDayCheckedIn(entry?: DailyCheckIn): boolean {
  return Boolean(entry && (entry.mealsHit || entry.workoutDone));
}

export function calculateStreaks(
  checkIns: Record<string, DailyCheckIn>,
  todayKey: string = formatDateKey()
): { currentStreak: number; bestStreak: number; totalActiveDays: number } {
  const activeKeys = Object.values(checkIns)
    .filter((c) => isDayCheckedIn(c))
    .map((c) => c.dateKey)
    .sort();

  const totalActiveDays = activeKeys.length;
  if (totalActiveDays === 0) {
    return { currentStreak: 0, bestStreak: 0, totalActiveDays: 0 };
  }

  // Best streak across all recorded dates
  let bestStreak = 1;
  let run = 1;
  for (let i = 1; i < activeKeys.length; i++) {
    if (addDaysToKey(activeKeys[i - 1], 1) === activeKeys[i]) {
      run += 1;
      if (run > bestStreak) bestStreak = run;
    } else if (activeKeys[i] !== activeKeys[i - 1]) {
      run = 1;
    }
  }

  // Current streak: count backwards from today (or yesterday if today not yet logged)
  const activeSet = new Set(activeKeys);
  let cursor = activeSet.has(todayKey)
    ? todayKey
    : activeSet.has(addDaysToKey(todayKey, -1))
    ? addDaysToKey(todayKey, -1)
    : null;

  let currentStreak = 0;
  while (cursor && activeSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysToKey(cursor, -1);
  }

  return { currentStreak, bestStreak, totalActiveDays };
}

export function sanitizeWeightDraft(raw: string): string {
  let cleaned = raw.replace(/[^0-9.]/g, "");
  const dot = cleaned.indexOf(".");
  if (dot !== -1) {
    cleaned = cleaned.slice(0, dot + 1) + cleaned.slice(dot + 1).replace(/\./g, "");
    const parts = cleaned.split(".");
    cleaned = `${parts[0]}.${parts[1].slice(0, 1)}`;
  }
  return cleaned.slice(0, 5);
}

export function validateWeightInput(
  raw: string,
  unit: ProgressWeightUnit
): { valid: boolean; valueLbs: number | null; message: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, valueLbs: null, message: "Type a weight to log." };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    return { valid: false, valueLbs: null, message: "Enter a valid number." };
  }
  const min = unit === "kg" ? 45 : 100;
  const max = unit === "kg" ? 227 : 500;
  if (num < min || num > max) {
    return {
      valid: false,
      valueLbs: null,
      message: `Weight must be between ${min}–${max} ${unit}.`,
    };
  }
  const valueLbs =
    unit === "kg"
      ? Math.round((num / 0.45359237) * 10) / 10
      : Math.round(num * 10) / 10;
  return { valid: true, valueLbs, message: null };
}

export function formatWeightDisplay(
  weightLbs: number,
  unit: ProgressWeightUnit
): string {
  if (unit === "kg") {
    const kg = Math.round(weightLbs * 0.45359237 * 10) / 10;
    return `${kg.toFixed(1)} kg`;
  }
  return `${weightLbs.toFixed(1)} lbs`;
}

export function addWeightEntry(
  state: ProgressTrackerState,
  input: { weightRaw: string; note?: string; dateKey?: string; now?: Date }
): { state: ProgressTrackerState; error: string | null } {
  const check = validateWeightInput(input.weightRaw, state.weightUnit);
  if (!check.valid || check.valueLbs === null) {
    return { state, error: check.message ?? "Invalid weight." };
  }
  const now = input.now ?? new Date();
  const dateKey = input.dateKey ?? formatDateKey(now);
  const entry: WeightLogEntry = {
    id: `wt_${now.getTime()}_${Math.random().toString(36).slice(2, 6)}`,
    dateKey,
    weightLbs: check.valueLbs,
    note: (input.note ?? "").trim().slice(0, 120),
    loggedAtIso: now.toISOString(),
  };

  // Replace same-day entry or append and sort chronologically
  const filtered = state.weightEntries.filter((e) => e.dateKey !== dateKey);
  const nextEntries = [...filtered, entry].sort((a, b) =>
    a.dateKey.localeCompare(b.dateKey)
  );
  return {
    state: { ...state, weightEntries: nextEntries },
    error: null,
  };
}

export function deleteWeightEntry(
  state: ProgressTrackerState,
  entryId: string
): ProgressTrackerState {
  return {
    ...state,
    weightEntries: state.weightEntries.filter((e) => e.id !== entryId),
  };
}

export function getWeightTrendSummary(
  entries: WeightLogEntry[],
  fallbackWeightLbs: number
): {
  startLbs: number;
  currentLbs: number;
  deltaLbs: number;
  count: number;
} {
  if (entries.length === 0) {
    return {
      startLbs: fallbackWeightLbs,
      currentLbs: fallbackWeightLbs,
      deltaLbs: 0,
      count: 0,
    };
  }
  const sorted = [...entries].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  const startLbs = sorted[0].weightLbs;
  const currentLbs = sorted[sorted.length - 1].weightLbs;
  const deltaLbs = Math.round((currentLbs - startLbs) * 10) / 10;
  return { startLbs, currentLbs, deltaLbs, count: sorted.length };
}

export function addPrivatePhoto(
  state: ProgressTrackerState,
  input: {
    photoDataUrl: string;
    fileName: string;
    caption: string;
    weightLbs?: number | null;
    dateKey?: string;
    now?: Date;
  }
): ProgressTrackerState {
  const now = input.now ?? new Date();
  const item: PrivateProgressPhoto = {
    id: `ph_${now.getTime()}_${Math.random().toString(36).slice(2, 6)}`,
    dateKey: input.dateKey ?? formatDateKey(now),
    weightLbs: input.weightLbs ?? null,
    caption: input.caption.trim().slice(0, 240),
    photoDataUrl: input.photoDataUrl,
    fileName: input.fileName || "progress-photo.jpg",
    createdAtIso: now.toISOString(),
  };
  return {
    ...state,
    photos: [item, ...state.photos],
  };
}

export function deletePrivatePhoto(
  state: ProgressTrackerState,
  photoId: string
): ProgressTrackerState {
  return {
    ...state,
    photos: state.photos.filter((p) => p.id !== photoId),
  };
}

export function loadProgressState(): ProgressTrackerState {
  if (typeof window === "undefined" || !window.localStorage) {
    return createInitialProgressState();
  }
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return createInitialProgressState();
    const parsed = JSON.parse(raw) as Partial<ProgressTrackerState>;
    return {
      checkIns: parsed.checkIns && typeof parsed.checkIns === "object" ? parsed.checkIns : {},
      weightEntries: Array.isArray(parsed.weightEntries) ? parsed.weightEntries : [],
      photos: Array.isArray(parsed.photos) ? parsed.photos : [],
      weightUnit: parsed.weightUnit === "kg" ? "kg" : "lbs",
    };
  } catch {
    return createInitialProgressState();
  }
}

export function saveProgressState(state: ProgressTrackerState): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}
