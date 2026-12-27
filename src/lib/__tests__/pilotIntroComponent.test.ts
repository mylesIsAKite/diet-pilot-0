/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PilotIntro } from "../../components/PilotIntro";

const sources = import.meta.glob(["../../components/PilotIntro.tsx", "../../App.tsx"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

describe("Pilot intro component", () => {
  const html = renderToStaticMarkup(createElement(PilotIntro, { onComplete: () => undefined }));
  const intro = sources["../../components/PilotIntro.tsx"] ?? "";
  const app = sources["../../App.tsx"] ?? "";

  it("renders the cannon, flying pit, and empty-then-smiling avocado", () => {
    expect(html).toContain('data-testid="pilot-intro"');
    expect(html).toContain("pilot-cannon-scene");
    expect(html).toContain("pilot-cannon-pit");
    expect(html).toContain("pilot-cannon-hollow");
    expect(html).toContain("pilot-cannon-seated");
    expect(html).toContain("pilot-cannon-mouth-smile");
    expect(html).toContain("POW!");
    expect(html).toContain("THUMP!");
    expect(html).toContain("Diet Pilot");
    expect(html).toContain("Your friendly fuel co-pilot");
  });

  it("shows a Skip button and skips when tapping anywhere", () => {
    expect(html).toMatch(/<button[^>]*class="pilot-intro-skip"[^>]*>Skip<\/button>/);
    expect(intro).toContain("onPointerDown={skip}");
    expect(intro).toContain("LAUNCH_SKIP_FADE_MS");
  });

  it("auto-completes after the intro duration", () => {
    expect(intro).toContain("window.setTimeout(finish, getLaunchIntroDurationMs(reducedMotion))");
    expect(intro).toContain("onComplete()");
  });

  it("is wired into the app with replay options", () => {
    expect(app).toContain("<PilotIntro");
    expect(app).toContain("Replay intro");
    expect(app).toContain("brand-mascot-tap");
  });
});
