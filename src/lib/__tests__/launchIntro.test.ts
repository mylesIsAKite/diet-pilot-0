import { describe, expect, it } from "vitest";
import {
  getLaunchIntroDurationMs,
  getLaunchIntroPhase,
  getLaunchIntroProgress,
  isLaunchSkipKey,
  LAUNCH_INTRO_DURATION_MS,
  LAUNCH_PHASES,
  LAUNCH_REDUCED_MOTION_DURATION_MS,
  shouldPlayLaunchIntro,
} from "../launchIntro";

describe("Launch unlock animation timeline", () => {
  it("defines four contiguous phases totalling ~2.05s", () => {
    expect(LAUNCH_PHASES.map((p) => p.phase)).toEqual([
      "zero-enter",
      "slash-strike",
      "unlock-flash",
      "exit",
    ]);
    expect(LAUNCH_PHASES[0].startMs).toBe(0);
    for (let i = 1; i < LAUNCH_PHASES.length; i++) {
      expect(LAUNCH_PHASES[i].startMs).toBe(LAUNCH_PHASES[i - 1].endMs);
    }
    expect(LAUNCH_PHASES[LAUNCH_PHASES.length - 1].endMs).toBe(LAUNCH_INTRO_DURATION_MS);
    expect(LAUNCH_INTRO_DURATION_MS).toBeGreaterThanOrEqual(1900);
    expect(LAUNCH_INTRO_DURATION_MS).toBeLessThanOrEqual(2200);
  });

  it("maps elapsed time to the correct choreography phase", () => {
    expect(getLaunchIntroPhase(0)).toBe("zero-enter");
    expect(getLaunchIntroPhase(449)).toBe("zero-enter");
    expect(getLaunchIntroPhase(450)).toBe("slash-strike");
    expect(getLaunchIntroPhase(919)).toBe("slash-strike");
    expect(getLaunchIntroPhase(920)).toBe("unlock-flash");
    expect(getLaunchIntroPhase(1549)).toBe("unlock-flash");
    expect(getLaunchIntroPhase(1550)).toBe("exit");
    expect(getLaunchIntroPhase(2049)).toBe("exit");
    expect(getLaunchIntroPhase(2050)).toBe("done");
    expect(getLaunchIntroPhase(-50)).toBe("zero-enter");
  });

  it("reports clamped progress", () => {
    expect(getLaunchIntroProgress(-10)).toBe(0);
    expect(getLaunchIntroProgress(1025)).toBeCloseTo(0.5, 5);
    expect(getLaunchIntroProgress(9999)).toBe(1);
  });
});

describe("Launch intro reduced motion & skip logic", () => {
  it("uses an ultra-brief fade and skips straight to the exit phase under reduced motion", () => {
    expect(getLaunchIntroDurationMs(false)).toBe(LAUNCH_INTRO_DURATION_MS);
    expect(getLaunchIntroDurationMs(true)).toBe(LAUNCH_REDUCED_MOTION_DURATION_MS);
    expect(LAUNCH_REDUCED_MOTION_DURATION_MS).toBeLessThanOrEqual(400);
    expect(getLaunchIntroPhase(0, { reducedMotion: true })).toBe("exit");
    expect(getLaunchIntroPhase(319, { reducedMotion: true })).toBe("exit");
    expect(getLaunchIntroPhase(320, { reducedMotion: true })).toBe("done");
  });

  it("ends immediately when skipped and recognizes Escape / Enter / Space", () => {
    expect(getLaunchIntroPhase(100, { skipped: true })).toBe("done");
    expect(getLaunchIntroPhase(100, { skipped: true, reducedMotion: true })).toBe("done");
    for (const key of ["Escape", "Enter", " ", "Spacebar"]) {
      expect(isLaunchSkipKey(key)).toBe(true);
    }
    for (const key of ["a", "Tab", "ArrowDown"]) {
      expect(isLaunchSkipKey(key)).toBe(false);
    }
  });

  it("plays on a fresh load", () => {
    expect(shouldPlayLaunchIntro({})).toBe(true);
    expect(shouldPlayLaunchIntro({ alreadyPlayedThisSession: false })).toBe(true);
    expect(shouldPlayLaunchIntro({ alreadyPlayedThisSession: true })).toBe(false);
  });
});
