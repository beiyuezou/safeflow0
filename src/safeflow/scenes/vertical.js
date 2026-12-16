/* 场景 5 · 站厅 ↔ 站台垂直交通
   左 1 部上行扶梯 + 中 1 部下行扶梯 + 右 2.4 m 楼梯，高差 6 m，梯口前方是站台。
   参数：出口缓冲区 3|6|10 m、扶梯方向、5% 行李/婴儿车、紧急停梯。
   单位：米 / 秒 / 人 · 网格见 engine.js 的 Grid */

import { Grid, mulberry32, topCell, separate } from '../engine.js';
import { warmUp } from './_warmup.js';
/* ------------------------------------------------------------ */

/* ================= 5. 垂直交通 ================= */
class VerticalSim {
  constructor(flow, p) {
    this.flow = flow; this.p = p;
    const r = this.rnd = mulberry32(505);
    this.grid = new Grid(-8, 26, -8, 8);
    this.agents = [];
    this.t = 0; this.acc = 0; this.stopped = false;
    this.buffer = p.buffer;
    warmUp(this, 12);
    this.measure();
  }
  step(dt) {
    this.t += dt;
    const p = this.p;
    this.acc += dt * (this.flow === 'peak' ? 2.6 : 1.0);
    while (this.acc > 1) {
      this.acc -= 1;
      const r = this.rnd;
      const lane = r() < 0.36 ? -2.6 : r() < 0.7 ? 0.2 : 3.2;
      const up = lane < 2;
      this.agents.push({
        x: -1.2, y: -6, z: lane, lane, up: p.dir === 'rev' ? !up : up,
        h: 1.62, r: p.lug ? 0.26 : 0.2, sw: r() * 6.28, lug: p.lug && r() < 0.05, t0: this.t,
      });
    }
    for (const a of this.agents) {
      a.sw += dt * 3;
      if (this.stopped && a.lane < 2) continue;                 // 急停：扶梯上的人卡住
      const speed = (a.lug ? 0.55 : 0.8) * (a.up ? 1 : 1);
      a.x += dt * speed * 1.6;
      if (a.x > 9.6) {
        // 出口缓冲区：缓冲越长，人越能散开
        const ev = 0.18 + 0.075 * this.buffer;
        a.x += dt * (a.lug ? ev * 0.55 : ev);
        a.y = 0;
      } else {
        a.y = -6 + ((a.x + 1.2) / 10.8) * 6;
      }
      if (a.x > 22) a.gone = true;
    }
    this.agents = this.agents.filter((a) => !a.gone);
    separate(this.agents, dt);
    this.measure();
  }
  measure() {
    const g = this.grid; g.clear();
    let pile = 0, onEsc = 0;
    for (const a of this.agents) {
      g.hit(a.x, a.z);
      if (a.x > 9.6 && a.x < 9.6 + this.buffer + 1) pile++;
      if (a.x < 9.6) onEsc++;
    }
    let peak = 0;
    for (let i = 0; i < g.f.length; i++) peak = Math.max(peak, g.f[i]);
    const top = topCell(g, (x) => (x > 9 && x < 13 ? 10 : 0));
    const wrong = Math.round((this.p.dir === 'rev' ? 22 : 4) * (this.flow === 'peak' ? 1.3 : 0.7));
    const trip = Math.round(21 - this.p.buffer * 1.4 + (this.p.lug ? 4 : 0) + (this.stopped ? 12 : 0));
    this.stats = {
      top, peak,
      cmp: { peak, pile: +(pile / ((this.buffer + 1) * 4)).toFixed(2), wrong, trip },
      nums: [
        { label: '梯口积压人数', value: pile, warn: pile > 12 },
        { label: '梯上人数', value: onEsc, unit: '人' },
        { label: '逆行 / 冲突', value: wrong, unit: '次/分', warn: wrong > 12 },
        { label: '平均通行时间', value: trip, unit: 's', warn: trip > 24 },
        { label: '扶梯状态', value: this.stopped ? '急停' : '运行中' },
      ],
    };
  }
}

VerticalSim.prototype.info = function (x, z) {
  return [
    { label: '距梯口', value: Math.max(0, x - 9.6).toFixed(1), unit: 'm' },
    { label: '位置', value: x < 9.6 ? '扶梯或楼梯上' : '站台缓冲区' },
    { label: '出口缓冲', value: this.buffer, unit: 'm' },
  ];
};

export default VerticalSim;
