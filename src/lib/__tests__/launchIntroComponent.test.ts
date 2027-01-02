/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LaunchIntro } from "../../components/LaunchIntro";

const sources = import.meta.glob(
  ["../../components/*.tsx", "../../App.tsx", "../../main.tsx", "../../*.css"],
  { query: "?raw", import: "default", eager: true }
) as Record<string, string>;

describe("Launch intro component (slash strikes into 0 to form Ø)", () => {
  const html = renderToStaticMarkup(createElement(LaunchIntro, { onComplete: () => undefined }));
  const intro = sources["../../components/LaunchIntro.tsx"] ?? "";
  const app = sources["../../App.tsx"] ?? "";

  it("renders the 0, the diagonal slash, and the official wordmark", () => {
    expect(html).toContain('class="launch-intro"');
    expect(html).toContain("launch-zero");
    expect(html).toContain("launch-slash");
    expect(html).toContain("logo-wordmark-light.png");
  });

  it("shows a Skip button and skips when tapping anywhere", () => {
    expect(html).toMatch(/<button[^>]*class="launch-skip-btn"[^>]*>\s*Skip\s*<\/button>/);
    expect(intro).toContain("onPointerDown={skip}");
    expect(intro).toContain("LAUNCH_SKIP_FADE_MS");
  });

  it("auto-completes after the intro duration and supports reduced motion", () => {
    expect(intro).toContain("window.setTimeout(finish, getLaunchIntroDurationMs(reducedMotion))");
    expect(intro).toContain("prefers-reduced-motion");
    expect(intro).toContain("onComplete()");
  });

  it("is wired into the app with a Replay intro option", () => {
    expect(app).toContain("<LaunchIntro");
    expect(app).toContain("Replay intro");
  });
});

describe("Avocado mascot and playful theme removed", () => {
  it("has no Pilot avocado mascot, cannon intro, or playful theme files", () => {
    const files = Object.keys(sources);
    expect(files.length).toBeGreaterThan(5);
    expect(files.some((f) => /PilotIntro|PilotMascot|playful\.css/.test(f))).toBe(false);
    for (const [file, source] of Object.entries(sources)) {
      expect(source, file).not.toMatch(/PilotMascot|PilotIntro|pilot-cannon|pilot-hero|brand-mascot|bg-blob|🥑|Fredoka/);
    }
  });
});
