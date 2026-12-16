/* 场景 3 · 岛式站台
   120 m 岛式站台、双侧轨道、中部 2 个楼梯口 + 4 根立柱、边缘 0.6 m 警戒带。
   参数：宽度 8|10|12 m、屏蔽门、立柱保留/移除。列车每 120 s 进站一次。
   单位：米 / 秒 / 人 · 网格见 engine.js 的 Grid */

import { Grid, clamp, mulberry32, topCell, separate } from '../engine.js';
import { buildDefense, defenseInfo, sosPoints, reachSeconds } from '../defense.js';
/* ------------------------------------------------------------ */

/* ================= 3. 岛式站台 ================= */
class IslandSim {
  constructor(flow, p) {
    this.flow = flow; this.p = p;
    const r = this.rnd = mulberry32(303);
    this.W = p.width;
    this.edge = p.screen === 'full' ? 1.15 : p.screen === 'half' ? 0.85 : 0.12;
    this.grid = new Grid(-60, 60, -this.W / 2, this.W / 2);
    /* 空间防卫：应急点与监控点都在站台中轴线上，监控点吊在两端 */
    this.defense = buildDefense({
      grid: this.grid, screen: p.screen, mirror: p.mirror,
      sos: sosPoints(-60, 60, p.sos || 0, 0),
      cams: [{ x: -58.5, z: 0 }, { x: 58.5, z: 0 }],
      cols: p.columns ? [-48, -32, 32, 48].map((x) => ({ x, z: 0, r: 0.3 })) : [],
      edgeDist: (x, z) => this.W / 2 - Math.abs(z),
    });
    this.agents = [];
    this.t = 0;
    const n = flow === 'peak' ? (this.W >= 12 ? 300 : this.W >= 10 ? 250 : 210) : 90;
    for (let i = 0; i < n; i++) {
      const stair = r() < 0.4 ? (r() < 0.5 ? -20 : 20) : null;
      const x = stair ? stair + (r() - 0.5) * 6 : -58 + r() * 116;
      const z = (r() < 0.5 ? -1 : 1) * (this.edge + Math.pow(r(), 0.9) * (this.W / 2 - this.edge - 0.1));
      this.agents.push({ x, z, y: 0, dir: r() < 0.5 ? 0 : Math.PI, h: 1.62, r: 0.2, sw: r() * 6.28 });
    }
    this.measure();
  }
  step(dt) {
    this.t += dt;
    const approaching = (this.t % 120) > 95;
    const lim = this.W / 2 - (this.p.screen === 'full' ? 1.15 : this.p.screen === 'half' ? 0.85 : 0.08);
    for (const a of this.agents) {
      a.sw += dt * 1.4;
      a.x += Math.sin(a.sw) * 0.004;
      if (approaching) a.z += -Math.sign(a.z) * dt * 0.28 * (this.p.screen === 'none' ? 1 : 0.35);
      else a.z += Math.sign(a.z) * dt * 0.04;
      a.z = clamp(a.z, -lim, lim);
      if (this.p.columns && Math.abs(Math.abs(a.z) - (this.W / 2 - 2.1)) < 0.7) a.x += Math.sign(a.x || 1) * dt * 0.05;
    }
    separate(this.agents, dt);
    for (const a of this.agents) a.z = clamp(a.z, -lim, lim);
    this.measure();
  }
  measure() {
    const g = this.grid; g.clear();
    const df = this.defense;
    let band = 0, mz = 0, push = 0, far = 0;
    for (const a of this.agents) {
      g.hit(a.x, a.z);
      const q = df.at(a.x, a.z);
      if (q.exposed) push++;
      far = Math.max(far, q.sosDist);
      if (Math.abs(a.z) > this.W / 2 - 0.62) band++;
      mz = Math.max(mz, Math.abs(a.z));
    }
    const near = Math.max(0.02, this.W / 2 - mz);
    let peak = 0;
    for (let i = 0; i < g.f.length; i++) peak = Math.max(peak, g.f[i]);
    const top = topCell(g, (x, z) => (Math.abs(Math.abs(z) - this.W / 2) < 1.2 ? 14 : 0) + df.extra(x, z));
    this.stats = {
      top, peak,
      cmp: { band, near: +near.toFixed(2), peak, push, blind: df.blindPct, sos: Math.round(far) },
      nums: [
        { label: '警戒带内人数', value: band, warn: band > 20 },
        { label: '推落暴露', value: push, unit: '人', warn: push > 0 },
        { label: '监控盲区', value: df.blindPct, unit: '%', warn: df.blindPct > 5 },
        { label: '最远应急点', value: `${Math.round(far)} m/${Math.round(reachSeconds(far))} s`, warn: far > 30 },
        { label: '最近乘客距边缘', value: near.toFixed(2), unit: 'm', warn: near < 1 },
        { label: '站台最高密度', value: peak.toFixed(1), unit: '人/㎡', warn: peak > 4 },
        { label: `距下次进站`, value: Math.round(120 - (this.t % 120)), unit: 's' },
      ],
    };
  }
}

IslandSim.prototype.info = function (x, z) {
  const edgeD = this.W / 2 - Math.abs(z);
  const st = Math.min(Math.abs(x + 20), Math.abs(x - 20));
  return [
    { label: '距站台边缘', value: edgeD.toFixed(2), unit: 'm' },
    { label: '距楼梯口', value: st.toFixed(1), unit: 'm' },
    ...defenseInfo(this.defense, x, z),
  ];
};

export default IslandSim;
