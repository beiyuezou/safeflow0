/* 空间防卫评估 —— 站台类场景共用的纯函数。
   三件事：应急点可达性、立柱造成的监控视线盲区、推落暴露。
   单位：米 / 秒。全部是几何推算出的模拟值，不是实测数据。 */

export const WALK_SPEED = 1.2;   // 人群中步行去求助的速度 m/s
export const PUSH_REACH = 1.5;   // 距无防护边缘 1.5 m 内，一次推搡即可跌落轨道

/* 应急点（SOS 呼叫 + AED）沿站台布置：spacing 为 0 时只在两端各一处 */
export function sosPoints(x0, x1, spacing, z = 0) {
  if (!spacing) return [{ x: x0 + 2, z }, { x: x1 - 2, z }];
  const out = [];
  for (let x = x0 + spacing / 2; x < x1; x += spacing) out.push({ x, z });
  return out;
}

export function nearestDist(x, z, pts) {
  let best = Infinity;
  for (const p of pts) best = Math.min(best, Math.hypot(p.x - x, p.z - z));
  return best;
}

export const reachSeconds = (dist) => dist / WALK_SPEED;

/* 线段 a→b 是否被圆柱 c 挡住 */
function blocked(ax, az, bx, bz, c) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  if (l2 < 1e-9) return false;
  const t = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.z - az) * dz) / l2));
  const px = ax + dx * t - c.x, pz = az + dz * t - c.z;
  return px * px + pz * pz < c.r * c.r;
}

/* 所有监控点都被立柱挡住，这个位置才算盲区 */
export function isBlind(x, z, cams, cols) {
  if (!cols.length || !cams.length) return false;
  return cams.every((cam) => cols.some((c) => blocked(cam.x, cam.z, x, z, c)));
}

/* 逐格算盲区；inside(x, z) 限定只统计站台地面 */
export function blindMap(grid, cams, cols, inside) {
  const mask = new Uint8Array(grid.nx * grid.nz);
  const cells = [];
  let total = 0;
  for (let ix = 0; ix < grid.nx; ix++) {
    for (let iz = 0; iz < grid.nz; iz++) {
      const x = grid.ox + ix + 0.5, z = grid.oz + iz + 0.5;
      if (inside && !inside(x, z)) continue;
      total++;
      if (isBlind(x, z, cams, cols)) { mask[ix * grid.nz + iz] = 1; cells.push({ x, z }); }
    }
  }
  return { mask, cells, total, pct: total ? Math.round((cells.length / total) * 100) : 0 };
}

/* 边缘防护的名称；绳索门落下时与屏蔽门同样计为阻隔（绳索间隙与抗冲击强度未建模，属假设） */
export const barrierName = (screen) => (screen === 'none' || !screen ? null : screen === 'rope' ? '绳索门' : '屏蔽门');

/* 推落暴露：没有屏蔽门或绳索门，且站在推搡可及的边缘范围内 */
export function pushExposed(edgeDist, screen) {
  return screen === 'none' && edgeDist < PUSH_REACH;
}

/* 叠加到格子风险分上的空间防卫加分 */
export function defenseExtra({ exposed, blind, sosDist }) {
  return (exposed ? 12 : 0) + (blind ? 8 : 0) + (sosDist > 30 ? 6 : sosDist > 15 ? 3 : 0);
}

/* 给场景用的打包：建好之后按位置查询 */
export function buildDefense({ grid, screen, sos, cams, cols, mirror, inside, edgeDist }) {
  const map = blindMap(grid, cams, mirror ? [] : cols, inside);
  const at = (x, z) => {
    const sosDist = nearestDist(x, z, sos);
    return {
      sosDist,
      blind: !!map.mask[grid.cell(x, z).k],
      exposed: pushExposed(edgeDist(x, z), screen),
    };
  };
  return { screen, sos, cams, cols, mirror: !!mirror, blindCells: map.cells, blindPct: map.pct, at, extra: (x, z) => defenseExtra(at(x, z)) };
}

export function defenseInfo(d, x, z) {
  const q = d.at(x, z);
  return [
    { label: '推落防护', value: d.screen === 'none' ? (q.exposed ? '无阻隔 · 一推即落轨' : '无屏蔽门 · 离边缘尚远') : `${barrierName(d.screen)}阻隔` },
    { label: '监控视线', value: q.blind ? '被立柱遮挡 · 盲区' : '可见' },
    { label: '最近应急点', value: `${q.sosDist.toFixed(0)} m · 约 ${Math.round(reachSeconds(q.sosDist))} s` },
  ];
}
