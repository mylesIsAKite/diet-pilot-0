/**
 * Pilot intro animation — timing, phases, and skip logic.
 * Pure helpers so the choreography can be unit-tested without a DOM.
 */

export type LaunchIntroPhase =
  | "pilot-swoop"
  | "pilot-wave"
  | "title-pop"
  | "exit"
  | "done";

export interface LaunchPhaseWindow {
  phase: Exclude<LaunchIntroPhase, "done">;
  startMs: number;
  endMs: number;
}

/** Full Pilot timeline (~2.3s): swoop in, wave + hop, title + progress sweep, zoom/fade out. */
export const LAUNCH_PHASES: readonly LaunchPhaseWindow[] = [
  { phase: "pilot-swoop", startMs: 0, endMs: 650 },
  { phase: "pilot-wave", startMs: 650, endMs: 1200 },
  { phase: "title-pop", startMs: 1200, endMs: 1850 },
  { phase: "exit", startMs: 1850, endMs: 2300 },
];

export const LAUNCH_INTRO_DURATION_MS = 2300;

/** Ultra-brief clean fade used when the user prefers reduced motion. */
export const LAUNCH_REDUCED_MOTION_DURATION_MS = 320;

/** Duration of the quick fade used when the intro is skipped mid-flight. */
export const LAUNCH_SKIP_FADE_MS = 180;

export const LAUNCH_SKIP_KEYS: readonly string[] = [
  "Escape",
  "Enter",
  " ",
  "Spacebar",
];

export function isLaunchSkipKey(key: string): boolean {
  return LAUNCH_SKIP_KEYS.includes(key);
}

export function getLaunchIntroDurationMs(reducedMotion: boolean): number {
  return reducedMotion
    ? LAUNCH_REDUCED_MOTION_DURATION_MS
    : LAUNCH_INTRO_DURATION_MS;
}

export function getLaunchIntroPhase(
  elapsedMs: number,
  options: { reducedMotion?: boolean; skipped?: boolean } = {}
): LaunchIntroPhase {
  if (options.skipped) return "done";

  const elapsed = Math.max(0, elapsedMs);

  if (options.reducedMotion) {
    return elapsed >= LAUNCH_REDUCED_MOTION_DURATION_MS ? "done" : "exit";
  }

  for (const window of LAUNCH_PHASES) {
    if (elapsed < window.endMs) return window.phase;
  }
  return "done";
}

/** Progress through the full intro, clamped to [0, 1]. */
export function getLaunchIntroProgress(
  elapsedMs: number,
  reducedMotion = false
): number {
  const duration = getLaunchIntroDurationMs(reducedMotion);
  return Math.max(0, Math.min(1, elapsedMs / duration));
}

export function shouldPlayLaunchIntro(options: {
  alreadyPlayedThisSession?: boolean;
}): boolean {
  return !options.alreadyPlayedThisSession;
}
