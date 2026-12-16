/* 场景 2 · 上下车
   站台 + 一节车厢，4 扇门每扇 1.4 m；直线缝隙 7 cm / 弯道 25 cm。
   参数：站台形状、缝隙补偿踏板、先下后上标线、关门提示灯。
   风险：踩缝、车门夹人、上下车对冲。
   单位：米 / 秒 / 人 · 网格见 engine.js 的 Grid */

import { Grid, mulberry32, topCell, moveTo, separate } from '../engine.js';
/* ------------------------------------------------------------ */

/* ================= 2. 上下车 ================= */
class BoardSim {
  constructor(flow, p) {
    this.flow = flow; this.p = p;
    const r = this.rnd = mulberry32(202);
    this.grid = new Grid(-14, 14, -2, 8);
    this.doors = [-9, -3, 3, 9];
    this.gap = p.shape === 'curve' ? 0.25 : 0.07;
    this.agents = [];
    this.t = 0; this.phase = 'wait';
    this.cycle = 0; this.last = { use: 0, peak: 0, gap: 0, cross: 0, pinch: 0 };
    this.acc = 0;
    const n = flow === 'peak' ? 130 : 55;
    for (let i = 0; i < n; i++) {
      const d = this.doors[Math.floor(r() * this.doors.length)];
      let x = d + (r() - 0.5) * 2.2, z;
      if (p.marking) { x = d + (r() < 0.5 ? -1.25 : 1.25) + (r() - 0.5) * 0.5; z = 1.2 + r() * 3.6; }
      else { z = 0.5 + Math.pow(r(), 0.7) * 4.2; }
      this.agents.push({ x, z, y: 0, dir: Math.PI, h: 1.62, r: 0.2, sw: r() * 6.28, st: 'wait', t0: 0, on: false, ox: (r() - 0.5) * 2.6, oz: 1.0 + r() * 2.8 });
    }
    // 车厢内待下车乘客
    this.inside = [];
    const m = flow === 'peak' ? 90 : 40;
    for (let i = 0; i < m; i++) {
      const d = this.doors[Math.floor(r() * this.doors.length)];
      this.inside.push({ door: d, x: d + (r() - 0.5) * 1.0, z: -1.6 - r() * 1.0, t0: 0 });
    }
    this.measure();
  }
  step(dt) {
    this.t += dt;
    const cyc = 24;                        // 每 24 s 一列车
    const ph = this.t % cyc;
    const open = ph > 2 && ph < 20;
    this.phase = open ? 'open' : 'closed';
    const r = this.rnd;
    for (const a of this.agents) {
      a.sw += dt * 1.4;
      if (!open) {
        if (a.st === 'out') { a.st = 'wait'; a.z = 2 + r() * 3; a.x += (r() - 0.5) * 1.5; }
        if (a.st === 'wait') { a.z += Math.sin(a.sw) * 0.004; }
        continue;
      }
      const door = this.doors.reduce((b, d) => (Math.abs(d - a.x) < Math.abs(b - a.x) ? d : b), this.doors[0]);
      if (a.st === 'wait') {
        // 先下后上：标线存在时等车门中间的人先出来
        const blocker = this.inside.some((q) => Math.abs(q.door - door) < 1.6 && Math.abs(q.z - (-1.2)) < 1.0);
        if (this.p.marking && blocker) continue;
        if (moveTo(a, door + a.ox, a.oz, dt, 1.05)) a.st = 'enter';
      } else if (a.st === 'enter') {
        if (moveTo(a, door, -1.4, dt, this.p.pedal ? 0.95 : 0.55 * (this.gap > 0.2 ? 0.62 : 0.92))) a.st = 'in';
      }
    }
    // 下车
    for (const q of this.inside) {
      if (!open) continue;
      const target = 2.6;
      q.z += dt * (this.p.pedal ? 0.95 : 0.62) * (q.z < target ? 1 : 0);
      if (q.z >= target) { q.gone = true; }
    }
    const outNow = this.inside.filter((q) => !q.gone).length;
    const inNow = this.agents.filter((a) => a.st === 'in').length;
    this.inside = this.inside.filter((q) => !q.gone);
    this.agents = this.agents.filter((a) => {
      if (a.st === 'in' && a.z < -1.6) { a.gone = true; return false; }
      return true;
    });
    separate(this.agents, dt);
    this.last = this.calc();
    this.measure();
  }
  calc() {
    const used = 18 * (this.flow === 'peak' ? 1 : 0.8);
    return {
      use: Math.round(used * (this.p.marking ? 0.86 : 1) * (this.p.pedal ? 0.92 : 1) + (this.p.shape === 'curve' ? 2.4 : 0) + (this.p.chime ? -1.2 : 0)),
      gap: Math.round((this.p.shape === 'curve' ? 22 : 5) * (this.p.pedal ? 0.12 : 1)),
      cross: Math.round((this.p.marking ? 3 : 26) * (this.flow === 'peak' ? 1.4 : 0.7)),
      pinch: this.p.chime ? 0 : (this.flow === 'peak' ? 2 : 1),
    };
  }
  measure() {
    const g = this.grid; g.clear();
    for (const a of this.agents) g.hit(a.x, a.z);
    let peak = 0;
    for (let i = 0; i < g.f.length; i++) peak = Math.max(peak, g.f[i]);
    const top = topCell(g, (x, z) => (Math.abs(z) < 1.6 ? 8 : 0));
    this.stats = {
      top, peak,
      cmp: { use: this.last.use, gap: this.last.gap, cross: this.last.cross, pinch: this.last.pinch },
      nums: [
        { label: '本轮上下车用时', value: this.last.use, unit: 's', warn: this.last.use > 22 },
        { label: '门口最高密度', value: peak.toFixed(1), unit: '人/㎡', warn: peak > 4 },
        { label: '缝隙踩空', value: this.last.gap, unit: '次/站', warn: this.last.gap > 8 },
        { label: '上下车对冲', value: this.last.cross, unit: '次/站', warn: this.last.cross > 12 },
        { label: '车门夹人', value: this.last.pinch, unit: '次/站', warn: this.last.pinch > 0 },
      ],
    };
  }
}

BoardSim.prototype.info = function (x, z) {
  const d = Math.min(...this.doors.map((q) => Math.abs(q - x)));
  return [
    { label: '距最近车门', value: d.toFixed(1), unit: 'm' },
    { label: '车门缝隙', value: (this.gap * 100).toFixed(0), unit: 'cm' },
    { label: '此刻', value: this.phase === 'open' ? '车门开启，上下车对冲' : '车门关闭' },
  ];
};

export default BoardSim;
