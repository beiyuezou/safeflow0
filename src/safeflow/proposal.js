/* SafeFlow 改造建议书 —— 纯函数，不依赖 Three.js 和界面。
   做法：把“最不利原状”、当前配置、每项对策单独上、以及分步叠加的几套配置
   各推演一个完整进站周期，取每项指标在周期内的最不利值，再交给检查体系评级。
   所有数字都来自模拟推演；造价量级和施工方式是暂定假设，不是报价。 */

import { CHECKLIST, assess } from './standard.js';
import { PUSH_REACH, WALK_SPEED, barrierName, reachSeconds } from './defense.js';

export const COST_LEVELS = ['低', '中', '高', '很高'];

/* 作案窗口的时间模型。动作时间没有可直接引用的实测限值，全部标为暂定假设。
   求助触达只是“被制止”的空间下限：发现、报警、站务到场与列车制动尚未建模。 */
export const WINDOW_MODEL = {
  pushAction: 0.8,       // 无阻隔时，从发力到越过边缘的最短动作时间（秒）
  bufferDepth: PUSH_REACH, // 后移线要求穿越的缓冲纵深（米）
  approachSpeed: WALK_SPEED,
};

const round1 = (v) => Math.round(v * 10) / 10;

/* 下手难度 = 最短推落动作时间；作案窗口 = 求助触达时间 − 动作时间。
   屏蔽门、绳索门不把难度写成无穷大，而是明确标记为直接推落路径被物理阻断。 */
export function crimeWindow(params, cmp) {
  const barrier = barrierName(params.screen);
  const blocked = !!barrier;
  const attack = blocked ? null : round1(WINDOW_MODEL.pushAction + (params.guide ? WINDOW_MODEL.bufferDepth / WINDOW_MODEL.approachSpeed : 0));
  const response = round1(reachSeconds(Number.isFinite(cmp.sos) ? cmp.sos : 0));
  const window = blocked ? 0 : round1(Math.max(0, response - attack));
  return { blocked, barrier, attack, response, window, blind: cmp.blind || 0, hidden: cmp.hidden || 0 };
}

/* 每个场景一份方案定义：对策 → 改哪个参数、针对哪些指标；阶段 → 叠加哪些对策 */
export const PLANS = {
  retrofit: {
    cycle: 90,            // 一个进站周期（秒）
    snapKey: 'edge',      // 平面图取这一项最不利的时刻
    measures: [
      { id: 'guide', tier: '微创', name: '候车后移线', set: { guide: true }, on: (p) => !!p.guide, keys: ['push', 'edge'],
        how: '在距边缘 1.5 m 处划线并设地面标识，把普通候车人引到推搡够不着的位置。',
        why: '增加作案难度：让人离开一推即落轨的范围', ref: 'clarke', cost: 0, works: '运营间隙划线，不停运',
        sideNote: { hidden: '人群后移后更多人落到立柱背后，应与凸面镜同步实施' } },
      { id: 'mirror', tier: '微创', name: '立柱凸面镜', set: { mirror: true }, on: (p) => !!p.mirror, keys: ['blind', 'hidden'],
        how: '在每根立柱上加装凸面镜，让两端监控和其他乘客能看到柱子背后。',
        why: '自然监视：消除可以藏身、蓄力的遮挡', ref: 'newman', cost: 0, works: '运营间隙安装，不停运' },
      { id: 'sos', tier: '轻量', name: '应急点加密到每 15 m', set: { sos: 15 }, on: (p) => p.sos === 15, keys: ['sos'],
        status: (p) => (p.sos === 15 ? '当前已采用' : p.sos > 0 ? `当前为每 ${p.sos} m` : ''),
        how: '沿后墙每 15 m 设一处求助呼叫与 AED，取代只在站台两端各一处。',
        why: '让求助和急救设备在几秒内够得着', ref: 'cohen', cost: 1, works: '夜间停运窗口布线安装' },
      { id: 'rope', tier: '阻隔', name: '轻质升降绳索门', set: { screen: 'rope' }, on: (p) => p.screen === 'rope', keys: ['push', 'edge'],
        how: '沿站台边缘每 10 m 立一根导轨立柱，中间拉五道钢索；平时落下拦住边缘，列车停稳后整体升起。本模型把落下的绳索视为与屏蔽门同样阻隔推落，绳索间隙与抗冲击强度尚未建模。',
        why: '目标加固：站台边缘荷载装不了屏蔽门时的轻量替代', ref: 'clarke', cost: 1, works: '夜间分段立柱与布索，荷载低于屏蔽门（仍需核算）' },
      { id: 'half', tier: '阻隔', name: '半高屏蔽门', set: { screen: 'half' }, on: (p) => p.screen === 'half', keys: ['push', 'edge'],
        how: '沿站台边缘加装 1.5 m 半高屏蔽门，车停稳后才开门。',
        why: '目标加固：用物理阻隔直接切断推落', ref: 'clarke', cost: 2, works: '夜间分段安装，需先核算站台边缘荷载' },
      { id: 'full', tier: '阻隔', name: '全高屏蔽门', set: { screen: 'full' }, on: (p) => p.screen === 'full', keys: ['push', 'edge'],
        how: '全高屏蔽门把站台与轨行区完全隔开。本模型里它与半高门同样阻隔推落，差别只在候车人被整体后推。',
        why: '目标加固：完整隔离', ref: 'clarke', cost: 3, works: '分段封闭施工，需核算荷载与通风排烟' },
    ],
    stages: [
      { id: 's1', name: '第一步 · 微创速赢', measures: ['guide', 'mirror'], note: '只划线、装镜，不动土建' },
      { id: 's2', name: '第二步 · 求助加密', measures: ['guide', 'mirror', 'sos'], note: '再把应急点加密到每 15 m' },
      { id: 's3', name: '第三步 · 物理阻隔', measures: ['guide', 'mirror', 'sos', 'half'], note: '加装半高屏蔽门' },
      { id: 's4', name: '第四步 · 全高封闭', measures: ['guide', 'mirror', 'sos', 'full'], note: '半高门换成全高门' },
    ],
    explain: {
      push: (v) => `没有屏蔽门，进站前最多有 ${v} 人站在距边缘 1.5 m 内，背后一推就可能落轨。`,
      edge: (v) => `最多有 ${v} 人贴在边缘 1 m 内候车，没有任何缓冲。`,
      blind: (v) => `立柱挡住了两端的监控，站台 ${v}% 的地面没有监控视线。`,
      hidden: (v) => `最多有 ${v} 人停在立柱背后的盲区里，出事时没人看得见。`,
      sos: (v) => `离应急点最远的人要走 ${v} m，约 ${Math.round(reachSeconds(v))} s 才够得着求助和 AED。`,
      stair: (v) => `端部楼梯口最多聚集 ${v} 人，是全站最挤的位置。`,
      peak: (v) => `最挤的 1 ㎡ 里站了 ${v} 人，转身和躲避都困难。`,
    },
    kpiNote: { sos: (v) => `约 ${Math.round(reachSeconds(v))} s` },
    beyond: {
      stair: '可研究增设第二处楼梯、楼梯口限流，或把人引向站台中部（尚未建模）。',
      peak: '最挤的位置在端部楼梯口，要靠分流而不是防护设施解决（尚未建模）。',
    },
    unmodeled: [
      '应急点触发后的声光报警与列车紧急停车联动（三维画面里的爆闪灯只是点位标识，不代表已建模的报警效果）',
      '客流稀少时段把候车人集中到监控与应急点最密的站台中段',
      '端部楼梯口分流：第二处楼梯、限流栏、导向标识',
    ],
  },
};

