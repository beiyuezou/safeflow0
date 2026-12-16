import { describe, expect, it } from "vitest";

import {
  defenseExtra,
  isBlind,
  nearestDist,
  pushExposed,
  reachSeconds,
  sosPoints,
} from "../safeflow/defense.js";
import IslandSim from "../safeflow/scenes/island.js";
import WaitSim from "../safeflow/scenes/wait.js";

describe("SafeFlow emergency point reach", () => {
  it("places points only at both ends, or evenly at the chosen spacing", () => {
    expect(sosPoints(-40, 40, 0).map((p) => p.x)).toEqual([-38, 38]);
    expect(sosPoints(-40, 40, 40).map((p) => p.x)).toEqual([-20, 20]);
    expect(sosPoints(-40, 40, 20).map((p) => p.x)).toEqual([-30, -10, 10, 30]);
  });

  it("measures the walk to the nearest point at 1.2 m/s", () => {
    const points = sosPoints(-40, 40, 0);
    expect(nearestDist(0, 0, points)).toBe(38);
    expect(nearestDist(30, 0, points)).toBe(8);
    expect(reachSeconds(12)).toBeCloseTo(10);
  });
});

describe("SafeFlow column blind spots", () => {
  const column = [{ x: 0, z: 0, r: 0.3 }];

  it("marks a spot blind only when every camera is blocked by a column", () => {
    const oneCam = [{ x: -10, z: 0 }];
    expect(isBlind(5, 0, oneCam, column)).toBe(true);
    expect(isBlind(5, 3, oneCam, column)).toBe(false);
    expect(isBlind(-5, 0, oneCam, column)).toBe(false);
    expect(isBlind(5, 0, [...oneCam, { x: 10, z: 4 }], column)).toBe(false);
  });

  it("has no blind spots without columns", () => {
    expect(isBlind(5, 0, [{ x: -10, z: 0 }], [])).toBe(false);
  });
});

describe("SafeFlow push-fall exposure", () => {
  it("counts only people within 1.5 m of an edge with no screen doors", () => {
    expect(pushExposed(1.4, "none")).toBe(true);
    expect(pushExposed(1.5, "none")).toBe(false);
    expect(pushExposed(0.3, "half")).toBe(false);
    expect(pushExposed(0.3, "full")).toBe(false);
  });

  it("adds risk for exposure, blind spots and distant emergency points", () => {
    expect(defenseExtra({ exposed: false, blind: false, sosDist: 10 })).toBe(0);
    expect(defenseExtra({ exposed: true, blind: true, sosDist: 31 })).toBe(26);
  });
});

describe("SafeFlow platform scenes", () => {
  const base = { screen: "none", guide: false, sos: 0, mirror: false };

  it("screen doors remove push-fall exposure on the waiting platform", () => {
    expect(new WaitSim("peak", base).stats.cmp["push"]).toBeGreaterThan(0);
    expect(new WaitSim("peak", { ...base, screen: "half" }).stats.cmp["push"]).toBe(0);
  });

  it("denser emergency points shorten the farthest walk", () => {
    const sparse = new WaitSim("peak", base).stats.cmp["sos"] ?? 0;
    const dense = new WaitSim("peak", { ...base, sos: 20 }).stats.cmp["sos"] ?? 0;
    expect(dense).toBeLessThan(sparse);
  });

  it("mirrors or removing columns clear the island platform blind spots", () => {
    const p = { width: 10, screen: "half", columns: true, sos: 40, mirror: false };
    expect(new IslandSim("peak", p).stats.cmp["blind"]).toBeGreaterThan(0);
    expect(new IslandSim("peak", { ...p, mirror: true }).stats.cmp["blind"]).toBe(0);
    expect(new IslandSim("peak", { ...p, columns: false }).stats.cmp["blind"]).toBe(0);
  });
});
