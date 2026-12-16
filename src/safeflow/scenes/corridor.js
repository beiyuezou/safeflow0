/* 场景 7 · 换乘通道
   150 m 长通道，中段 90° 转弯；参数：宽度 3|5|8 m、双向混行/中间隔栏单向、加开第二条通道。
   风险：双向对冲、转弯收窄、末端排队溢出。
   单位：米 / 秒 / 人 · 网格见 engine.js 的 Grid */

import { Grid, clamp, mulberry32, topCell, separate } from '../engine.js';
/* ------------------------------------------------------------ */

/* ================= 7. 换乘通道 ================= */
class CorridorSim {
  constructor(flow, p) {
    this.flow = flow; this.p = p;
    this.rnd = mulberry32(707);
    this.W = p.width; this.L = 150; this.TURN = 110;
    this.corr = p.second ? 2 : 1;
    this.grid = new Grid(-20, 120, -20, 46);
    this.agents = []; this.t = 0; this.acc = 0; this.tok = 0;
    this.rate = flow === 'peak' ? 3.6 : 1.35;
    for (let i = 0; i < 1000; i++) this.step(1 / 30);
    this.measure();
  }
  off(c) { const k = this.W + 4; return c ? { x: -k, z: -k } : { x: 0, z: 0 }; }
  world(a) {
    const o = this.off(a.corr);
    return a.s <= this.TURN ? { x: a.s + o.x, z: a.t + o.z } : { x: this.TURN + a.t + o.x, z: (a.s - this.TURN) + o.z };
  }
  ends(c) { const o = this.off(c); return { p0: { x: o.x, z: o.z }, p1: { x: this.TURN + o.x, z: 40 + o.z } }; }
  spawn() {
    const r = this.rnd, W = this.W;
    const c = this.corr > 1 ? Math.floor(r() * 2) : 0;
    const dir = r() < 0.5 ? 1 : -1;
    let near = 0;
    for (const b of this.agents) if (b.corr === c && (b.dir > 0 ? b.s > this.L - 14 : b.s < 14)) near++;
    if (near > 46) return;
    const lane = this.p.mode === 'barrier'
      ? (dir > 0 ? 1 : -1) * (0.35 + r() * Math.max(0.3, W / 2 - 0.7))
      : (r() - 0.5) * Math.max(0.6, W - 0.8);
    this.agents.push({ s: dir > 0 ? -1.6 + r() * 2.2 : this.L + 1.6 - r() * 2.2, t: lane, dir, corr: c, sp: 1.05 + r() * 0.35, h: 1.62, r: 0.2, sw: r() * 6.28, t0: this.t, x: 0, z: 0 });
  }
  step(dt) {
    this.t += dt;
    const W = this.W, L = this.L, TURN = this.TURN;
    const g = this.grid; g.clear();
    for (const a of this.agents) { const w = this.world(a); a.x = w.x; a.z = w.z; g.hit(w.x, w.z); }
    if (this.agents.length < 440) this.acc += dt * this.rate;
    while (this.acc > 1) { this.acc -= 1; this.spawn(); }
    this.tok = Math.min(4, this.tok + dt * 0.5 * this.W * 2 * this.corr);
    const q = [];
    for (const a of this.agents) {
      a.sw += dt * 1.6;
      a.t += Math.sin(a.sw) * 0.005;
      a.t = clamp(a.t, -(W / 2 - 0.3), W / 2 - 0.3);
      const d = g.density(a.x, a.z);
      let v = a.sp * clamp(1 - (d - 1.2) / 5.5, 0.1, 1);
      if (a.s > TURN - 6 && a.s < TURN + 6) v *= clamp((W - 1.2) / W, 0.34, 0.95);
      const toEnd = a.dir > 0 ? L - a.s : a.s;
      if (toEnd < 7) v = Math.min(v, 0.3 + toEnd * 0.045);
      const ah = this.world({ s: a.s + a.dir * 0.6, t: a.t, corr: a.corr });
      if (g.density(ah.x, ah.z) >= 5) v = 0;
      a.s += a.dir * v * dt;
      if (a.dir > 0 ? a.s >= L - 0.2 : a.s <= 0.2) { a.s = a.dir > 0 ? L - 0.2 : 0.2; q.push(a); }
    }
    q.sort((a, b) => b.t0 - a.t0);
    for (const a of q) { if (this.tok < 1) break; this.tok -= 1; a.gone = true; }
    this.agents = this.agents.filter((a) => !a.gone);
    separate(this.agents, dt);
    this.measure();
  }
  measure() {
    const g = this.grid; g.clear();
    for (const a of this.agents) g.hit(a.x, a.z);
    let peak = 0, tS = 0, tN = 0, eS = 0, eN = 0;
    for (let ix = 0; ix < g.nx; ix++) {
      for (let iz = 0; iz < g.nz; iz++) {
        const d = g.f[ix * g.nz + iz];
        if (d >= 0.5) peak = Math.max(peak, d);
        const x = g.ox + ix + 0.5, z = g.oz + iz + 0.5;
        for (let c = 0; c < this.corr; c++) {
          const o = this.off(c);
          if (Math.abs(x - (this.TURN + o.x)) < this.W / 2 + 5 && Math.abs(z - o.z) < this.W / 2 + 5) { tS += d; tN++; }
          const e = this.ends(c).p1;
          if (Math.hypot(x - e.x, z - e.z) < 9) { eS += d; eN++; }
        }
      }
    }
    const turn = +(tS / Math.max(1, tN)).toFixed(1), end = +(eS / Math.max(1, eN)).toFixed(1);
    const oppRate = (this.flow === 'peak' ? 1.8 : 0.68) / this.corr;
    const cross = this.p.mode === 'mix' ? Math.round((oppRate / this.W) * 60 * 0.6) : 0;
    const top = topCell(g, (x, z) => {
      let ex = 0;
      for (let c = 0; c < this.corr; c++) {
        const o = this.off(c);
        if (Math.abs(x - (this.TURN + o.x)) < this.W / 2 + 5 && Math.abs(z - o.z) < this.W / 2 + 5) ex = 8;
        const e = this.ends(c).p1;
        if (Math.hypot(x - e.x, z - e.z) < 9) ex = Math.max(ex, 6);
      }
      return ex;
    });
    const qn = this.agents.filter((a) => (a.dir > 0 ? this.L - a.s : a.s) < 20).length;
    this.stats = {
      top, peak,
      cmp: { peak, turn, end, cross },
      nums: [
        { label: '转弯处人数', value: turn, unit: '人', warn: turn > 45 },
        { label: '末端密度峰值', value: end.toFixed(1), unit: '人/㎡', warn: end > 4 },
        { label: '双向对冲', value: cross, unit: '次/分', warn: cross > 15 },
        { label: '通道内人数', value: this.agents.length, unit: '人' },
        { label: '末端排队', value: qn, unit: '人', warn: qn > 60 },
      ],
    };
  }
}

CorridorSim.prototype.info = function (x, z) {
  let c = 0, best = 1e9;
  for (let i = 0; i < this.corr; i++) { const o = this.off(i); const d = Math.hypot(x - o.x, z - o.z); if (d < best) { best = d; c = i; } }
  const o = this.off(c);
  return [
    { label: '距 90° 转角', value: Math.hypot(x - (this.TURN + o.x), z - o.z).toFixed(1), unit: 'm' },
    { label: '距通道末端', value: Math.hypot(x - (this.TURN + o.x), z - (40 + o.z)).toFixed(1), unit: 'm' },
    { label: '通道宽度', value: this.W, unit: 'm' },
    { label: '通行方式', value: this.p.mode === 'mix' ? '双向混行，正面对冲' : '中间隔栏，各走一侧' },
  ];
};

export default CorridorSim;
