import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { EN } from "../safeflow/i18n-en.js";
import { getLang, missing, setLang, t, tc, translate } from "../safeflow/i18n.js";
import { PLANS, buildProposal } from "../safeflow/proposal.js";
import { SCENES } from "../safeflow/scenes/index.js";
import { CHECKLIST, DIMENSIONS, REFS, assess } from "../safeflow/standard.js";

const HAN = /[\u3400-\u9fff]/;
const en = (text: unknown) => translate(text, undefined, "en");

/* 收集一个值里的所有字符串（对象、数组逐层展开，函数跳过） */
function strings(value: unknown, out: string[] = [], seen = new Set<unknown>()): string[] {
  if (typeof value === "string") out.push(value);
  else if (value && typeof value === "object" && !ArrayBuffer.isView(value) && !seen.has(value)) {
    seen.add(value);
    for (const v of Object.values(value)) strings(v, out, seen);
  }
  return out;
}
const untranslated = (list: string[]) => [...new Set(list)].filter((s) => HAN.test(String(en(s))));

describe("SafeFlow language switch", () => {
  afterEach(() => setLang("en"));

  it("opens in English for a first-time visitor and remembers the last choice", () => {
    expect(getLang()).toBe("en");
    setLang("zh");
    expect(window.localStorage.getItem("safeflow.lang")).toBe("zh");
  });

  it("shows the original Chinese untouched in Chinese mode and the English text in English mode", () => {
    setLang("zh");
    expect(t("推落暴露")).toBe("推落暴露");
    expect(t("参数 · {name}", { name: "站台等车" })).toBe("参数 · 站台等车");
    setLang("en");
    expect(t("推落暴露")).toBe("Push-fall exposure");
    expect(t("参数 · {name}", { name: "站台等车" })).toBe("Settings · Platform waiting");
  });

  it("translates sentences the simulation composes, keeping their numbers", () => {
    expect(en("第 7 级台阶")).toBe("Step 7");
    expect(en("每 15 m")).toBe("Every 15 m");
    expect(en("24 m · 约 20 s")).toBe("24 m · about 20 s");
    expect(en("离应急点最远的人要走 24 m，约 20 s 才够得着求助和 AED。")).toBe(
      "The person farthest from an emergency point has to walk 24 m, about 20 s, to reach help and an AED.",
    );
  });

  it("uses a place-specific wording only in that place", () => {
    expect(tc("rail", "站台")).toBe("Wait");
    expect(tc("group", "站台")).toBe("Platforms");
    expect(tc("rail", "场景")).toBe("Scenes");
  });

  it("has English for every scene's name, settings, comparison rows, live figures and cell details", () => {
    const found: string[] = [];
    for (const scene of SCENES) {
      found.push(scene.name, scene.sub);
      for (const p of scene.params) strings([p.label, p.opts], found);
      strings(scene.cmp, found);
      for (const flow of ["peak", "off"]) {
        for (const params of [scene.worst, {}]) {
          const defaults = Object.fromEntries(scene.params.map((p) => [p.k, p.def]));
          const sim = scene.build(flow, { ...defaults, ...params });
          for (let i = 0; i < 300; i++) sim.step(0.1);
          strings(sim.stats.nums, found);
          if (sim.info) {
            const g = sim.grid;
            for (let ix = 0; ix < g.nx; ix += 2) {
              for (let iz = 0; iz < g.nz; iz++) strings(sim.info(g.ox + ix + 0.5, g.oz + iz + 0.5), found);
            }
          }
        }
      }
    }
    expect(untranslated(found)).toEqual([]);
  });

  it("has English for the whole checklist: dimensions, items, bases and sources", () => {
    const found = strings([DIMENSIONS, CHECKLIST, REFS]);
    for (const scene of SCENES) strings(assess(scene.id, scene.build("peak", scene.worst).stats), found);
    expect(untranslated(found)).toEqual([]);
  });

  it("has English for everything the retrofit proposal says, in the baseline and a retrofitted setup", () => {
    const scene = SCENES.find((s) => s.id === "retrofit")!;
    const plan = PLANS["retrofit"] as { measures: Array<{ sideNote?: Record<string, string> }> };
    const found = strings(plan.measures.map((m) => m.sideNote));
    for (const params of [scene.worst, { screen: "rope", guide: true, sos: 30, mirror: false }]) {
      const d = buildProposal(scene, "peak", params)!;
      strings([d.kpis, d.diagnosis, d.measures, d.stages, d.residual, d.unmodeled, d.windowRows, d.base.window, d.now.window], found);
    }
    expect(untranslated(found)).toEqual([]);
  });

  it("has an English entry for every piece of text written into the screens", () => {
    const keys: string[] = [];
    for (const file of ["app.jsx", "Checklist.jsx", "ProposalPanel.jsx"]) {
      const src = readFileSync(resolve(__dirname, "../safeflow", file), "utf8");
      const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^'\n]*$/gm, "");
      for (const m of code.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) if (HAN.test(m[1] ?? "")) keys.push(m[1] ?? "");
      /* 写在标签之间、没有经过 t() 的中文会直接显示出来 */
      const bare = code.replace(/'(?:[^'\\\n]|\\.)*'/g, "").replace(/(规范|文献|假设):/g, "");
      expect(bare.match(/[\u3400-\u9fff]+/g) ?? [], file).toEqual(["切换语言"].filter(() => file === "app.jsx"));
    }
    const lacking = [...new Set(keys)].filter(
      (k) => !(k in EN) && !(`rail|${k}` in EN) && !(`group|${k}` in EN),
    );
    expect(lacking).toEqual([]);
    expect([...missing].filter((s) => HAN.test(s) && !(s in EN))).toEqual([]);
  });
});
