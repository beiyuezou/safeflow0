/* 场景 4 · 出入口
   街面 → 口部平台（低 0.3 m）→ 20 级台阶（每级 0.16 m，共 3.2 m）→ 通道。
   params: width 3|4|6 m、weather sun|rain|storm、flood 防淹挡板 0.8 m、rail 限流栏。
   进站走右侧、出站走左侧（靠右通行），口部双向汇合。
   单位：米 / 秒 / 人 · 网格见 engine.js 的 Grid */

import { Grid, clamp, mulberry32, topCell, separate } from '../engine.js';
import { warmUp } from './_warmup.js';
/* ------------------------------------------------------------ */

/* ================= 4. 出入口 ================= */
class EntranceSim {
  constructor(flow, p) {
    this.flow = flow; this.p = p;
    const r = this.rnd = mulberry32(404);
    this.W = p.width;
    this.grid = new Grid(-8, 8, -6, 14);
    this.agents = [];
    this.t = 0;
    this.acc = 0; this.accOut = 0;
    this.water = 0;
    this.rate = flow === 'peak' ? 2.0 : 0.9;      // 进站 人/秒
    this.rateOut = flow === 'peak' ? 1.5 : 0.7;   // 出站 人/秒
    this.times = [];                              // 进站全程耗时
    warmUp(this, 42);                             // 预热到有完整进出记录，耗时指标才有值
    this.measure();
  }
  // 街面 0 → 口部落低 0.3（一级路缘）→ 20 级台阶降 3.2 → 通道 -3.5
  floorY(z) {
    if (z < 0.2) return 0;
    if (z < 1.4) return -0.3;
    if (z < 10.1) return -0.3 - Math.min(1, (z - 1.4) / 8.7) * 3.2;
    return -3.5;
  }
  add(inb) {
    const r = this.rnd;
    // 靠右通行：进站（朝 +z）走 +x 侧，出站（朝 -z）走 -x 侧
    const half = this.W / 2;
    const x = (inb ? 1 : -1) * (0.35 + r() * Math.max(0.3, half - 0.8));
    const z = inb ? -5.6 + r() * 1.4 : 12.9 - r() * 1.1;
    this.agents.push({
      x, z, y: this.floorY(z), dir: inb ? 1 : -1, inb,
      h: 1.62, r: 0.2, sw: r() * 6.28, sp: 1.25 * (0.86 + r() * 0.3), t0: this.t,
    });
  }
  step(dt) {
    this.t += dt;
    const p = this.p;
    // 暴雨从街面倒灌；立起 0.8 m 挡板后只剩渗水
    const target = p.weather === 'storm' ? (p.flood ? 3 : 26) : p.weather === 'rain' ? (p.flood ? 0.5 : 9) : 0;
    this.water += clamp(target - this.water, -dt * 4, dt * 2.2);

    this.acc += dt * this.rate;
    while (this.acc > 1) { this.acc -= 1; this.add(true); }
    this.accOut += dt * this.rateOut;
    while (this.accOut > 1) { this.accOut -= 1; this.add(false); }

    const wet = this.water > 1 ? 1 - Math.min(0.4, this.water / 55) : 1;
    const g = this.grid;
    for (const a of this.agents) {
      a.sw += dt * 3;
      const onStair = a.z > 1.4 && a.z < 10.1;
      // 台阶段：下行 0.78 m/s、上行 0.6 m/s，积水再降速
      let sp = a.sp * wet * (onStair ? (a.inb ? 0.62 : 0.48) : 1);
      // 限流栏：进站被压到 1.6 m 排队口，出站不受影响
      const inLane = p.rail && a.inb && a.z > -4.2 && a.z < -0.4;
      if (inLane) sp *= 0.5;
      // 汇合口人多就走走停停
      const da = g.density(a.x, a.z + a.dir * 0.7);
      if (da >= 4) sp *= 0.12; else if (da >= 3) sp *= 0.34; else if (da >= 2) sp *= 0.68;
      const tx = inLane ? 0 : (a.inb ? 1 : -1) * Math.min(this.W * 0.26, this.W / 2 - 0.55);
      a.x += clamp(tx - a.x, -1, 1) * dt * 1.1;
      a.x = clamp(a.x, -(this.W / 2 - 0.45), this.W / 2 - 0.45);
      a.z += a.dir * sp * dt;
      a.y = this.floorY(a.z);
      if (a.inb && a.z > 12.6) { a.gone = true; this.times.push(this.t - a.t0); if (this.times.length > 24) this.times.shift(); }
      if (!a.inb && a.z < -5.3) a.gone = true;
    }
    this.agents = this.agents.filter((a) => !a.gone && Number.isFinite(a.x) && Number.isFinite(a.z));
    separate(this.agents, dt);
    this.measure();
  }
  measure() {
    const g = this.grid; g.clear();
    let mouth = 0, stair = 0, queue = 0;
    for (const a of this.agents) {
      g.hit(a.x, a.z);
      if (Math.abs(a.z - 0.8) < 0.9) mouth++;
      if (a.z > 1.4 && a.z < 10.1) stair++;
      if (a.inb && a.z < -1.2) queue++;
    }
    let peak = 0;
    for (let i = 0; i < g.f.length; i++) peak = Math.max(peak, g.f[i]);
    const top = topCell(g, (x, z) => (Math.abs(z - 0.8) < 1.4 ? 10 : 0));
    const base = this.p.weather === 'storm' ? 48 : this.p.weather === 'rain' ? 30 : 5;
    // 湿滑 = 天气 × 台阶上的人 × 积水深度
    const slip = Math.round(base * (0.5 + Math.min(1.2, stair / 25)) * (1 + Math.min(0.8, this.water / 40)));
    const dur = this.times.length ? this.times.reduce((s, v) => s + v, 0) / this.times.length : 0;
    this.stats = {
      top, peak,
      cmp: { merge: mouth, slip, water: Math.round(this.water), queue, time: Math.round(dur) },
      nums: [
        { label: '口部汇合人数', value: mouth, warn: mouth > 10 },
        { label: '台阶积水', value: Math.round(this.water), unit: 'cm', warn: this.water > 8 },
        { label: '台阶湿滑风险', value: slip, unit: '次/时', warn: slip > 40 },
        { label: '街面排队', value: queue, unit: '人', warn: queue > 12 },
      ],
    };
  }
}

EntranceSim.prototype.info = function (x, z) {
  const step = Math.min(20, Math.max(1, Math.ceil((z - 1.4) / 8.7 * 20)));
  const where = z < 0.2 ? '街面（高 0.3 m）' : z < 1.4 ? '口部平台' : z < 10.1 ? `第 ${step} 级台阶` : '通道';
  return [
    { label: '位置', value: where },
    { label: '距口部', value: Math.abs(z - 0.8).toFixed(1), unit: 'm' },
    { label: '口部宽度', value: this.W, unit: 'm' },
    { label: '台阶积水', value: Math.round(this.water), unit: 'cm' },
  ];
};

export default EntranceSim;
