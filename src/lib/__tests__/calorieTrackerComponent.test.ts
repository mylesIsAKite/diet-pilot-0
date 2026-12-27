/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";

const components = import.meta.glob("../../components/*.tsx", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
const app = import.meta.glob("../../App.tsx", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

describe("Calorie tracker component wiring", () => {
  const tracker = components["../../components/CalorieTrackerView.tsx"] ?? "";
  const landing = components["../../components/LandingPreview.tsx"] ?? "";
  const appSource = app["../../App.tsx"] ?? "";

  it("renders the tracker with goal, progress, quick add, log, delete, and reset controls", () => {
    expect(tracker).not.toBe("");
    for (const needle of [
      "CALORIE &amp; MACRO TRACKER",
      "DAILY CALORIE GOAL",
      'role="progressbar"',
      "QUICK ADD",
      "FROM YOUR DIET PILOT 0 PLAN",
      "HIGH-PROTEIN BEGINNER STAPLES",
      "MEAL_SLOT_LABELS[slot]",
      "TODAY&apos;S LOG",
      "RESET DAY",
      "Delete entry",
      "saveCalorieTrackerState",
    ]) {
      expect(tracker).toContain(needle);
    }
  });

  it("adds a CALORIES nav item and view to the app", () => {
    expect(appSource).toContain("CALORIES");
    expect(appSource).toContain("<CalorieTrackerView");
    expect(appSource).toContain('| "calories"');
  });

  it("surfaces the built-in calorie & macro tracker on the landing page", () => {
    expect(landing).toContain("Calorie &amp; Macro Tracker");
    expect(landing).toContain("OPEN CALORIE TRACKER");
    expect(landing).toContain('onOpenSection("calories")');
    expect(landing).toContain("Automatic Weekly Groceries");
    expect(landing).toContain("Beginner Workouts");
  });
});
