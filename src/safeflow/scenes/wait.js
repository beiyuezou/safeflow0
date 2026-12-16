/* 场景 1 · 站台等车
   80 m 长直线站台，6 处车门投影；参数：屏蔽门 none|half|full、候车引导线。
   风险：人挤到站台边缘、车门正前方堆积。
   单位：米 / 秒 / 人 · 网格见 engine.js 的 Grid */

import { Grid, mulberry32, topCell, separate } from '../engine.js';
import { buildDefense, defenseInfo, sosPoints, reachSeconds } from '../defense.js';
/* ------------------------------------------------------------ */

/* ================= 1. 站台等车 ================= */
class WaitSim {
  constructor(flow, p) {
    this.flow = flow; this.p = p;
    const r = this.rnd = mulberry32(101);
    this.doors = [-25, -15, -5, 5, 15, 25];
    this.edge = p.screen === 'full' ? 1.05 : p.screen === 'half' ? 0.8 : 0.15;
    this.grid = new Grid(-40, 40, -6, 6);
    /* 空间防卫：应急点靠后墙，监控点吊在站台两端、与立柱同一排 */
    this.defense = buildDefense({
      grid: this.grid, screen: p.screen, mirror: p.mirror,
      sos: sosPoints(-40, 40, p.sos || 0, 5.6),
      cams: [{ x: -39.5, z: 3.2 }, { x: 39.5, z: 3.2 }],
      cols: [-34, -14, 14, 34].map((x) => ({ x, z: 3.2, r: 0.2 })),
      inside: (x, z) => z > 0 && z < 6,
      edgeDist: (x, z) => z,
    });
    this.agents = [];
    const n = flow === 'peak' ? 260 : 100;
    for (let i = 0; i < n; i++) {
      const d = this.doors[Math.floor(r() * this.doors.length)];
      const near = r() < 0.78;
      let x = near ? d + (r() - 0.5) * 3.4 : -39 + r() * 78;
      let z = this.edge + 0.15 + Math.pow(r(), 0.8) * (5.4 - this.edge);
      if (p.guide && near) { x = d + (r() < 0.5 ? -1 : 1) * (1.0 + r() * 1.3); z = 1.6 + r() * 3.2; }
      this.agents.push({ x, z, y: 0, dir: Math.PI, h: 1.62, r: 0.2, sw: r() * 6.28 });
    }
    this.t = 0; this.measure();
  }
  step(dt) {
    this.t += dt;
    for (const a of this.agents) { a.sw += dt * 1.4; a.x += Math.sin(a.sw) * 0.006; }
    separate(this.agents, dt);
    this.measure();
  }
  measure() {
    const g = this.grid; g.clear();
    const df = this.defense;
    let band = 0, front = 0, push = 0, far = 0;
    for (const a of this.agents) {
      g.hit(a.x, a.z);
      const q = df.at(a.x, a.z);
      if (q.exposed) push++;
      far = Math.max(far, q.sosDist);
      if (a.z < this.edge + 0.55) band++;
      if (a.z < 1.2 && this.doors.some((d) => Math.abs(d - a.x) < 1.0)) front++;
    }
    const top = topCell(g, (x, z) => (z < this.edge + 0.6 ? 10 : 0) + df.extra(x, z));
    let peak = 0, near = 0, nc = 0;
    for (let i = 0; i < g.f.length; i++) peak = Math.max(peak, g.f[i]);
    for (const a of this.agents) { if (a.z < this.edge + 1.0) { near++; } }
    this.stats = {
      top, peak,
      cmp: { band, edge: near, front, push, blind: df.blindPct, sos: Math.round(far) },
      nums: [
        { label: '警戒带内人数', value: band, warn: band > 6 },
        { label: '推落暴露', value: push, unit: '人', warn: push > 0 },
        { label: '监控盲区', value: df.blindPct, unit: '%', warn: df.blindPct > 5 },
        { label: '最远应急点', value: `${Math.round(far)} m/${Math.round(reachSeconds(far))} s`, warn: far > 30 },
        { label: '边缘 1 m 内人数', value: near, warn: near > 40 },
        { label: '站台最高密度', value: peak.toFixed(1), unit: '人/㎡', warn: peak > 4 },
        { label: '在站人数', value: this.agents.length, unit: '人' },
      ],
    };
  }
}

WaitSim.prototype.info = function (x, z) {
  const d = Math.min(...this.doors.map((q) => Math.abs(q - x)));
  return [
    { label: '距站台边缘', value: z.toFixed(2), unit: 'm' },
    { label: '距最近车门', value: d.toFixed(1), unit: 'm' },
    ...defenseInfo(this.defense, x, z),
  ];
};

export default WaitSim;
