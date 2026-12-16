export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* 1 m × 1 m 密度网格 */
export class Grid {
  constructor(x0, x1, z0, z1) {
    this.ox = Math.floor(x0); this.oz = Math.floor(z0);
    this.nx = Math.max(1, Math.ceil(x1 - this.ox));
    this.nz = Math.max(1, Math.ceil(z1 - this.oz));
    this.f = new Float32Array(this.nx * this.nz);
    this.valid = new Uint8Array(this.nx * this.nz).fill(1);
  }
  clear() { this.f.fill(0); }
  hit(x, z) {
    const ix = clamp(Math.floor(x - this.ox), 0, this.nx - 1);
    const iz = clamp(Math.floor(z - this.oz), 0, this.nz - 1);
    const k = ix * this.nz + iz;
    this.f[k] += 1;
    return k;
  }
  cell(x, z) {
    const ix = clamp(Math.floor(x - this.ox), 0, this.nx - 1);
    const iz = clamp(Math.floor(z - this.oz), 0, this.nz - 1);
    return { ix, iz, k: ix * this.nz + iz, cx: this.ox + ix + 0.5, cz: this.oz + iz + 0.5 };
  }
  density(x, z) { return this.f[this.cell(x, z).k]; }
}

export const DC = ['#22c55e', '#eab308', '#f97316', '#ef4444'];
export function densityColor(c) {
  if (c < 2) return DC[0];
  if (c < 4) return DC[1];
  if (c < 8) return DC[2];
  return DC[3];
}
export function riskScore(d, extra = 0) {
  return Math.min(99, Math.round(Math.min(78, (d / 8) * 64) + extra));
}
export function topCell(grid, extraFn) {
  let best = { x: 0, z: 0, count: 0, risk: 0 };
  for (let ix = 0; ix < grid.nx; ix++) {
    for (let iz = 0; iz < grid.nz; iz++) {
      const k = ix * grid.nz + iz;
      if (!grid.valid[k]) continue;
      const d = grid.f[k];
      if (d < 0.5) continue;
      const x = grid.ox + ix + 0.5, z = grid.oz + iz + 0.5;
      const risk = riskScore(d, extraFn ? extraFn(x, z, d) : 0);
      if (risk > best.risk) best = { x, z, count: d, risk };
    }
  }
  return best;
}
export function moveTo(a, tx, tz, dt, sp, eps = 0.08) {
  const dx = tx - a.x, dz = tz - a.z;
  const d = Math.hypot(dx, dz);
  if (d < eps) { a.x = tx; a.z = tz; return true; }
  const v = Math.min(d, sp * dt);
  a.x += (dx / d) * v;
  a.z += (dz / d) * v;
  a.dir = Math.atan2(dx, dz);
  return d - v < eps;
}

/* 轻量分离：避免胶囊体互相穿插、把 1 ㎡ 挤到不合理的十几人 */
export function separate(agents, dt, minD = 0.62) {
  const cs = 1.5, bs = new Map();
  const k = (a) => Math.floor(a.x / cs) * 1000 + Math.floor(a.z / cs);
  for (const a of agents) {
    const key = k(a);
    let arr = bs.get(key); if (!arr) bs.set(key, (arr = []));
    arr.push(a);
  }
  const step = Math.min(0.22, dt * 3.2);
  for (const a of agents) {
    const cx = Math.floor(a.x / cs), cz = Math.floor(a.z / cs);
    for (let dx = 0; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        const arr = bs.get((cx + dx) * 1000 + (cz + dz));
        if (!arr) continue;
        for (const b of arr) {
          if (b === a) continue;
          if (b.x < a.x || (b.x === a.x && b.z <= a.z)) continue;
          const ddx = b.x - a.x, ddz = b.z - a.z;
          const d = Math.hypot(ddx, ddz);
          if (d >= minD || d < 1e-4) continue;
          const push = Math.min(step, (minD - d) * 0.5);
          const ux = ddx / d, uz = ddz / d;
          a.x -= ux * push; a.z -= uz * push;
          b.x += ux * push; b.z += uz * push;
        }
      }
  }
}
