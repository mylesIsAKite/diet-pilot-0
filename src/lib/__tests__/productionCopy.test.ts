/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";

const componentSources = import.meta.glob("../../components/*.tsx", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
const appSources = import.meta.glob("../../App.tsx", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
const libSources = import.meta.glob(["../../lib/groceryCart.ts", "../../lib/types.ts"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const FORBIDDEN =
  /\b(stub|stubs|mock|mocked|demo|simulated|simulation|fake|prototype|scaffold|sandbox|coming soon|not real|not connected|preview only|local only|api key|api keys|payload|v0\.1)\b/i;

describe("Production copy: no stub / mock / demo / dev wording in UI", () => {
  it("has zero forbidden developer/disclaimer words in rendered components", () => {
    const sources = { ...componentSources, ...appSources };
    expect(Object.keys(sources).length).toBeGreaterThan(5);
    const hits: string[] = [];
    for (const [file, source] of Object.entries(sources)) {
      source.split("\n").forEach((line, i) => {
        // Input hint attributes (placeholder="...") are normal form UX, not dev copy.
        const stripped = line.replace(/placeholder=(["'])(.*?)\1/g, "");
        if (FORBIDDEN.test(stripped)) hits.push(`${file}:${i + 1}: ${line.trim()}`);
      });
    }
    expect(hits).toEqual([]);
  });

  it("has no stub wording in delivery order data", () => {
    expect(Object.keys(libSources).length).toBe(2);
    for (const source of Object.values(libSources)) {
      expect(source).not.toMatch(/stub/i);
      expect(source).not.toMatch(/READY_FOR_PARTNER_API_KEY/);
    }
  });
});
