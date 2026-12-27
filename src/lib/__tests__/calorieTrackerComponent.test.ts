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
      "Calorie &amp; Macro Tracker",
      "Daily Calorie Goal",
      'role="progressbar"',
      "Quick Add",
      "From Your Diet Pilot 0 Plan",
      "High-protein Beginner Staples",
      "MEAL_SLOT_LABELS[slot]",
      "Today&apos;s log",
      "Reset Day",
      "Delete entry",
      "saveCalorieTrackerState",
    ]) {
      expect(tracker).toContain(needle);
    }
  });

  it("adds a CALORIES nav item and view to the app", () => {
    expect(appSource).toContain("Calories");
    expect(appSource).toContain("<CalorieTrackerView");
    expect(appSource).toContain('| "calories"');
  });

  it("features the Pilot mascot and the playful landing sections", () => {
    expect(landing).toContain("<PilotMascot");
    expect(landing).toContain("How it works");
    expect(landing).toContain("Why people love it");
    expect(landing).toContain('<details className="faq-item"');
    expect(landing).toContain("$14.99/mo");
    expect(appSource).toContain("bg-blob-coral");
  });

  it("surfaces the built-in calorie & macro tracker on the landing page", () => {
    expect(landing).toContain("Calorie &amp; Macro Tracker");
    expect(landing).toContain("Open Calorie Tracker");
    expect(landing).toContain('onOpenSection("calories")');
    expect(landing).toContain("Automatic Weekly Groceries");
    expect(landing).toContain("Beginner Workouts");
  });
});
