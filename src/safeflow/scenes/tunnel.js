/* 场景 8 · 区间隧道
   800 m 隧道，列车停在中间，一侧疏散平台；参数：平台有/无、最近出口 200|400 m、排烟风机、应急照明。
   只做空间与时间示意，不做真实火灾伤亡模拟。
   单位：米 / 秒 / 人 · 网格见 engine.js 的 Grid */

import { Grid, mulberry32, topCell, separate } from '../engine.js';
/* ------------------------------------------------------------ */

/* ================= 8. 区间隧道 ================= */
class TunnelSim {
  constructor(flow, p) {
    this.flow = flow; this.p = p;
    const r = this.rnd = mulberry32(808);
    this.grid = new Grid(-420, 420, -8, 8);
    this.agents = []; this.t = 0; this.scale = 8;
    this.v = (p.platform ? 1.15 : 0.62) * (p.light ? 1 : 0.82);
    this.cap = p.platform ? 1.4 : 0.9;
    const N = this.N = 420;
    for (let i = 0; i < N; i++) {
      const x = -60 + (i / N) * 120 + (r() - 0.5) * 1.2;
      this.agents.push({
        x, z: p.platform ? -3.1 + (r() - 0.5) * 0.6 : -1.4 + (r() - 0.5) * 2.2,
        y: p.platform ? 1.2 : 0, dir: x >= 0 ? 1 : -1,
        h: 1.62, r: 0.2, sw: r() * 6.28, sp: this.v * (0.85 + r() * 0.3),
      });
    }
    this.done = 0;
    this.measure();
  }
  step(dt) {
    const d = dt * this.scale;
    this.t += d;
    const ex = this.p.exit;
    const g = this.grid; g.clear();
    for (const a of this.agents) g.hit(a.x, a.z);
    for (const a of this.agents) {
      a.sw += d * 2;
      let v = a.sp * (0.92 + 0.08 * Math.sin(a.sw));
      const da = g.density(a.x + a.dir * 0.7, a.z);
      if (da >= 3) v *= 0.18; else if (da >= 2) v *= 0.45;
      a.x += a.dir * v * d;
      if (Math.abs(a.x) >= ex) { a.gone = true; this.done++; }
    }
    this.agents = this.agents.filter((a) => !a.gone);
    separate(this.agents, dt);
    if (!this.agents.length) this.reset();
    this.measure();
  }
  reset() {
    const r = mulberry32(808);
    const p = this.p;
    this.agents = [];
    for (let i = 0; i < this.N; i++) {
      const x = -60 + (i / this.N) * 120 + (r() - 0.5) * 1.2;
      this.agents.push({
        x, z: p.platform ? -3.1 + (r() - 0.5) * 0.6 : -1.4 + (r() - 0.5) * 2.2,
        y: p.platform ? 1.2 : 0, dir: x >= 0 ? 1 : -1,
        h: 1.62, r: 0.2, sw: r() * 6.28, sp: this.v * (0.85 + r() * 0.3),
      });
    }
    this.t = 0; this.done = 0;
  }
  smoke() {
    const grow = Math.min(1, this.t / 45);
    if (this.p.fans) return { x0: 20 * grow, x1: 20 + 140 * grow, thick: 0.42 };
    return { x0: -150 * grow, x1: 150 * grow, thick: 0.32 };
  }
  measure() {
    const g = this.grid; g.clear();
    for (const a of this.agents) g.hit(a.x, a.z);
    const sm = this.smoke();
    const length = Math.round(sm.x1 - sm.x0);
    const est = Math.ceil(this.p.exit / this.v + this.N / 2 / this.cap);
    const top = topCell(g);
    if (top.count < 0.5 && this.agents[0]) Object.assign(top, { x: this.agents[0].x, z: this.agents[0].z, count: 1, risk: 34 });
    this.stats = {
      top, peak: 0,
      cmp: { time: est, smoke: this.p.fans ? 160 : 320, walk: this.p.exit + 60, v: +this.v.toFixed(2) },
      nums: [
        { label: '预计全员撤出', value: est, unit: 's' },
        { label: '已撤出', value: Math.round((this.done / this.N) * 100), unit: '%' },
        { label: '烟雾覆盖', value: length, unit: 'm', warn: length > 200 },
        { label: '已疏散用时', value: Math.round(this.t), unit: 's' },
        { label: '剩余人数', value: this.agents.length, unit: '人' },
      ],
    };
  }
}

TunnelSim.prototype.info = function (x) {
  return [
    { label: '距最近出口', value: Math.round(Math.max(0, this.p.exit - Math.abs(x))), unit: 'm' },
    { label: '疏散平台', value: this.p.platform ? '有，抬高 1.2 m' : '无，只能下道床' },
    { label: '排烟风机', value: this.p.fans ? '开启' : '关闭' },
  ];
};

export default TunnelSim;