/* 改善幅度（%）：正数 = 变好。原状为 0 时没有可比的基数，返回 null */
export function improvement(base, cur, higherIsBetter = false) {
  if (!Number.isFinite(base) || !Number.isFinite(cur) || base === 0) return null;
  const pct = ((base - cur) / Math.abs(base)) * 100;
  return Math.round(higherIsBetter ? -pct : pct);
}

/* 推演一个周期，取每项指标的最不利值（越小越好的取最大，越大越好的取最小） */
export function worstCycle(def, flow, params, opts = {}) {
  const dt = opts.dt ?? 0.2;
  const seconds = opts.seconds ?? 90;
  const sim = def.build(flow, params);
  const higher = new Set((CHECKLIST[def.id] || []).filter((it) => it.d === 1).map((it) => it.k));
  const cmp = { ...sim.stats.cmp };
  let peak = Number.isFinite(sim.stats.peak) ? sim.stats.peak : undefined;
  let snap = null, snapVal = -Infinity;
  const look = () => {
    const now = sim.stats.cmp;
    for (const k of Object.keys(now)) {
      if (!Number.isFinite(now[k])) continue;
      cmp[k] = higher.has(k) ? Math.min(cmp[k], now[k]) : Math.max(cmp[k], now[k]);
    }
    if (Number.isFinite(sim.stats.peak)) peak = Math.max(peak ?? 0, sim.stats.peak);
    const key = opts.snapKey;
    if (key && sim.agents && sim.defense && now[key] > snapVal) {
      snapVal = now[key];
      snap = sim.agents.map((a) => {
        const q = sim.defense.at(a.x, a.z);
        return { x: a.x, z: a.z, exposed: q.exposed, blind: q.blind };
      });
    }
  };
  look();
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) { sim.step(dt); look(); }
  const layout = sim.grid && sim.defense ? {
    x0: sim.grid.ox, x1: sim.grid.ox + sim.grid.nx, z0: sim.grid.oz, z1: sim.grid.oz + sim.grid.nz,
    doors: sim.doors || [], sos: sim.defense.sos, cams: sim.defense.cams, cols: sim.defense.cols,
    blindCells: sim.defense.blindCells, mirror: sim.defense.mirror, screen: params.screen, guide: !!params.guide,
  } : null;
  return { cmp, peak, snap, layout };
}

const same = (a, b, keys) => keys.every((k) => a[k] === b[k]);

