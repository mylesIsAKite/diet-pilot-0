import { describe, expect, it } from "vitest";
import { EXERCISE_LIBRARY } from "../../data/muscles";
import { getExerciseFormGuide } from "../exerciseFormGuide";

describe("Exercise Form Visual Guides", () => {
  it("provides a valid diagram pattern, setup, >= 3 execution steps, breathing, and mistakes for all 77 exercises", () => {
    expect(EXERCISE_LIBRARY.length).toBeGreaterThanOrEqual(77);
    const patternsSeen = new Set<string>();

    for (const ex of EXERCISE_LIBRARY) {
      const guide = getExerciseFormGuide(ex);
      expect(guide.exerciseId).toBe(ex.id);
      expect(guide.patternLabel.length).toBeGreaterThan(2);
      expect(guide.setup.length).toBeGreaterThan(15);
      expect(guide.execution.length).toBeGreaterThanOrEqual(3);
      expect(guide.breathing.length).toBeGreaterThan(10);
      expect(guide.mistakes.length).toBeGreaterThanOrEqual(3);
      patternsSeen.add(guide.pattern);
    }

    expect(patternsSeen.size).toBeGreaterThanOrEqual(11);
  });
});
