import { describe, expect, it } from "vitest";

import { SCENES } from "../safeflow/scenes/index.js";
import RetrofitSim from "../safeflow/scenes/retrofit.js";
import {
  CHECKLIST,
  DIMENSIONS,
  FRUIN_QUEUE,
  assess,
  capGrade,
  gradeOf,
  levelOf,
} from "../safeflow/standard.js";

describe("SafeFlow checklist grading", () => {
  it("grades a lower-is-better item in five bands, A at or under the first cut", () => {
    const cuts = [0, 5, 15, 30];
    expect([0, 5, 6, 15, 30, 31].map((v) => levelOf(v, cuts))).toEqual([4, 3, 2, 2, 1, 0]);
  });

  it("grades a higher-is-better item the other way round", () => {
    const cuts = [1.5, 1, 0.5, 0.25];
    expect([1.5, 1.2, 0.5, 0.3, 0.1].map((v) => levelOf(v, cuts, true))).toEqual([4, 3, 2, 1, 0]);
  });

  it("grades standing density on Fruin's queuing level-of-service boundaries", () => {
    expect(FRUIN_QUEUE).toEqual([1.08, 1.54, 3.59, 5.38]);
    expect(levelOf(4, FRUIN_QUEUE)).toBe(1);
    expect(levelOf(6, FRUIN_QUEUE)).toBe(0);
  });

  it("turns a total score into A at 85, B at 70, C at 55, D at 40, else E", () => {
    expect([85, 84, 70, 55, 40, 39].map(gradeOf)).toEqual(["A", "B", "B", "C", "D", "E"]);
  });

  it("caps the overall grade at D when a critical item is vetoed", () => {
    expect(capGrade("A", true)).toBe("D");
    expect(capGrade("E", true)).toBe("E");
    expect(capGrade("A", false)).toBe("A");
  });

  it("weights only the dimensions a scene covers", () => {
    expect(DIMENSIONS.reduce((s, d) => s + d.weight, 0)).toBe(100);
    const all = { cmp: { walk: 244, time: 360, v: 1.2, smoke: 0 } };
    expect(assess("tunnel", all).score).toBe(100);
    expect(assess("tunnel", all).missing.map((d) => d.id)).toEqual(["fall", "watch", "help", "crowd"]);
  });
});

describe("SafeFlow checklist coverage", () => {
  it("rates every checklist item from a value each scene really reports", () => {
    for (const scene of SCENES) {
      const params = Object.fromEntries(scene.params.map((p) => [p.k, p.def]));
      const sim = scene.build("peak", params);
      const list = CHECKLIST[scene.id] ?? [];
      expect(list.length).toBeGreaterThan(0);
      expect(assess(scene.id, sim.stats).items.map((it) => it.k)).toEqual(list.map((it) => it.k));
    }
  });

  it("vetoes the unprotected old platform and rates the retrofit higher", () => {
    const original = assess(
      "retrofit",
      new RetrofitSim("peak", { screen: "none", guide: false, sos: 0, mirror: false }).stats,
    );
    const retrofit = assess(
      "retrofit",
      new RetrofitSim("peak", { screen: "half", guide: true, sos: 30, mirror: true }).stats,
    );
    expect(original.veto.map((it) => it.k)).toEqual(["push"]);
    expect(["D", "E"]).toContain(original.grade);
    expect(retrofit.veto).toEqual([]);
    expect(retrofit.score).toBeGreaterThan(original.score);
  });
});
