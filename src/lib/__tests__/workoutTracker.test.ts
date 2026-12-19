import { describe, expect, it } from "vitest";
import {
  EXERCISE_BY_ID,
  EXERCISE_LIBRARY,
  MUSCLE_GROUPS,
  STARTER_TEMPLATES,
} from "../../data/muscles";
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
  getPreviousSetsForExercise,
  removeExerciseFromSession,
  removeSetFromExercise,
  startEmptyWorkout,
  startWorkoutFromTemplate,
  toggleSetComplete,
  updateSetValue,
  updateTemplate,
} from "../workoutTracker";

describe("Expanded Exercise Library", () => {
  it("contains at least 65 real exercises across all major muscle groups", () => {
    expect(MUSCLE_GROUPS.length).toBeGreaterThanOrEqual(11);
    expect(EXERCISE_LIBRARY.length).toBeGreaterThanOrEqual(65);
    for (const group of MUSCLE_GROUPS) {
      expect(group.exercises.length).toBeGreaterThanOrEqual(5);
    }
    expect(Object.keys(EXERCISE_BY_ID).length).toBe(EXERCISE_LIBRARY.length);
  });

  it("ensures every starter template references valid library exercises", () => {
    expect(STARTER_TEMPLATES.length).toBeGreaterThanOrEqual(5);
    for (const tpl of STARTER_TEMPLATES) {
      expect(tpl.exercises.length).toBeGreaterThanOrEqual(5);
      for (const item of tpl.exercises) {
        expect(EXERCISE_BY_ID[item.exerciseId]).toBeDefined();
      }
    }
  });
});

describe("Custom Workout Templates CRUD", () => {
  it("creates, updates, duplicates, clones starter, and deletes templates", () => {
    let list = createTemplate([], {
      name: "Upper Push A",
      notes: "Heavy bench focus",
      exercises: [
        { exerciseId: "chest_barbell_bench_press", sets: 4, reps: "6-8" },
        { exerciseId: "sh_db_lateral_raise", sets: 3, reps: "12-15" },
      ],
    });
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe("Upper Push A");
    expect(list[0].exercises).toHaveLength(2);

    const id = list[0].id;
    list = updateTemplate(list, id, {
      name: "Upper Push A+",
      notes: "Added triceps",
      exercises: [
        { exerciseId: "chest_barbell_bench_press", sets: 4, reps: "6-8" },
        { exerciseId: "tri_cable_pushdown", sets: 3, reps: "12-15" },
      ],
    });
    expect(list[0].name).toBe("Upper Push A+");
    expect(list[0].exercises[1].exerciseId).toBe("tri_cable_pushdown");

    list = duplicateTemplate(list, id);
    expect(list).toHaveLength(2);
    expect(list[0].name).toBe("Upper Push A+ (Copy)");

    list = cloneStarterTemplate(list, STARTER_TEMPLATES[0]);
    expect(list).toHaveLength(3);
    expect(list[0].name).toBe(STARTER_TEMPLATES[0].name);

    list = deleteTemplate(list, id);
    expect(list).toHaveLength(2);
    expect(list.find((t) => t.id === id)).toBeUndefined();
  });

  it("rejects template names shorter than 2 characters", () => {
    expect(() =>
      createTemplate([], {
        name: "A",
        exercises: [{ exerciseId: "chest_push_ups", sets: 3, reps: "10" }],
      })
    ).toThrow(/at least 2 characters/i);
  });
});

describe("Strong-Style Active Workout Session & History", () => {
  it("logs sets, calculates volume, saves to history, and populates PREVIOUS on next workout", () => {
    const start = new Date("2026-12-19T10:00:00.000Z");
    let session = startEmptyWorkout("Push Day", start);
    session = addExerciseToSession(session, "chest_barbell_bench_press", []);
    expect(session.exercises).toHaveLength(1);
    const entryId = session.exercises[0].id;
    expect(session.exercises[0].sets).toHaveLength(4);

    // Log 2 sets and complete them
    const s1 = session.exercises[0].sets[0].id;
    const s2 = session.exercises[0].sets[1].id;
    session = updateSetValue(session, entryId, s1, "weightLbs", "185");
    session = updateSetValue(session, entryId, s1, "reps", "8");
    session = toggleSetComplete(session, entryId, s1);

    session = updateSetValue(session, entryId, s2, "weightLbs", "195");
    session = updateSetValue(session, entryId, s2, "reps", "6");
    session = toggleSetComplete(session, entryId, s2);

    // Add and remove an extra set
    session = addSetToExercise(session, entryId);
    expect(session.exercises[0].sets).toHaveLength(5);
    const extraId = session.exercises[0].sets[4].id;
    session = removeSetFromExercise(session, entryId, extraId);
    expect(session.exercises[0].sets).toHaveLength(4);

    const stats = calculateSessionStats(session);
    expect(stats.completedSets).toBe(2);
    expect(stats.totalVolumeLbs).toBe(185 * 8 + 195 * 6);

    const end = new Date("2026-12-19T10:42:15.000Z");
    const completed = finishWorkoutSession(session, end);
    expect(completed.durationSeconds).toBe(42 * 60 + 15);
    expect(completed.completedSets).toBe(2);
    expect(completed.totalVolumeLbs).toBe(185 * 8 + 195 * 6);
    expect(formatDuration(completed.durationSeconds)).toBe("42:15");

    // Next workout from template should auto-populate PREVIOUS from history
    const history = [completed];
    const prev = getPreviousSetsForExercise("chest_barbell_bench_press", history);
    expect(prev).toEqual([
      { weightLbs: 185, reps: 8 },
      { weightLbs: 195, reps: 6 },
    ]);

    const nextSession = startWorkoutFromTemplate(STARTER_TEMPLATES[0], history);
    const bench = nextSession.exercises[0];
    expect(bench.sets[0].previousLabel).toBe("185 × 8");
    expect(bench.sets[0].weightLbs).toBe("185");
    expect(bench.sets[1].previousLabel).toBe("195 × 6");

    // Removing an exercise works cleanly
    const pruned = removeExerciseFromSession(nextSession, bench.id);
    expect(pruned.exercises.length).toBe(nextSession.exercises.length - 1);
  });
});
