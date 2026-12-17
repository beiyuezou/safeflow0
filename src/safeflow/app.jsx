import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { GroundView, CAMCFG } from './views/index.jsx';
import { SCENES } from './scenes/index.js';
import { riskScore } from './engine.js';
import { assess } from './standard.js';
import { Checklist, GRADE_COLOR } from './Checklist.jsx';
import { Proposal } from './ProposalPanel.jsx';
import { PLANS } from './proposal.js';
import { LANGS, TITLES, setLang, t, tc, useLang } from './i18n.js';
import { defaultParams as defaultsOf, liveReport } from './report.js';

const GROUPS = [
  { g: '站台', ids: ['wait', 'board', 'island', 'retrofit'] },
  { g: '通道', ids: ['entrance', 'vertical', 'gates', 'corridor', 'tunnel'] },
  { g: '车厢', ids: ['carinside'] },
];

const ICON = {
  wait: '站台', board: '上下', island: '岛式', retrofit: '改造', entrance: '出入', vertical: '垂直',
  gates: '闸机', corridor: '换乘', tunnel: '隧道', carinside: '车厢',
};

/* 等距小缩略图：每个场景一个形体示意 */
const THUMB = {
  wait: <><path d="M5 21 22 12 39 21 22 30Z" /><path d="M10 18.5 22 12.5 34 18.5" /><path d="M12 24v3M17 21.5v3M22 19v3M27 21.5v3M32 24v3" /></>,
  board: <><path d="M3 23 21 14 39 23 21 32Z" /><path d="M9 15.5 21 10l12 5.5-12 5.5Z" /><path d="M14 15.5v5M21 12.5v5M28 15.5v5" /></>,
  island: <><path d="M4 22 22 13 40 22 22 31Z" /><path d="M8 24.5 22 17.5l14 7" /><path d="M4 18.5 22 27l18-8.5" /></>,
  retrofit: <><path d="M4 24 22 15 40 24 22 33Z" /><path d="M10 20v8M18 16v8M28 16v8M36 20v8" /><path d="M7 16 22 9l15 7" /></>,
  entrance: <><path d="M4 12 18 5l8 4-14 7Z" /><path d="M12 16.5 26 9.5l8 4-14 7Z" /><path d="M20 21 34 14l8 4-14 7Z" /></>,
  vertical: <><path d="M4 24 20 16l6 3-16 8Z" /><path d="M18 24 34 16l6 3-16 8Z" /><path d="M8 22l4 2M22 22l4 2" /></>,
  gates: <><path d="M3 26 22 17 41 26 22 35Z" /><path d="M10 24v-6M16 21v-6M22 19.5v-6M28 21v-6M34 24v-6" /></>,
  corridor: <><path d="M6 26v-9l12-6 3 1.5-10 5v9" /><path d="M18 26 38 16" /><path d="M6 17l12 9M24 12l14 7" /></>,
  tunnel: <><path d="M8 26a14 8 0 0 1 28 0" /><path d="M8 26h28" /><path d="M14 26v-4M22 26v-6M30 26v-4" /></>,
  carinside: <><rect x="8" y="12" width="28" height="12" rx="4" /><path d="M12 12v-3M20 12v-3M28 12v-3M36 12v-3" /><path d="M12 24v3M20 24v3M28 24v3M36 24v3" /></>,
};

const MODES = [['orbit', '环绕'], ['top', '俯视'], ['close', '特写'], ['first', '第一人称']];

const isScene = (id) => SCENES.some((s) => s.id === id);
const FLOWS = ['off', 'peak'];

/* 宿主传入的参数只取该场景认识的键，其余忽略 */
const known = (def, over) => (over ? Object.fromEntries(def.params.filter((p) => p.k in over).map((p) => [p.k, over[p.k]])) : {});

function readHash() {
  const h = (location.hash || '').replace('#', '');
  return SCENES.some((s) => s.id === h) ? h : 'wait';
}

