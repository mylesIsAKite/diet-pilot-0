import { describe, expect, it } from "vitest";
import {
  addPrivatePhoto,
  addWeightEntry,
  calculateStreaks,
  createInitialProgressState,
  deletePrivatePhoto,
  getWeightTrendSummary,
  toggleCheckInField,
  validateWeightInput,
} from "../progressTracker";

describe("Progress & Streak Tracker", () => {
  it("computes current streak and best streak across check-in days", () => {
    let state = createInitialProgressState();
    state = toggleCheckInField(state, "2026-12-10", "mealsHit");
    state = toggleCheckInField(state, "2026-12-11", "workoutDone");
    state = toggleCheckInField(state, "2026-12-12", "mealsHit");
    state = toggleCheckInField(state, "2026-12-18", "mealsHit");
    state = toggleCheckInField(state, "2026-12-19", "workoutDone");

    const stats = calculateStreaks(state.checkIns, "2026-12-19");
    expect(stats.currentStreak).toBe(2);
    expect(stats.bestStreak).toBe(3);
    expect(stats.totalActiveDays).toBe(5);
  });

  it("enforces 100–500 lbs and 45–227 kg weight bounds and calculates trend delta", () => {
    expect(validateWeightInput("99", "lbs").valid).toBe(false);
    expect(validateWeightInput("501", "lbs").valid).toBe(false);
    expect(validateWeightInput("100", "lbs").valid).toBe(true);
    expect(validateWeightInput("500", "lbs").valid).toBe(true);
    expect(validateWeightInput("44", "kg").valid).toBe(false);
    expect(validateWeightInput("228", "kg").valid).toBe(false);
    expect(validateWeightInput("80", "kg").valid).toBe(true);

    let state = createInitialProgressState();
    const bad = addWeightEntry(state, { weightRaw: "75", dateKey: "2026-12-10" });
    expect(bad.error).toMatch(/100–500/);

    state = addWeightEntry(state, { weightRaw: "190", dateKey: "2026-12-10" }).state;
    state = addWeightEntry(state, { weightRaw: "186.5", dateKey: "2026-12-19" }).state;
    const summary = getWeightTrendSummary(state.weightEntries, 190);
    expect(summary.startLbs).toBe(190);
    expect(summary.currentLbs).toBe(186.5);
    expect(summary.deltaLbs).toBe(-3.5);
  });

  it("stores and deletes private progress photos", () => {
    let state = createInitialProgressState();
    state = addPrivatePhoto(state, {
      photoDataUrl: "data:image/png;base64,AAA",
      fileName: "week4.png",
      caption: "Week 4 milestone",
      weightLbs: 185,
      dateKey: "2026-12-19",
    });
    expect(state.photos).toHaveLength(1);
    expect(state.photos[0].caption).toBe("Week 4 milestone");

    state = deletePrivatePhoto(state, state.photos[0].id);
    expect(state.photos).toHaveLength(0);
  });
});
