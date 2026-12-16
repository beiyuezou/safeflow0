/* 场景 10 · 老旧站台无屏蔽门改造评估
   60 m 侧式站台：端部楼梯带来聚集，四根立柱遮挡两端监控。
   原状与改造方案使用同一批模拟人群，对比推落暴露、盲区滞留和求助可达性。
   单位：米 / 秒 / 人。所有数值均为空间比较用的模拟值。 */

import { Grid, clamp, mulberry32, topCell, separate } from '../engine.js';
import { buildDefense, defenseInfo, sosPoints, reachSeconds } from '../defense.js';

const DOORS = [-25, -15, -5, 5, 15, 25];
const COLUMNS = [-18, -6, 6, 18].map((x) => ({ x, z: 3.2, r: 0.32 }));

class RetrofitSim {
  constructor(flow, p) {
    this.flow = flow; this.p = p;
    const r = this.rnd = mulberry32(1010);
    this.doors = DOORS;
    this.edge = p.screen === 'full' ? 1.05 : p.screen === 'half' ? 0.8 : p.screen === 'rope' ? 0.45 : 0.15;
    this.grid = new Grid(-30, 30, 0, 6);
    this.defense = buildDefense({
      grid: this.grid, screen: p.screen, mirror: p.mirror,
      sos: sosPoints(-30, 30, p.sos || 0, 5.55),
      cams: [{ x: -29, z: 3.2 }, { x: 29, z: 3.2 }],
      cols: COLUMNS,
      inside: (x, z) => z > 0 && z < 6,
      edgeDist: (x, z) => z,
    });
    this.agents = [];
    const n = flow === 'peak' ? 190 : 75;
    for (let i = 0; i < n; i++) {
      const stair = r() < 0.42;
      const d = DOORS[Math.floor(r() * DOORS.length)];
      let x = stair ? -28 + r() * 7 : d + (r() - 0.5) * 3.8;
      let z = stair ? 0.45 + r() * 4.9 : this.edge + 0.12 + Math.pow(r(), 0.85) * (5.25 - this.edge);
      if (p.guide && !stair) {
        /* 不再抽取随机数：原状与改造始终使用同一批人，避免对比被随机序列污染 */
        const spread = clamp((z - this.edge - 0.12) / (5.25 - this.edge), 0, 1);
        const side = x < d ? -1 : 1;
        const offset = clamp(Math.abs(x - d), 0.1, 1.25);
        x = d + side * (1 + offset);
        z = 1.65 + spread * 3.15;
      }
      x = clamp(x, -29.2, 29.2); z = clamp(z, 0.15, 5.65);
      this.agents.push({ x, z, home: z, stair, y: 0, dir: Math.PI, h: 1.62, r: 0.2, sw: r() * 6.28 });
    }
    this.t = 0;
    this.measure();
  }

  step(dt) {
    this.t += dt;
    const phase = this.t % 90;
    const approaching = phase > 60 && phase < 80;
    for (const a of this.agents) {
      a.sw += dt * 1.35;
      a.x = clamp(a.x + Math.sin(a.sw) * 0.003, -29.2, 29.2);
      const guided = this.p.guide && !a.stair;
      const minZ = guided ? 1.58 : this.edge + 0.04;
      if (approaching) a.z -= dt * (this.p.screen === 'none' ? 0.12 : 0.025);
      else a.z += (a.home - a.z) * dt * 0.08;
      a.z = clamp(a.z, minZ, 5.65);
    }
    separate(this.agents, dt);
    for (const a of this.agents) {
      const minZ = this.p.guide && !a.stair ? 1.58 : this.edge + 0.04;
      a.x = clamp(a.x, -29.2, 29.2);
      a.z = clamp(a.z, minZ, 5.65);
    }
    this.measure();
  }

  /* 给视图用的进站信号：60–80 s 列车逼近，80–90 s 停稳。
     绳索门只在列车停稳后升起（2 s 升、2 s 降），其余时间落下阻隔边缘。 */
  signal() {
    const ph = this.t % 90;
    const lift = ph < 80 ? 0 : ph < 82 ? (ph - 80) / 2 : ph < 88 ? 1 : (90 - ph) / 2;
    return { approaching: ph > 60 && ph < 80, stopped: ph >= 80, lift: this.p.screen === 'rope' ? lift : 0 };
  }

  measure() {
    const g = this.grid; g.clear();
    const df = this.defense;
    let edge = 0, push = 0, hidden = 0, stair = 0, far = 0, peak = 0;
    for (const a of this.agents) {
      g.hit(a.x, a.z);
      const q = df.at(a.x, a.z);
      if (a.z < 1) edge++;
      if (q.exposed) push++;
      if (q.blind) hidden++;
      if (Math.hypot(a.x + 25, a.z - 4.2) < 4) stair++;
      far = Math.max(far, q.sosDist);
    }
    for (let i = 0; i < g.f.length; i++) peak = Math.max(peak, g.f[i]);
    const top = topCell(g, (x, z) =>
      (z < 1.5 ? 14 : 0) + df.extra(x, z) + (x < -20 && z > 2.5 ? 4 : 0));
    this.stats = {
      top, peak,
      cmp: { edge, push, blind: df.blindPct, hidden, sos: Math.round(far), stair },
      nums: [
        { label: '边缘 1 m 内人数', value: edge, unit: '人', warn: edge > 15 },
        { label: '推落暴露', value: push, unit: '人', warn: push > 0 },
        { label: '监控盲区', value: df.blindPct, unit: '%', warn: df.blindPct > 5 },
        { label: '盲区滞留人数', value: hidden, unit: '人', warn: hidden > 0 },
        { label: '最远应急点', value: `${Math.round(far)} m/${Math.round(reachSeconds(far))} s`, warn: far > 30 },
        { label: '端部楼梯聚集', value: stair, unit: '人', warn: stair > 35 },
        { label: '站台最高密度', value: peak.toFixed(1), unit: '人/㎡', warn: peak > 4 },
        { label: '距下次进站', value: Math.round(90 - (this.t % 90)), unit: 's' },
      ],
    };
  }
}

RetrofitSim.prototype.info = function (x, z) {
  const door = Math.min(...this.doors.map((q) => Math.abs(q - x)));
  return [
    { label: '距站台边缘', value: z.toFixed(2), unit: 'm' },
    { label: '距端部楼梯', value: Math.hypot(x + 25, z - 4.2).toFixed(1), unit: 'm' },
    { label: '距最近车门', value: door.toFixed(1), unit: 'm' },
    ...defenseInfo(this.defense, x, z),
  ];
};

export default RetrofitSim;