/* 数字缓动：改参数后 0.15 s 滚到位，系统看起来在“想” */
function useEased(v, ms = 150) {
  const [out, setOut] = useState(v);
  const to = useRef(v);
  useEffect(() => {
    const from = to.current;
    to.current = v;
    if (from === v) { setOut(v); return; }
    const t0 = performance.now();
    let raf;
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      setOut(from + (v - from) * e);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [v, ms]);
  return out;
}

const TBLEN = 120;
const TRAIN = { wait: 1, board: 1, island: 1, retrofit: 1 };

/* 整页显示时不传任何属性；嵌入其他应用时由 SafeFlowTwin 传入 embedded 与下列属性：
   scene / flow / params / lang / view 由宿主指定（之后用户仍可在界面里改），
   onReport 在评估结果变化时回传，onSceneChange 在场景切换时回传。
   embedded 时不读写地址栏 #、不改页面标题与语言标记。 */
export default function App({
  embedded = false, scene, flow: flowProp, params: paramsProp, lang: langProp, view,
  showBrand = !embedded, showScenes = true, onReport, onSceneChange, onSpacePick, riskPins = [], className, style,
} = {}) {
  const [sceneId, setSceneId] = useState(() => (isScene(scene) ? scene : embedded ? 'wait' : readHash()));
  const [flow, setFlow] = useState(FLOWS.includes(flowProp) ? flowProp : 'peak');
  const [stored, setStored] = useState(() => { const d = SCENES.find((s) => s.id === sceneId); return { id: sceneId, p: { ...defaultsOf(d), ...known(d, paramsProp) } }; });
  const [mode, setMode] = useState(MODES.some((m) => m[0] === view) ? view : 'orbit');
  const over = useRef(paramsProp); over.current = paramsProp;
  const cb = useRef({}); cb.current = { onReport, onSceneChange, onSpacePick };
  const sent = useRef('');
  const [ver, setVer] = useState(0);
  const [drawer, setDrawer] = useState(false);
  const [dock, setDock] = useState(true);
  const [cmp, setCmp] = useState(false);
  const [pick, setPick] = useState(null);
  const [flash, setFlash] = useState(0);
  const [curve, setCurve] = useState([]);
  const [scrub, setScrub] = useState(null);
  const [paused, setPaused] = useState(false);
  const [check, setCheck] = useState(false);
  const [proposal, setProposal] = useState(false);
  const lang = useLang();
  const simRef = useRef(null);
  const baseRef = useRef(null);
  const pausedRef = useRef(false);
  const camRef = useRef({ theta: 0.4, phi: 0.72, r: 40 });
  const svgRef = useRef(null);
  const dotRef = useRef(null);
  const anchorRef = useRef(null);
  const refs = useMemo(() => ({ svg: svgRef, dot: dotRef, anchor: anchorRef }), []);
  const def = SCENES.find((s) => s.id === sceneId);

  /* 参数总是和场景配套：刚切到新场景的那一帧直接用新场景的默认值，
     不会把上一个场景的参数交给新场景的画面（否则会出现缺参数的无效几何体） */
  const fresh = useMemo(() => ({ ...defaultsOf(def), ...known(def, over.current) }), [sceneId]);
  const params = stored.id === sceneId ? stored.p : fresh;
  const setParams = useCallback((next) => setStored((s) => {
    const cur = s.id === sceneId ? s.p : fresh;
    const p = typeof next === 'function' ? next(cur) : next;
    return p === cur && s.id === sceneId ? s : { id: sceneId, p };
  }), [sceneId, fresh]);
  const simFor = useRef(null);

  const build = useCallback((id, fl, p, isBase) => {
    const d = SCENES.find((s) => s.id === id);
    const pp = isBase ? { ...defaultsOf(d), ...d.worst } : p;
    return d.build(fl, pp);
  }, []);

  // 同理，沙盘也在切换场景的当帧就换成新场景的，画面不会读到上一个场景的沙盘
  if (simFor.current !== sceneId) {
    simFor.current = sceneId;
    simRef.current = build(sceneId, flow, fresh, false);
    baseRef.current = build(sceneId, flow, fresh, true);
  }

  useEffect(() => {
    setParams(fresh);
    if (!embedded) location.hash = sceneId;
    if (cb.current.onSceneChange) cb.current.onSceneChange(sceneId);
    setDrawer(false);
    setPick(null);
    setProposal(false);
    setVer((v) => v + 1);
  }, [sceneId]);

  // 基线（最不利配置）只在场景或客流变化时重建，右侧调参时它保持不动
  useEffect(() => {
    baseRef.current = build(sceneId, flow, params, true);
    setVer((v) => v + 1);
  }, [sceneId, flow]);

  // 机位：场景/分屏切换时回到该场景的默认角度，两块画布共用同一个 cam 对象
  useEffect(() => {
    const c = CAMCFG[sceneId] || CAMCFG.wait;
    camRef.current = { theta: c.theta ?? 0.4, phi: cmp ? Math.max(0.3, (c.phi ?? 0.72) * 0.92) : (c.phi ?? 0.72), r: (c.r ?? 40) * (cmp ? (c.cr ?? 0.82) : 1) };
  }, [sceneId, cmp]);

  // 宿主改属性 → 跟着切换；用户之后在界面里的操作不受限制
  useEffect(() => { if (isScene(scene)) setSceneId(scene); }, [scene]);
  useEffect(() => { if (FLOWS.includes(flowProp)) setFlow(flowProp); }, [flowProp]);
  useEffect(() => { if (MODES.some((m) => m[0] === view)) setMode(view); }, [view]);
  useEffect(() => { if (langProp) setLang(langProp); }, [langProp]);
  const overKey = paramsProp ? JSON.stringify(paramsProp) : '';
  useEffect(() => {
    if (!overKey) return;
    setParams((p) => { const add = known(SCENES.find((s) => s.id === sceneId), over.current); return Object.keys(add).some((k) => p[k] !== add[k]) ? { ...p, ...add } : p; });
  }, [overKey]);

  useEffect(() => {
    if (embedded) return undefined;
    const on = () => { const h = readHash(); if (h !== sceneId) setSceneId(h); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, [sceneId, embedded]);

  useEffect(() => {
    if (!simRef.current) return;
    simRef.current = build(sceneId, flow, params, false);
    setPaused(false);
    setScrub(null);
    setVer((v) => v + 1);
  }, [params, flow]);

  // 参数一变：格子闪一下 + 清掉旧选格
  useEffect(() => {
    setFlash(Date.now());
    setPick(null);
  }, [params, flow, sceneId]);

  useEffect(() => { pausedRef.current = paused; }, [paused]);

  // 语言切换后同步页面语言标记与标签页标题
  useEffect(() => {
    if (embedded) return;
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = TITLES[lang];
  }, [lang, embedded]);

  useEffect(() => {
    let raf, last = performance.now(), ui = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!pausedRef.current) {
        if (simRef.current) simRef.current.step(dt);
        if (baseRef.current) baseRef.current.step(dt);
      }
      ui += dt;
      if (ui > 0.28) { ui = 0; setVer((v) => v + 1); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') { setCheck(false); setProposal(false); setCmp(false); setDrawer(false); setPick(null); } };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);

  /* 120 s 风险曲线：另起一个沙盘逐帧推进，边算边画 */
  useEffect(() => {
    let dead = false, raf, t = 0;
    const d = SCENES.find((s) => s.id === sceneId);
    let s = null;
    try { s = d.build(flow, params); } catch (e) { s = null; }
    if (!s) return;
    const pts = [];
    setCurve([]);
    const tick = () => {
      if (dead) return;
      for (let k = 0; k < 60; k++) { s.step(0.1); t += 0.1; }
      while (pts.length < Math.min(120, Math.floor(t / 2) + 1)) pts.push(Math.round(s.stats.top.risk || 0));
      const snap = pts.slice();
      setCurve(snap);
      if (t < TBLEN) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { dead = true; cancelAnimationFrame(raf); };
  }, [sceneId, flow, params]);

  const sim = simRef.current;
  const base = baseRef.current;
  const stats = sim && sim.stats;
  const baseStats = base && base.stats;
  const onAction = (k) => {
    const s = simRef.current;
    if (!s) return;
    if (k === 'stop' && s.stopped !== undefined) s.stopped = !s.stopped;
    if (k === 'brake' && s.trigger) s.trigger();
  };

  const onPick = useCallback((x, z) => {
    const s = simRef.current;
    if (!s || !s.grid) return;
    const g = s.grid;
    if (x < g.ox || x > g.ox + g.nx || z < g.oz || z > g.oz + g.nz) return;
    if (cb.current.onSpacePick) { cb.current.onSpacePick({ scene: simFor.current, x, z }); return; }
    setPick({ x, z });
  }, []);

  const cmpRows = useMemo(() => {
    if (!stats || !baseStats) return [];
    return def.cmp.map((c) => {
      const cur = stats.cmp[c.k], bs = baseStats.cmp[c.k];
      const diff = !Number.isFinite(cur) || !Number.isFinite(bs) ? 0 : bs === 0 ? (cur === 0 ? 0 : 100) : ((cur - bs) / Math.abs(bs)) * 100;
      const better = c.d === 1 ? cur >= bs : cur <= bs;
      return { ...c, cur, base: bs, diff, better };
    });
  }, [stats, baseStats, ver, sceneId]);

  const audit = useMemo(() => assess(sceneId, stats), [stats, ver, sceneId]);
  const baseAudit = useMemo(() => (baseStats ? assess(sceneId, baseStats) : null), [baseStats, ver, sceneId]);

  // 评估结果有变化时回传给宿主（界面约每 0.3 秒刷新一次，所以回传不会更密）
  useEffect(() => {
    if (!cb.current.onReport || !stats) return;
    const rep = liveReport(def, flow, params, stats);
    const key = JSON.stringify(rep);
    if (key === sent.current) return;
    sent.current = key;
    cb.current.onReport(rep);
  }, [ver]);

  const risk = stats ? stats.top : { x: 0, z: 0, count: 0, risk: 0 };
  const lvlOf = (v) => (v > 55 ? ['关注', '#ef4444'] : v > 30 ? ['较高', '#f59e0b'] : ['低', '#22c55e']);
  const lvl = lvlOf(risk.risk);
  const bRisk = baseStats ? baseStats.top.risk : 0;
  const cmpR = (CAMCFG[sceneId] || {}).cr ?? 0.82;

  const shownRisk = useEased(risk.risk);
  const shownCount = useEased(risk.count);
  const shownBase = useEased(bRisk);

  /* 选格成因 */
  const pickInfo = useMemo(() => {
    if (!pick || !sim) return null;
    const g = sim.grid;
    let c = g.cell(pick.x, pick.z);
    if (!g.f[c.k]) {
      // 点空格时吸附到 3 m 内最近有人格，避免“0 人”卡片
      let best = null, bd = 9;
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
        const ix = c.ix + dx, iz = c.iz + dz;
        if (ix < 0 || iz < 0 || ix >= g.nx || iz >= g.nz) continue;
        const k = ix * g.nz + iz;
        if (!g.f[k]) continue;
        const dd = dx * dx + dz * dz;
        if (dd < bd) { bd = dd; best = { ix, iz, k, cx: g.ox + ix + 0.5, cz: g.oz + iz + 0.5 }; }
      }
      if (best) c = best;
    }
    const cnt = g.f[c.k] || 0;
    if (!cnt) return null;      // 空格不弹卡
    const causes = sim.info ? sim.info(c.cx, c.cz) : [];
    return { x: c.cx, z: c.cz, cnt, risk: riskScore(cnt), causes };
  }, [pick, ver, sceneId, flow]);

  /* 时间轴 */
  const liveT = paused ? (scrub ?? 0) : (((sim && sim.t) || 0) % TBLEN);
  const headT = scrub ?? liveT;
  const headVal = curve.length ? curve[Math.min(curve.length - 1, Math.round(headT / 2))] : 0;
  const curveMax = Math.max(10, ...curve);
  const amp = curve.length ? Math.max(...curve) - Math.min(...curve) : 0;
  const peaks = useMemo(() => {
    if (amp < 4) return [];
    const out = [];
    for (let i = 1; i < curve.length - 1; i++) if (curve[i] > curve[i - 1] && curve[i] >= curve[i + 1]) out.push(i);
    return out.sort((a, b) => curve[b] - curve[a]).slice(0, 3).sort((a, b) => a - b);
  }, [curve, amp]);

  const PATHW = 520, PATHH = 30;
  const pathD = useMemo(() => {
    if (curve.length < 2) return '';
    return curve.map((v, i) => `${i ? 'L' : 'M'}${(i / (TBLEN / 2)) * PATHW} ${PATHH - (v / curveMax) * (PATHH - 4) - 1}`).join(' ');
  }, [curve, curveMax]);

  const jumpTo = (t) => {
    const d = SCENES.find((s) => s.id === sceneId);
    const s = d.build(flow, params);
    const n = Math.round(t / 0.1);
    for (let k = 0; k < n; k++) s.step(0.1);
    simRef.current = s;
    setPaused(true);
    setScrub(t);
    setVer((v) => v + 1);
  };

  const resume = () => {
    setPaused(false);
    setScrub(null);
    simRef.current = build(sceneId, flow, params, false);
    setVer((v) => v + 1);
  };

  const dragTB = (e) => {
    const el = e.currentTarget.querySelector('.tbHit');
    if (!el) return TBLEN;
    const r = el.getBoundingClientRect();
    const t = Math.max(0, Math.min(TBLEN, ((e.clientX - r.left) / r.width) * TBLEN));
    setScrub(t);
    return t;
  };

  return (
    <div className={'safeflow' + (embedded ? ' embedded' : '') + (showBrand ? '' : ' noBrand') + (className ? ' ' + className : '')} style={style} lang={lang === 'zh' ? 'zh-CN' : 'en'}>
      <div className={'stage' + (cmp ? ' split' : '')}>
        {cmp ? (
          <>
            <div className="pane">
              <Canvas camera={{ position: [30, 20, 34], fov: 46, near: 0.1, far: 4000 }} dpr={[1, 1.6]}>
                <color attach="background" args={['#080c12']} />
                <fog attach="fog" args={['#080c12', 300, 1000]} />
                <GroundView id={sceneId} simRef={baseRef} ui={{ ...defaultsOf(def), ...def.worst, mode, rMul: cmpR, phase: Math.PI, flash }} cam={camRef.current} />
              </Canvas>
            </div>
            <div className="pane">
              <Canvas camera={{ position: [30, 20, 34], fov: 46, near: 0.1, far: 4000 }} dpr={[1, 1.6]}>
                <color attach="background" args={['#080c12']} />
                <fog attach="fog" args={['#080c12', 300, 1000]} />
                <GroundView id={sceneId} simRef={simRef} ui={{ ...params, mode, rMul: cmpR, phase: 0, flash }} cam={camRef.current} />
              </Canvas>
            </div>
          </>
        ) : (
          <Canvas camera={{ position: [30, 20, 34], fov: 46, near: 0.1, far: 4000 }} dpr={[1, 2]}>
            <color attach="background" args={['#080c12']} />
            <fog attach="fog" args={['#080c12', 260, 900]} />
            <GroundView id={sceneId} simRef={simRef} ui={{ ...params, mode, flash }} cam={camRef.current} onPick={onPick} pick={pickInfo} refs={refs} riskPins={riskPins} />
          </Canvas>
        )}
      </div>

      {/* 左上品牌（分屏时收起，让两屏对齐） */}
      {!cmp && showBrand && <div className="brand">
        <div className="dot" />
        <div>
          <div className="t1"><b>SafeFlow</b><span>{t('地铁站 · 3D 空间风险模拟器')}</span></div>
          <div className="t2">{t('全部为模拟人群 · 不含任何真实个人信息')}</div>
        </div>
      </div>}

      {/* 顶部视角切换 */}
      <div className={'modes' + (cmp ? ' inCmp' : '')}>
        {MODES.map(([k, n]) => (
          <button key={k} className={mode === k ? 'on' : ''} onClick={() => setMode(k)}>{t(n)}</button>
        ))}
        <button className={cmp ? 'on' : ''} onClick={() => setCmp((v) => !v)}>{t('分屏对比')}</button>
        <span className="hint">{t('拖拽旋转 · 滚轮缩放')}{mode === 'first' ? t(' · WASD 走动') : ''}</span>
        <div className="lang" role="group" aria-label="切换语言 / Switch language">
          {LANGS.map(([k, n, full]) => (
            <button key={k} className={lang === k ? 'on' : ''} aria-pressed={lang === k} title={full} lang={k === 'zh' ? 'zh-CN' : 'en'} onClick={() => setLang(k)}>{n}</button>
          ))}
        </div>
      </div>

      {/* 左侧图标条 */}
      {showScenes && <div className="rail">
        <button className={'railBtn sceneBtn' + (drawer ? ' on' : '')} onClick={() => setDrawer((v) => !v)} title={t('全部场景')}>
          <i className="ic" />{t('场景')}
        </button>
        <div className="railSep" />
        {SCENES.map((s) => (
          <button
            key={s.id}
            className={'railBtn' + (sceneId === s.id ? ' on' : '')}
            onClick={() => setSceneId(s.id)}
            title={t(s.name)}
          >
            <i className="ic" />{tc('rail', ICON[s.id])}
          </button>
        ))}
      </div>}

      {/* 场景抽屉 */}
      {showScenes && <div className={'drawer' + (drawer ? ' open' : '')}>
        <div className="dHead">
          <span>{t('场景')}</span>
          <em>{t('{n} 个', { n: SCENES.length })}</em>
        </div>
        {GROUPS.map((grp) => (
          <div key={grp.g} className="dGroup">
            <div className="dLabel">{tc('group', grp.g)}</div>
            <div className="dGrid">
              {grp.ids.map((id) => {
                const s = SCENES.find((q) => q.id === id);
                return (
                  <button key={id} title={t(s.sub)} className={'dRow' + (sceneId === id ? ' on' : '')} onClick={() => setSceneId(id)}>
                    <svg className="thumb" viewBox="0 0 44 34" aria-hidden="true">{THUMB[id]}</svg>
                    <b>{t(s.name)}</b>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <div className="dNote">{t('{n} 个场景 · 全部为模拟数据', { n: SCENES.length })}</div>
      </div>}

      {/* 右上风险卡 */}
      {!cmp && <div className="hud">
        <div className="hHead">
          <span className="hTitle">{t('最高风险格')}</span>
          <em style={{ color: lvl[1], background: lvl[1] + '22' }}>{t(lvl[0])}</em>
        </div>
        <div className="hScore">
          <b style={{ color: lvl[1] }}>{Math.round(shownRisk)}</b><small>/ 100</small>
          <span className="hBar"><i style={{ width: Math.min(100, shownRisk) + '%', background: lvl[1] }} /></span>
        </div>
        <div className="hWhere"><span className="hDot" />{t(def.name)} <b>x {risk.x.toFixed(1)} · z {risk.z.toFixed(1)}</b></div>
        <div className="hKpi">
          <div><b>{Math.round(shownCount)}</b><span>{t('该格人数')}</span></div>
          <div><b>{Number.isFinite(stats && stats.peak) ? stats.peak.toFixed(1) : '—'}</b><span>{t('全站峰值 人/㎡')}</span></div>
        </div>
        <div className="hChips">
          {(stats ? stats.nums : []).slice(1, 5).map((n, i) => (
            <span key={i} className={'kchip' + (n.warn ? ' warn' : '')}>{t(n.label)} {t(n.value)}{t(n.unit || '')}</span>
          ))}
        </div>
        <button className="hBtn" onClick={() => setCmp(true)}>
          <span>{t('左右分屏对比')}</span>
          <em>{t('{a}/{b} 项改善', { a: cmpRows.filter((r) => r.better).length, b: cmpRows.length })}</em>
        </button>
        <button className="hCheck" onClick={() => setCheck(true)}>
          <b style={{ background: GRADE_COLOR[audit.grade] }}>{audit.grade}</b>
          <span>{t('空间安全检查表 · {n} 分', { n: audit.score })}</span>
          <em>{t('{n} 项', { n: audit.items.length })}</em>
        </button>
        {PLANS[sceneId] && <button className="hPlan" onClick={() => setProposal(true)}>
          <span>{t('生成智能改造建议书')}</span>
          <em>{t('诊断 · 对策 · 提升幅度')}</em>
        </button>}
        <div className="hPick">{t('点有人的格子，看它为什么危险')}</div>
        {sim && sim.defense && <div className="hLegend">
          <span><i style={{ background: '#8b5cf6' }} />{tc('legend', '监控盲区')}</span>
          <span><i style={{ background: '#e11d48' }} />{tc('legend', '应急点 · 爆闪灯')}</span>
          <span><i style={{ background: '#22d3ee' }} />{tc('legend', '监控点')}</span>
        </div>}
      </div>}

      {/* 选格成因卡 + 引线 */}
      {!cmp && (
        <>
          <svg className="leader" ref={svgRef}><line /><circle r="3.4" /></svg>
          <span className="cdot" ref={dotRef} />
          {pickInfo && (
            <div className="cause">
              <div className="cHead" ref={anchorRef}>
                <span className="cDot" />
                <b>{t('风险成因')}</b>
                <em>x {pickInfo.x.toFixed(1)} · z {pickInfo.z.toFixed(1)}</em>
                <button onClick={() => setPick(null)}>×</button>
              </div>
              <div className="cBig">
                <b>{pickInfo.cnt}</b><span>{t('人/㎡')}</span>
                <i style={{ color: lvlOf(riskScore(pickInfo.cnt))[1] }}>{pickInfo.risk}<small>{t('分')}</small></i>
              </div>
              <ul className="cList">
                {pickInfo.causes.map((c, i) => (
                  <li key={i}><span>{t(c.label)}</span><b>{t(c.value)}{t(c.unit || '')}</b></li>
                ))}
              </ul>
              <div className="cFoot">{t('1 m × 1 m 网格 · 模拟值')}</div>
            </div>
          )}
        </>
      )}

      {/* 分屏：两屏标签 + 指标增量 */}
      {cmp && (
        <>
          <div className="paneTag atL">
            <span className="ptK">{t('最不利配置 · 基线')}</span>
            <b style={{ color: lvlOf(bRisk)[1] }}>{Math.round(shownBase)}<small>/100</small></b>
            {baseAudit && <em className="ptG">{t('检查评级')}<i style={{ color: GRADE_COLOR[baseAudit.grade] }}>{baseAudit.grade}</i></em>}
          </div>
          <div className="paneTag atR">
            <span className="ptK">{t('当前配置')}</span>
            <b style={{ color: lvl[1] }}>{Math.round(shownRisk)}<small>/100</small></b>
            <em className="ptG">{t('检查评级')}<i style={{ color: GRADE_COLOR[audit.grade] }}>{audit.grade}</i></em>
          </div>
          <div className="cmpWrap">
            <div className="cmpBar">
              {cmpRows.map((r) => (
                <span key={r.k} className={'cbChip' + (r.diff === 0 ? '' : r.better ? ' good' : ' bad')}>
                  {t(r.label)} <em>{fmt(r.base)}→{fmt(r.cur)}</em>
                  <b>{r.diff === 0 ? t('持平') : t(r.better ? '改善{v}' : '变差{v}', { v: (r.diff > 0 ? '+' : '') + r.diff.toFixed(0) + '%' })}</b>
                </span>
              ))}
            </div>
            <button className="cbX" onClick={() => setCmp(false)}>{t('退出 · Esc')}</button>
          </div>
        </>
      )}

      {/* 底部参数 HUD */}
      <div className={'dock' + (dock ? ' open' : '')}>
        {/* 时间轴 */}
        <div className="timebar">
          <div className="tbL">
            <b>{t('时间轴')}</b>
            <em>{fmtT(headT)} / 2:00</em>
          </div>
          <div
            className="tbBody"
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); dragTB(e); }}
            onPointerMove={(e) => { if (e.buttons === 1) dragTB(e); }}
            onPointerUp={(e) => {
              const hit = e.currentTarget.querySelector('.tbHit');
              if (!hit) return;
              const r = hit.getBoundingClientRect();
              const t = Math.max(0, Math.min(TBLEN, ((e.clientX - r.left) / r.width) * TBLEN));
              setScrub(null);
              if (Math.abs(t - liveT) > 2.5) jumpTo(t); else setPaused(false);
            }}
          >
            <svg className="tbSvg" viewBox={`0 0 ${PATHW} ${PATHH}`} preserveAspectRatio="none">
              <path d={pathD} className="tbLine" />
              {peaks.map((i) => (
                <circle key={i} cx={(i / (TBLEN / 2)) * PATHW} cy={PATHH - (curve[i] / curveMax) * (PATHH - 4) - 1} r="2.6" className="tbPeak" />
              ))}
            </svg>
            <div className="tbHit" />
            <div className="tbHead" style={{ left: (headT / TBLEN) * 100 + '%' }}>
              <span>{headVal}</span>
            </div>
            {paused && <button className="tbResume" onClick={(e) => { e.stopPropagation(); resume(); }}>{t('回到实时')}</button>}
          </div>
          <div className="tbR">{t(!curve.length ? '采样中…' : peaks.length ? (TRAIN[sceneId] ? '峰值在列车进站前后' : '峰值即最拥挤时段') : '风险平稳')}</div>
        </div>

        <button className="dockHandle" onClick={() => setDock((v) => !v)}>
          <span>{t('参数 · {name}', { name: def.name })}</span>
          <em>{t(flow === 'peak' ? '高峰' : '平峰')}</em>
          <i className={dock ? 'up' : 'down'} />
        </button>
        <div className="dockBody">
          <div className="dk">
            <div className="dkLabel">{t('人流量')}</div>
            <div className="seg">
              {[['off', '平峰'], ['peak', '高峰']].map(([k, n]) => (
                <button key={k} className={flow === k ? 'on' : ''} onClick={() => setFlow(k)}>{t(n)}</button>
              ))}
            </div>
          </div>
          {def.params.map((p) => {
            if (p.t === 'seg') {
              return (
                <div className="dk" key={p.k}>
                  <div className="dkLabel">{t(p.label)}</div>
                  <div className="seg">
                    {p.opts.map(([v, n]) => (
                      <button key={v} className={params[p.k] === v ? 'on' : ''} onClick={() => setParams({ ...params, [p.k]: v })}>{t(n)}</button>
                    ))}
                  </div>
                </div>
              );
            }
            if (p.t === 'toggle') {
              const on = !!params[p.k];
              return (
                <div className="dk" key={p.k}>
                  <div className="dkLabel">{t(p.label)}</div>
                  <button className={'pill' + (on ? ' on' : '')} onClick={() => setParams({ ...params, [p.k]: !on })}>
                    {t(on ? '开' : '关')}
                  </button>
                </div>
              );
            }
            const active = (p.k === 'stop' && sim && sim.stopped) || (p.k === 'brake' && sim && sim.brakeAt >= 0);
            return (
              <div className="dk" key={p.k}>
                <div className="dkLabel">{t('事件')}</div>
                <button className={'act' + (active ? ' on' : '')} onClick={() => onAction(p.k)}>
                  {t(p.k === 'stop' ? (active ? '已急停 · 复位' : '紧急停梯') : active ? '已急刹 · 再来' : '急刹')}
                </button>
              </div>
            );
          })}
          <div className="dk end">
            <button className="ghost" onClick={() => setParams(defaultsOf(def))}>{t('恢复默认')}</button>
          </div>
        </div>
      </div>

      {check && <Checklist scene={def} now={audit} base={baseAudit} onClose={() => setCheck(false)} />}
      {proposal && PLANS[sceneId] && <Proposal scene={def} flow={flow} params={params} onApply={(p) => setParams({ ...params, ...p })} onClose={() => setProposal(false)} />}
    </div>
  );
}

const fmt = (v) => (typeof v === 'number' ? (Math.abs(v) < 10 && !Number.isInteger(v) ? v.toFixed(2) : Math.round(v)) : v);
const fmtT = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