/* 生成整份建议书的数据 */
export function buildProposal(def, flow, params) {
  const plan = PLANS[def.id];
  if (!plan) return null;
  const keys = def.params.map((p) => p.k);
  const list = CHECKLIST[def.id] || [];
  const itemOf = (k) => list.find((it) => it.k === k);
  const cache = new Map();
  const run = (p) => {
    const id = JSON.stringify(keys.map((k) => p[k]));
    if (!cache.has(id)) {
      const r = worstCycle(def, flow, p, { seconds: plan.cycle, snapKey: plan.snapKey });
      cache.set(id, { ...r, params: p, window: crimeWindow(p, r.cmp), audit: assess(def.id, { cmp: r.cmp, peak: r.peak }) });
    }
    return cache.get(id);
  };
  const worst = { ...params, ...def.worst };
  const base = run(worst);
  const now = run(params);
  const valueIn = (r, k) => (Number.isFinite(r.cmp[k]) ? r.cmp[k] : k === 'peak' ? r.peak : undefined);

  const kpis = def.cmp.map((c) => {
    const b = base.cmp[c.k], v = now.cmp[c.k];
    const note = plan.kpiNote && plan.kpiNote[c.k];
    return { k: c.k, label: c.label, unit: c.unit, base: b, cur: v, pct: improvement(b, v, c.d === 1),
      baseNote: note ? note(b) : '', curNote: note ? note(v) : '' };
  });

  const weak = (r) => r.audit.items.filter((it) => it.level <= 1).sort((a, b) => (b.critical ? 1 : 0) - (a.critical ? 1 : 0) || a.level - b.level);
  const diagnosis = weak(base).map((it) => ({
    k: it.k, label: it.label, grade: it.grade, value: it.value, unit: it.unit, critical: !!it.critical,
    text: plan.explain[it.k] ? plan.explain[it.k](it.value) : '',
  }));

  const measures = plan.measures.map((m) => {
    const alone = run({ ...worst, ...m.set });
    const effects = m.keys.map((k) => {
      const it = itemOf(k);
      const b = valueIn(base, k), v = valueIn(alone, k);
      return { k, label: it ? it.label : k, unit: it ? it.unit : '', base: b, cur: v, pct: improvement(b, v, it && it.d === 1) };
    });
    /* 副作用：不是这项对策针对的指标，却明显变差（≥3 且 ≥10%） */
    const side = list.filter((it) => !m.keys.includes(it.k)).map((it) => {
      const b = valueIn(base, it.k), v = valueIn(alone, it.k);
      const worse = it.d === 1 ? b - v : v - b;
      return { k: it.k, label: it.label, unit: it.unit, base: b, cur: v, worse, note: (m.sideNote && m.sideNote[it.k]) || '' };
    }).filter((s) => s.worse >= 3 && s.worse >= Math.abs(s.base) * 0.1);
    const adopted = m.on(params);
    return { ...m, adopted, status: m.status ? m.status(params) : adopted ? '当前已采用' : '', effects, side, scoreAlone: alone.audit.score };
  });

  let prev = base.audit.score;
  const stages = plan.stages.map((s) => {
    const sp = { ...worst };
    for (const id of s.measures) Object.assign(sp, plan.measures.find((m) => m.id === id).set);
    const r = run(sp);
    const step = r.audit.score - prev;
    prev = r.audit.score;
    return { id: s.id, name: s.name, note: s.note, params: sp, audit: r.audit, cmp: r.cmp, window: r.window, step,
      gain: r.audit.score - base.audit.score, cost: Math.max(...s.measures.map((id) => plan.measures.find((m) => m.id === id).cost)),
      current: same(sp, params, keys) };
  });
  const firstSafe = stages.find((s) => s.audit.veto.length === 0);
  const recommended = (firstSafe || stages[stages.length - 1]).id;

  const targeted = new Set(plan.measures.flatMap((m) => m.keys));
  const residual = weak(now).map((it) => ({
    k: it.k, label: it.label, grade: it.grade, value: it.value, unit: it.unit, critical: !!it.critical,
    covered: targeted.has(it.k), text: (plan.beyond && plan.beyond[it.k]) || '',
  }));

  const windowRows = [
    { id: 'base', name: '原状', note: '无屏蔽门 · 无后移线 · 应急点仅两端', current: same(worst, params, keys), ...base.window },
    ...stages.map((s) => ({ id: s.id, name: s.name, note: s.note, current: s.current, ...s.window })),
  ];
  if (!windowRows.some((r) => r.current)) {
    windowRows.splice(1, 0, { id: 'now', name: '当前配置', note: '自定义对策组合', current: true, ...now.window });
  }

  return {
    flow, base, now, kpis, diagnosis, measures, stages, recommended, residual, unmodeled: plan.unmodeled,
    windowModel: WINDOW_MODEL, windowRows,
    gain: now.audit.score - base.audit.score,
    vetoBase: base.audit.veto.length > 0, vetoNow: now.audit.veto.length > 0,
    unchanged: same(worst, params, keys), cycle: plan.cycle, runs: cache.size,
  };
}
