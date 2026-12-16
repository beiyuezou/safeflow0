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
import RetrofitSim from "../safeflow/scenes/retrofit.js";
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

describe("SafeFlow old-platform retrofit", () => {
  const original = { screen: "none", guide: false, sos: 0, mirror: false };

  it("screen doors remove the original platform's push-fall exposure", () => {
    expect(new RetrofitSim("peak", original).stats.cmp["push"]).toBeGreaterThan(0);
    expect(new RetrofitSim("peak", { ...original, screen: "half" }).stats.cmp["push"]).toBe(0);
  });

  it("a lowered rope gate removes push-fall exposure like a screen door", () => {
    expect(new RetrofitSim("peak", { ...original, screen: "rope" }).stats.cmp["push"]).toBe(0);
  });

  it("keeps the rope gate down while the train approaches and lifts it only once the train has stopped", () => {
    const sim = new RetrofitSim("peak", { ...original, screen: "rope" });
    for (let i = 0; i < 700; i++) sim.step(0.1); // t = 70 s，列车逼近
    expect(sim.signal()).toMatchObject({ approaching: true, lift: 0 });
    for (let i = 0; i < 150; i++) sim.step(0.1); // t = 85 s，列车停稳
    expect(sim.signal()).toMatchObject({ approaching: false, stopped: true, lift: 1 });
    const none = new RetrofitSim("peak", original);
    for (let i = 0; i < 850; i++) none.step(0.1);
    expect(none.signal().lift).toBe(0);
  });

  it("counts people in column blind spots and clears them with mirrors", () => {
    const before = new RetrofitSim("peak", original).stats.cmp;
    const after = new RetrofitSim("peak", { ...original, mirror: true }).stats.cmp;
    expect(before["blind"]).toBeGreaterThan(0);
    expect(before["hidden"]).toBeGreaterThan(0);
    expect(after["blind"]).toBe(0);
    expect(after["hidden"]).toBe(0);
  });

  it("denser emergency points shorten the farthest help walk", () => {
    const sparse = new RetrofitSim("peak", original).stats.cmp["sos"] ?? 0;
    const dense = new RetrofitSim("peak", { ...original, sos: 15 }).stats.cmp["sos"] ?? 0;
    expect(dense).toBeLessThan(sparse);
  });

  it("keeps the crowd inside the platform through a full train cycle", () => {
    const sim = new RetrofitSim("peak", original) as RetrofitSim & {
      agents: Array<{ x: number; z: number }>;
    };
    for (let i = 0; i < 900; i++) sim.step(0.1);
    for (const agent of sim.agents) {
      expect(agent.x).toBeGreaterThanOrEqual(-29.2);
      expect(agent.x).toBeLessThanOrEqual(29.2);
      expect(agent.z).toBeGreaterThanOrEqual(0.15);
      expect(agent.z).toBeLessThanOrEqual(5.65);
    }
  });
});
