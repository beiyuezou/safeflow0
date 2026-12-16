import { describe, expect, it } from "vitest";

import { SCENES } from "../safeflow/scenes/index.js";
import { buildProposal, crimeWindow, improvement } from "../safeflow/proposal.js";

const retrofit = SCENES.find((s) => s.id === "retrofit");
const current = { screen: "half", guide: true, sos: 30, mirror: true };

describe("SafeFlow retrofit proposal", () => {
  it("reports improvement as the share of the baseline removed, and nothing when the baseline is zero", () => {
    expect(improvement(108, 0)).toBe(100);
    expect(improvement(40, 30)).toBe(25);
    expect(improvement(20, 30)).toBe(-50);
    expect(improvement(1, 1.5, true)).toBe(50);
    expect(improvement(0, 0)).toBeNull();
  });

  it("treats the unprotected platform as an immediate push action with a help-reach window", () => {
    expect(crimeWindow({ screen: "none", guide: false }, { sos: 24 })).toMatchObject({
      blocked: false,
      attack: 0.8,
      response: 20,
      window: 19.2,
    });
  });

  it("makes a set-back waiting line increase attack friction and reduce the opportunity window", () => {
    expect(crimeWindow({ screen: "none", guide: true }, { sos: 24 })).toMatchObject({
      blocked: false,
      attack: 2.1,
      response: 20,
      window: 17.9,
    });
  });

  it("reports a screen door as a blocked direct push path, not an invented stopping time", () => {
    expect(crimeWindow({ screen: "half", guide: true }, { sos: 6 })).toMatchObject({
      blocked: true,
      attack: null,
      response: 5,
      window: 0,
    });
  });

  it("reports a rope gate as a blocked direct push path and names it", () => {
    expect(crimeWindow({ screen: "rope", guide: false }, { sos: 6 })).toMatchObject({
      blocked: true,
      barrier: "绳索门",
      attack: null,
      window: 0,
    });
    const p = buildProposal(retrofit, "peak", { ...current, screen: "rope" });
    if (!p) throw new Error("retrofit scene has no proposal plan");
    expect(p.vetoNow).toBe(false);
    expect(p.measures.find((m) => m.id === "rope")?.adopted).toBe(true);
  });

  it("compares attack friction and help reach for every staged retrofit", () => {
    const p = buildProposal(retrofit, "peak", current);
    if (!p) throw new Error("retrofit scene has no proposal plan");
    const byId = Object.fromEntries(p.windowRows.map((r) => [r.id, r]));
    expect(byId["base"]?.attack).toBe(0.8);
    expect(byId["s1"]?.attack).toBe(2.1);
    expect(byId["s2"]?.response).toBeLessThan(byId["s1"]?.response ?? Infinity);
    expect(byId["s3"]).toMatchObject({ blocked: true, attack: null, window: 0 });
    expect(byId["now"]?.current).toBe(true);
  });

  it("compares the current retrofit against the unprotected baseline over one train cycle", () => {
    const p = buildProposal(retrofit, "peak", current);
    if (!p) throw new Error("retrofit scene has no proposal plan");
    expect(p.vetoBase).toBe(true);
    expect(p.vetoNow).toBe(false);
    expect(p.gain).toBeGreaterThan(0);
    const push = p.kpis.find((k) => k.k === "push");
    expect(push?.base).toBeGreaterThan(0);
    expect(push?.cur).toBe(0);
    expect(push?.pct).toBe(100);
  });

  it("shows that markings and mirrors alone do not lift the push-fall veto, while a screen door does", () => {
    const p = buildProposal(retrofit, "peak", current);
    if (!p) throw new Error("retrofit scene has no proposal plan");
    const byId = Object.fromEntries(p.stages.map((s) => [s.id, s]));
    expect(byId["s1"]?.audit.veto.length).toBe(1);
    expect(byId["s3"]?.audit.veto.length).toBe(0);
    expect(p.recommended).toBe("s3");
    const scores = p.stages.map((s) => s.audit.score);
    expect([...scores].sort((a, b) => a - b)).toEqual(scores);
  });

  it("credits each measure only with the indicators it targets and flags side effects", () => {
    const p = buildProposal(retrofit, "peak", current);
    if (!p) throw new Error("retrofit scene has no proposal plan");
    const mirror = p.measures.find((m) => m.id === "mirror");
    expect(mirror?.effects.map((e) => e.pct)).toEqual([100, 100]);
    const guide = p.measures.find((m) => m.id === "guide");
    expect(guide?.side.map((s) => s.k)).toContain("hidden");
  });

  it("keeps stair crowding as a residual risk no modelled measure addresses", () => {
    const p = buildProposal(retrofit, "peak", current);
    if (!p) throw new Error("retrofit scene has no proposal plan");
    const stair = p.residual.find((r) => r.k === "stair");
    expect(stair?.covered).toBe(false);
  });

  it("has no proposal for scenes without a plan", () => {
    expect(buildProposal(SCENES.find((s) => s.id === "gates"), "peak", {})).toBeNull();
  });
});
