// The one tool outside callers (the Fetch.ai agent, the Nebius review) use: a SafeFlow
// headless assessment of one scene, next to the same scene with no protective measures.
import { SCENES, sceneList, stationReport } from '../safeflow/headless.js';
import type { Flow, ParamValue, StationReport } from '../safeflow/report.js';

export const SCENE_IDS = SCENES.map((s) => s.id);

type Params = Record<string, ParamValue>;
const plain = (value: unknown): value is ParamValue => ['string', 'number', 'boolean'].includes(typeof value);

export function worstParams(sceneId: string): Params {
  const def = SCENES.find((s) => s.id === sceneId);
  return Object.fromEntries(Object.entries(def?.worst ?? {}).filter((e): e is [string, ParamValue] => plain(e[1])));
}

/* Text settings ("screen=half", "mirror=true", "sos=last") -> the scene's own typed values.
   Keys the scene does not have are reported as ignored; a value it does not offer is an error. */
export function coerceParams(sceneId: string, raw: Record<string, string>) {
  const entry = sceneList().find((s) => s.id === sceneId);
  if (!entry) return null;
  const params: Params = {}, ignored: string[] = [], invalid: string[] = [];
  for (const [key, text] of Object.entries(raw)) {
    const spec = entry.params.find((p) => p.key === key);
    if (!spec) { ignored.push(key); continue; }
    const value = text.trim().toLowerCase();
    const options = spec.options;
    const alias = spec.type === 'toggle'
      ? (['true', '1', 'on', 'yes'].includes(value) ? 'true' : ['false', '0', 'off', 'no'].includes(value) ? 'false' : value)
      : value;
    const hit = alias === 'last' ? options[options.length - 1] : options.find((o) => String(o.value).toLowerCase() === alias);
    if (hit) params[key] = hit.value; else invalid.push(key);
  }
  return { params, ignored, invalid };
}

const brief = (r: StationReport) => ({
  grade: r.grade, score: r.score, capped: r.capped, params: r.params,
  metrics: r.metrics.map((m) => ({ key: m.key, label: m.label, unit: m.unit, value: m.value, grade: m.grade, critical: m.critical })),
  window: r.window,
});
export type ToolBrief = ReturnType<typeof brief>;

export function toolReport(sceneId: string, flow: Flow, raw: Record<string, string>) {
  const coerced = coerceParams(sceneId, raw);
  if (!coerced) return { ok: false as const, error: 'unknown_scene', scenes: SCENE_IDS };
  if (coerced.invalid.length) return { ok: false as const, error: 'invalid_value', invalid: coerced.invalid, scenes: SCENE_IDS };
  const current = stationReport(sceneId, { flow, params: coerced.params });
  const baseline = stationReport(sceneId, { flow, params: worstParams(sceneId) });
  if (!current || !baseline) return { ok: false as const, error: 'unknown_scene', scenes: SCENE_IDS };
  return {
    ok: true as const,
    simulated: true as const,
    sampling: current.sampling,
    source: 'SafeFlow headless simulation',
    note: {
      zh: '模拟比较值，不是实测数据或真实车站评级，也不是预警。',
      en: 'Simulated comparison values: not measured data, not a rating of a real station, not a warning.',
    },
    scene: sceneId, name: current.name, flow,
    ignored: coerced.ignored,
    current: brief(current),
    baseline: brief(baseline),
  };
}
export type ToolResult = ReturnType<typeof toolReport>;
