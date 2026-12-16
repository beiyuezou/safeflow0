/* 场景 6 · 站厅闸机
   站厅 40 × 20 m，中间一排闸机，进站在左、出站在右。
   参数：闸机数量 4|6|10、进出站分区混合/分开、可切换方向闸机、高峰限流栏。
   单位：米 / 秒 / 人 · 网格见 engine.js 的 Grid */

import { Grid, mulberry32, topCell, moveTo, separate } from '../engine.js';
import { warmUp } from './_warmup.js';
/* ------------------------------------------------------------ */

/* ================= 6. 站厅闸机 ================= */
class GatesSim {
  constructor(flow, p) {
    this.flow = flow; this.p = p;
    const r = this.rnd = mulberry32(606);
    this.grid = new Grid(-20, 20, -10, 10);
    this.agents = [];
    this.t = 0; this.passT = [];
    this.n = p.n; this.pitch = 2.2;
    this.gates = [];
    // 进站需求约 55%、出站 45%，按需求分配方向
    let e = Math.max(1, Math.round(this.n * 0.55));
    if (p.flip && flow === 'peak' && p.split === 'sep') e = Math.min(this.n - 1, e + 1);
    for (let i = 0; i < this.n; i++) {
      const z = (i - (this.n - 1) / 2) * this.pitch;
      this.gates.push({ z, entry: p.split === 'sep' ? i < e : i % 2 === 0 });
    }
    this.rate = flow === 'peak' ? 6.0 : 2.0;
    this.cap = this.gates.map(() => 0);
    this.acc = 0;
    warmUp(this, 26);
    this.measure();
  }
  spawn() {
    const r = this.rnd;
    const inb = r() < 0.55;
    const gate = this.gates.filter((g) => (inb ? g.entry : !g.entry));
    if (!gate.length) return;
    const g = gate[Math.floor(r() * gate.length)];
    this.agents.push({ x: inb ? -19 : 19, z: (r() - 0.5) * 14, y: 0, dir: inb ? Math.PI / 2 : -Math.PI / 2, h: 1.62, r: 0.2, inb, gz: g.z, st: 0, t0: this.t, sp: inb ? 1.15 : 1.1 });
  }
  step(dt) {
    this.t += dt;
    this.acc += dt * this.rate * (this.p.limit ? 0.68 : 1);
    if (this.agents.length < 190) { while (this.acc > 1) { this.acc -= 1; this.spawn(); } } else this.acc = Math.min(this.acc, 1);
    // 每台闸机 1.45 人/s 的通行能力，形成真实排队
    for (let i = 0; i < this.cap.length; i++) {
      const active = this.gates[i].entry || this.gates[i].entry === false;
      this.cap[i] = Math.min(1.2, this.cap[i] + dt * 1.05 * (active ? 1 : 0));
    }
    for (const a of this.agents) {
      const gi = this.gates.findIndex((q) => Math.abs(q.z - a.gz) < 0.9);
      if (a.st === 0) { if (moveTo(a, a.inb ? -3.4 : 3.4, a.gz, dt, a.sp)) a.st = 1; }
      else if (a.st === 1) {
        const near = moveTo(a, a.inb ? -0.95 : 0.95, a.gz, dt, a.sp * 0.9);
        if (near && gi >= 0 && this.cap[gi] >= 1) {
          this.cap[gi] -= 1;
          a.st = 2;
          this.passT.push(this.t - a.t0);
        }
      }
      else if (a.st === 2) { if (moveTo(a, a.inb ? 3.6 : -3.6, a.gz, dt, a.sp * 0.6)) a.st = 3; }
      else if (moveTo(a, a.inb ? 19 : -19, a.gz, dt, a.sp)) a.gone = true;
    }
    this.agents = this.agents.filter((a) => !a.gone);
    separate(this.agents, dt);
    this.measure();
  }
  measure() {
    const g = this.grid; g.clear();
    let queue = 0;
    // 排队 = 闸机两侧 6 m 内还没过闸的人（含正走向闸机的）
    for (const a of this.agents) { g.hit(a.x, a.z); if (a.st <= 1 && Math.abs(a.x) < 6) queue++; }
    const cross = +((this.p.split === 'sep' ? 0.35 : 1.72) * (this.flow === 'peak' ? 1 : 0.55) * (this.p.flip ? 1 : 1.15)).toFixed(2);
    const top = topCell(g, (x) => (Math.abs(x) < 2.5 ? 12 : 0));
    let peak = 0;
    for (let i = 0; i < g.f.length; i++) peak = Math.max(peak, g.f[i]);
    const avg = this.passT.length ? this.passT.slice(-40).reduce((s, v) => s + v, 0) / Math.min(40, this.passT.length) : 0;
    this.stats = {
      top, peak,
      cmp: { queue, cross, pass: Math.round(avg) },
      nums: [
        { label: '闸机前排队', value: queue, warn: queue > 30 },
        { label: '交叉区密度', value: cross.toFixed(1), unit: '人/㎡', warn: cross > 4 },
        { label: '平均通过时间', value: Math.round(avg), unit: 's' },
        { label: '厅内人数', value: this.agents.length, unit: '人' },
      ],
    };
  }
}

GatesSim.prototype.info = function (x, z) {
  let best = 1e9, g = null;
  for (const q of this.gates) { const d = Math.abs(q.z - z); if (d < best) { best = d; g = q; } }
  const near = this.agents.filter((a) => a.st <= 1 && Math.abs(a.x - x) < 4 && Math.abs(a.z - z) < 4).length;
  return [
    { label: '距最近闸机', value: best.toFixed(1), unit: 'm' },
    { label: '该闸机方向', value: g ? (g.entry ? '进站' : '出站') : '—' },
    { label: '周边 4 m 内待过闸', value: near, unit: '人' },
  ];
};

export default GatesSim;
