import type { WeeklyPlanResult } from "./types";

export const PLAN_LOCK_STORAGE_KEY = "dp0_meal_plan_lock_v1";

export interface SlotSelection {
  protein: number;
  veggie: number;
  carb: number;
  sauce: number;
  format: number;
}

export interface PlanLockState {
  locked: boolean;
  lockedAtIso: string | null;
  rotationOffset: number;
  slots: SlotSelection;
  /** Snapshot of the weekly plan at the moment it was locked. */
  plan: WeeklyPlanResult | null;
}

export type PlanAction = "shuffle" | "rotate" | "swap-slot";

export const DEFAULT_SLOTS: SlotSelection = {
  protein: 0,
  veggie: 0,
  carb: 0,
  sauce: 0,
  format: 0,
};

export function createUnlockedPlanState(): PlanLockState {
  return {
    locked: false,
    lockedAtIso: null,
    rotationOffset: 0,
    slots: { ...DEFAULT_SLOTS },
    plan: null,
  };
}

/** Shuffle, rotate, and slot swaps are only allowed while the plan is unlocked. */
export function canModifyPlan(state: Pick<PlanLockState, "locked">): boolean {
  return !state.locked;
}

export function lockPlan(
  state: PlanLockState,
  snapshot: {
    plan: WeeklyPlanResult;
    rotationOffset: number;
    slots: SlotSelection;
    now?: Date;
  }
): PlanLockState {
  return {
    ...state,
    locked: true,
    lockedAtIso: (snapshot.now ?? new Date()).toISOString(),
    rotationOffset: snapshot.rotationOffset,
    slots: { ...snapshot.slots },
    plan: snapshot.plan,
  };
}

export function unlockPlan(state: PlanLockState): PlanLockState {
  return { ...state, locked: false, lockedAtIso: null, plan: null };
}

function isSlotSelection(value: unknown): value is SlotSelection {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (["protein", "veggie", "carb", "sauce", "format"] as const).every(
    (k) => typeof v[k] === "number" && Number.isFinite(v[k] as number)
  );
}

export function parsePlanLockState(raw: string | null): PlanLockState {
  if (!raw) return createUnlockedPlanState();
  try {
    const parsed = JSON.parse(raw) as Partial<PlanLockState>;
    const locked = parsed.locked === true && !!parsed.plan;
    return {
      locked,
      lockedAtIso: locked && typeof parsed.lockedAtIso === "string" ? parsed.lockedAtIso : null,
      rotationOffset:
        typeof parsed.rotationOffset === "number" ? parsed.rotationOffset : 0,
      slots: isSlotSelection(parsed.slots) ? parsed.slots : { ...DEFAULT_SLOTS },
      plan: locked ? (parsed.plan as WeeklyPlanResult) : null,
    };
  } catch {
    return createUnlockedPlanState();
  }
}

export function loadPlanLockState(): PlanLockState {
  if (typeof window === "undefined" || !window.localStorage) {
    return createUnlockedPlanState();
  }
  try {
    return parsePlanLockState(window.localStorage.getItem(PLAN_LOCK_STORAGE_KEY));
  } catch {
    return createUnlockedPlanState();
  }
}

export function savePlanLockState(state: PlanLockState): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(PLAN_LOCK_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}
