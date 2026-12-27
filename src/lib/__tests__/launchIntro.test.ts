import { describe, expect, it } from "vitest";
import {
  getLaunchIntroDurationMs,
  getLaunchIntroPhase,
  getLaunchIntroProgress,
  isLaunchSkipKey,
  LAUNCH_INTRO_DURATION_MS,
  LAUNCH_PHASES,
  LAUNCH_REDUCED_MOTION_DURATION_MS,
  LAUNCH_SKIP_FADE_MS,
  shouldPlayLaunchIntro,
} from "../launchIntro";

describe("Pilot intro animation timeline", () => {
  it("defines the four cannon-gag beats totalling ~2.7s", () => {
    expect(LAUNCH_PHASES.map((p) => p.phase)).toEqual([
      "cannon-ready",
      "pit-flight",
      "pit-impact",
      "smile-bounce",
    ]);
    expect(LAUNCH_PHASES[0].startMs).toBe(0);
    expect(LAUNCH_PHASES[0].endMs).toBe(450);
    expect(LAUNCH_PHASES[1].endMs).toBe(1150);
    expect(LAUNCH_PHASES[2].endMs).toBe(1550);
    for (let i = 1; i < LAUNCH_PHASES.length; i++) {
      expect(LAUNCH_PHASES[i].startMs).toBe(LAUNCH_PHASES[i - 1].endMs);
    }
    expect(LAUNCH_PHASES[LAUNCH_PHASES.length - 1].endMs).toBe(LAUNCH_INTRO_DURATION_MS);
    expect(LAUNCH_INTRO_DURATION_MS).toBeGreaterThanOrEqual(2400);
    expect(LAUNCH_INTRO_DURATION_MS).toBeLessThanOrEqual(2800);
  });

  it("maps elapsed time to the correct choreography phase", () => {
    expect(getLaunchIntroPhase(0)).toBe("cannon-ready");
    expect(getLaunchIntroPhase(449)).toBe("cannon-ready");
    expect(getLaunchIntroPhase(450)).toBe("pit-flight");
    expect(getLaunchIntroPhase(1149)).toBe("pit-flight");
    expect(getLaunchIntroPhase(1150)).toBe("pit-impact");
    expect(getLaunchIntroPhase(1549)).toBe("pit-impact");
    expect(getLaunchIntroPhase(1550)).toBe("smile-bounce");
    expect(getLaunchIntroPhase(2699)).toBe("smile-bounce");
    expect(getLaunchIntroPhase(2700)).toBe("done");
    expect(getLaunchIntroPhase(-50)).toBe("cannon-ready");
  });

  it("reports clamped progress", () => {
    expect(getLaunchIntroProgress(-10)).toBe(0);
    expect(getLaunchIntroProgress(1350)).toBeCloseTo(0.5, 5);
    expect(getLaunchIntroProgress(9999)).toBe(1);
  });
});

describe("Pilot intro reduced motion & skip logic", () => {
  it("uses an ultra-brief fade and skips straight to the smile frame under reduced motion", () => {
    expect(getLaunchIntroDurationMs(false)).toBe(LAUNCH_INTRO_DURATION_MS);
    expect(getLaunchIntroDurationMs(true)).toBe(LAUNCH_REDUCED_MOTION_DURATION_MS);
    expect(LAUNCH_REDUCED_MOTION_DURATION_MS).toBeLessThanOrEqual(400);
    expect(getLaunchIntroPhase(0, { reducedMotion: true })).toBe("smile-bounce");
    expect(getLaunchIntroPhase(319, { reducedMotion: true })).toBe("smile-bounce");
    expect(getLaunchIntroPhase(320, { reducedMotion: true })).toBe("done");
  });

  it("ends immediately when skipped and recognizes Escape / Enter / Space", () => {
    expect(getLaunchIntroPhase(100, { skipped: true })).toBe("done");
    expect(getLaunchIntroPhase(100, { skipped: true, reducedMotion: true })).toBe("done");
    expect(LAUNCH_SKIP_FADE_MS).toBeLessThanOrEqual(250);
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
