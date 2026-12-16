/* 面向宿主应用（如 ATLAS）的评估结果 —— 纯函数、纯数据，不依赖 Three.js，也不碰页面。
   stationReport() 不渲染画面，直接推演一个进站周期并按检查体系评级；
   liveReport() 把正在运行的沙盘的当前读数整理成同样的结构，供 onReport 回传。
   所有数值都是模拟比较值，不是实测客流，也不含任何真实个人信息。 */
import { SCENES } from './scenes/index.js';
import { assess } from './standard.js';
import { PLANS, crimeWindow, worstCycle } from './proposal.js';
import { translate } from './i18n.js';

export const REPORT_VERSION = 1;

/* 文字一律同时给出中文原文与英文，宿主按自己的语言取用 */
const both = (s) => ({ zh: s, en: String(translate(s, undefined, 'en')).trim() });
const num = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : null);

export const defaultParams = (def) => Object.fromEntries(def.params.map((p) => [p.k, p.def !== undefined ? p.def : p.t === 'toggle' ? false : p.opts ? p.opts[0][0] : 0]));

const findScene = (id) => SCENES.find((s) => s.id === id) || null;

/* 可嵌入的场景目录：编号、名称、可由宿主指定的参数 */
export function sceneList() {
  return SCENES.map((def) => ({
    id: def.id,
    name: both(def.name),
    summary: both(def.sub),
    hasProposal: !!PLANS[def.id],
    params: def.params.filter((p) => p.t === 'seg' || p.t === 'toggle').map((p) => ({
      key: p.k,
      label: both(p.label),
      type: p.t === 'toggle' ? 'toggle' : 'choice',
      default: defaultParams(def)[p.k],
      options: p.opts ? p.opts.map(([value, label]) => ({ value, label: both(label) })) : [{ value: false, label: both('关') }, { value: true, label: both('开') }],
    })),
  }));
}

function reportFrom(def, flow, params, stats, sampling) {
  const audit = assess(def.id, stats);
  const top = stats.top;
  return {
    version: REPORT_VERSION,
    simulated: true,                         // 提醒宿主：模拟比较值，不可当作实测或预测
    sampling,                                // 'live' 当前瞬时读数；'worst-of-cycle' 一个周期内的最不利值
    scene: def.id,
    name: both(def.name),
    flow,
    params: { ...params },
    grade: audit.grade,
    score: audit.score,
    capped: audit.veto.length > 0,           // 关键项落到最差档，总评被封顶为 D
    cappedBy: audit.veto.map((it) => it.k),
    assumedItems: audit.assumed,             // 分档依据为“假设”的检查项数量
    peakDensity: num(stats.peak),
    hotspot: top ? { x: num(top.x), z: num(top.z), count: num(top.count), risk: num(top.risk) } : null,
    metrics: audit.items.map((it) => ({
      key: it.k,
      label: both(it.label),
      unit: both(it.unit || ''),
      value: num(it.value),
      grade: it.grade,
      critical: !!it.critical,
      basis: both(it.basis.type),
    })),
    window: PLANS[def.id] ? crimeWindow(params, stats.cmp) : null,
  };
}

export const liveReport = (def, flow, params, stats) => reportFrom(def, flow, params, stats, 'live');

/* 不渲染画面的评估：未知场景返回 null */
export function stationReport(sceneId, options = {}) {
  const def = findScene(sceneId);
  if (!def) return null;
  const flow = options.flow === 'off' ? 'off' : 'peak';
  const given = options.params || {};
  const params = { ...defaultParams(def), ...Object.fromEntries(def.params.filter((p) => p.k in given).map((p) => [p.k, given[p.k]])) };
  const run = worstCycle(def, flow, params);
  return reportFrom(def, flow, params, { cmp: run.cmp, peak: run.peak }, 'worst-of-cycle');
}
