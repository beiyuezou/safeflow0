import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { SCENES, sceneList, stationReport } from "../safeflow/headless.js";

const HAN = /[\u3400-\u9fff]/;
const retrofit = SCENES.find((s) => s.id === "retrofit")!;

describe("SafeFlow reports for a host application", () => {
  it("caps the unprotected old platform at D or worse and names push-fall exposure as the reason", () => {
    const report = stationReport("retrofit", { params: retrofit.worst as Record<string, string | number | boolean> })!;
    expect(report.capped).toBe(true);
    expect(report.cappedBy).toContain("push");
    expect(["D", "E"]).toContain(report.grade);
    expect(report.window?.blocked).toBe(false);
  });

  it("lifts the cap and reports the push path as blocked once full-height screen doors are fitted", () => {
    const report = stationReport("retrofit", { params: { screen: "full" } })!;
    expect(report.capped).toBe(false);
    expect(report.window?.blocked).toBe(true);
  });

  it("marks every report as simulated worst-of-cycle data that survives being sent as JSON, with English for every label", () => {
    for (const scene of SCENES) {
      const report = stationReport(scene.id)!;
      expect(report.simulated).toBe(true);
      expect(report.sampling).toBe("worst-of-cycle");
      expect(report.metrics.length).toBeGreaterThan(0);
      expect(JSON.parse(JSON.stringify(report))).toEqual(report);
      for (const text of [report.name, ...report.metrics.flatMap((m) => [m.label, m.unit, m.basis])]) {
        expect(HAN.test(text.en), `${scene.id}: ${text.zh}`).toBe(false);
      }
    }
  });

  it("ignores parameters a scene does not have and returns nothing for an unknown scene", () => {
    const report = stationReport("retrofit", { params: { screen: "half", nonsense: 1 } })!;
    expect(report.params["screen"]).toBe("half");
    expect(report.params).not.toHaveProperty("nonsense");
    expect(stationReport("no-such-scene")).toBeNull();
  });

  it("lists every scene with parameters whose default is one of the offered options", () => {
    const list = sceneList();
    expect(list).toHaveLength(SCENES.length);
    for (const scene of list) {
      expect(HAN.test(scene.name.en)).toBe(false);
      for (const p of scene.params) expect(p.options.map((o) => o.value)).toContain(p.default);
    }
  });
});

describe("SafeFlow styles inside a host page", () => {
  const css = readFileSync(path.resolve(__dirname, "../safeflow/style.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

  it("keeps every rule inside the .safeflow container so the host page is never restyled", () => {
    const selectors = css
      .replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "")
      .replace(/@(?:media|container)[^{]*\{/g, "")
      .split("}")
      .map((rule) => rule.split("{")[0]!.trim())
      .filter(Boolean)
      .flatMap((sel) => sel.split(/,(?![^(]*\))/).map((s) => s.trim()));
    expect(selectors.length).toBeGreaterThan(300);
    expect(selectors.filter((s) => !s.startsWith(".safeflow"))).toEqual([]);
  });

  it("never sizes or pins anything to the browser window", () => {
    expect(css).not.toMatch(/position:\s*fixed/);
    expect(css).not.toMatch(/\d(vw|vh|dvh)\b/);
    expect(css).not.toMatch(/@media[^{]*width/);
  });
});
