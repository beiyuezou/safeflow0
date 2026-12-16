/* 场景 9 · 车厢内部
   车厢 20 × 3 m，纵向座椅、中间站立区、竖杆与吊环。
   参数：满载率 50/100/150%、扶手少/标准/多、急刹、摄像头 2/4 个。
   单位：米 / 秒 / 人 · 网格见 engine.js 的 Grid */

import { Grid, mulberry32, topCell } from '../engine.js';
/* ------------------------------------------------------------ */

/* ================= 9. 车厢内部 ================= */
class CarSim {
  constructor(flow, p) {
    this.flow = flow; this.p = p;
    const r = this.rnd = mulberry32(909);
    this.grid = new Grid(-10, 10, -1.5, 1.5);
    this.agents = []; this.t = 0; this.brakeAt = -1;
    const load = p.load === 150 ? 1 : p.load === 50 ? 0.5 : 1;
    const n = Math.round(180 * load);
    this.poles = [];
    const np = p.rail === 'few' ? 4 : p.rail === 'many' ? 10 : 7;
    for (let i = 0; i < np; i++) this.poles.push({ x: -8.4 + (16.8 / (np - 1)) * i, z: 0 });
    for (let i = 0; i < n; i++) {
      const seat = r() < 0.34;
      const x = -9.4 + r() * 18.8;
      const z = seat ? (r() < 0.5 ? -1.15 : 1.15) : (r() - 0.5) * 2.0;
      const hold = this.poles.some((q) => Math.hypot(q.x - x, q.z - z) < 0.75) || (seat ? true : Math.abs(z) > 0.95);
      this.agents.push({ x, z, y: 0, dir: r() < 0.5 ? 0 : Math.PI, h: 1.62, r: 0.2, sw: r() * 6.28, hold, seat, fall: 0 });
    }
    this.measure();
  }
  trigger() {
    this.brakeAt = this.t;
    for (const a of this.agents) if (!a.hold) a.fall = 1;
  }
  step(dt) {
    this.t += dt;
    for (const a of this.agents) {
      a.sw += dt * 1.2;
      a.x += Math.sin(a.sw) * 0.002;
      if (a.fall > 0) a.fall = Math.max(0, a.fall - dt * 0.15);
    }
    this.measure();
  }
  measure() {
    const g = this.grid; g.clear();
    let nohold = 0;
    for (const a of this.agents) { g.hit(a.x, a.z); if (!a.hold) nohold++; }
    let peak = 0;
    for (let i = 0; i < g.f.length; i++) peak = Math.max(peak, g.f[i]);
    const cams = this.p.cams;
    const blind = cams === 4 ? 20 : 50;
    const top = topCell(g);
    this.stats = {
      top, peak,
      cmp: { peak, nohold, blind, fall: Math.round(nohold * (this.p.rail === 'few' ? 1.4 : this.p.rail === 'many' ? 0.55 : 1) * 0.55) },
      nums: [
        { label: '车厢最高密度', value: peak.toFixed(1), unit: '人/㎡', warn: peak > 6 },
        { label: '无扶手可抓人数', value: nohold, unit: '人', warn: nohold > 60 },
        { label: '摄像头盲区', value: blind, unit: '%', warn: blind > 30 },
        { label: '急刹摔倒预测', value: Math.round(nohold * (this.p.rail === 'few' ? 1.4 : this.p.rail === 'many' ? 0.55 : 1) * 0.55), unit: '人', warn: nohold > 60 },
        { label: '载荷率', value: this.p.load, unit: '%' },
      ],
    };
  }
}

CarSim.prototype.info = function (x, z) {
  const d = this.poles.reduce((m, q) => Math.min(m, Math.hypot(q.x - x, q.z - z)), 9);
  return [
    { label: '距最近立柱 / 扶手', value: d.toFixed(1), unit: 'm' },
    { label: '位置', value: Math.abs(z) > 0.95 ? '座椅区边缘' : '中间站立区' },
    { label: '满载率', value: this.p.load, unit: '%' },
  ];
};

export default CarSim;
