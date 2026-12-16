import { describe, expect, it } from "vitest";

import { Grid, densityColor, mulberry32, riskScore } from "../safeflow/engine.js";

describe("SafeFlow density rules", () => {
  it("uses the documented green, yellow, orange and red thresholds", () => {
    expect(densityColor(0)).toBe("#22c55e");
    expect(densityColor(1.99)).toBe("#22c55e");
    expect(densityColor(2)).toBe("#eab308");
    expect(densityColor(3.99)).toBe("#eab308");
    expect(densityColor(4)).toBe("#f97316");
    expect(densityColor(7.99)).toBe("#f97316");
    expect(densityColor(8)).toBe("#ef4444");
  });

  it("scores eight people per square metre as 64 and caps added risk at 99", () => {
    expect(riskScore(0)).toBe(0);
    expect(riskScore(8)).toBe(64);
    expect(riskScore(8, 40)).toBe(99);
  });
});

describe("SafeFlow grid and deterministic simulation", () => {
  it("counts agents in their one-metre grid cells", () => {
    const grid = new Grid(0, 3, 0, 2);

    grid.hit(0.2, 0.2);
    grid.hit(0.8, 0.7);
    grid.hit(1.2, 0.2);

    expect(grid.density(0.1, 0.1)).toBe(2);
    expect(grid.density(1.1, 0.1)).toBe(1);
    expect(grid.density(2.1, 0.1)).toBe(0);
  });

  it("replays the same seeded crowd sequence", () => {
    const first = mulberry32(101);
    const second = mulberry32(101);

    expect([first(), first(), first()]).toEqual([second(), second(), second()]);
  });
});
