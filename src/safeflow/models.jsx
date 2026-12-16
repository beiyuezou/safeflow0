import React, { useMemo } from 'react';
import * as THREE from 'three';

/* ---------------- 基础 ---------------- */
export const Box = ({ p = [0, 0, 0], s = [1, 1, 1], c = '#8b98a9', rough = 0.7, metal = 0.15, rot, o, emit }) => (
  <mesh position={p} rotation={rot}>
    <boxGeometry args={s} />
    <meshStandardMaterial
      color={c} roughness={rough} metalness={metal}
      transparent={o !== undefined} opacity={o === undefined ? 1 : o}
      emissive={emit || '#000000'} emissiveIntensity={emit ? 1.1 : 0}
    />
  </mesh>
);

export const Cyl = ({ p = [0, 0, 0], r = 0.1, h = 1, c = '#9aa6b6', rot, seg = 16, rough = 0.6, metal = 0.2, o }) => (
  <mesh position={p} rotation={rot}>
    <cylinderGeometry args={[r, r, h, seg]} />
    <meshStandardMaterial color={c} roughness={rough} metalness={metal}
      transparent={o !== undefined} opacity={o === undefined ? 1 : o} />
  </mesh>
);

export const GLASS = { c: '#a8d8ef', rough: 0.15, metal: 0.4 };

/* ---------------- 闸机（摆闸） ---------------- */
export function Gate({ p = [0, 0, 0], rotY = 0, open = 0, accent = '#38d47a', label = '进站' }) {
  const w = 0.24, L = 1.5, H = 1.02;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {/* 底座 */}
      <Box p={[0, 0.04, 0]} s={[L + 0.1, 0.08, w + 0.08]} c="#232c38" rough={0.9} />
      {/* 机身 */}
      <Box p={[0, H / 2, 0]} s={[L, H, w]} c="#cfd8e4" rough={0.45} metal={0.3} />
      {/* 斜面顶盖 */}
      <Box p={[0, H + 0.04, 0]} s={[L - 0.06, 0.1, w + 0.06]} c="#e7edf4" rough={0.35} metal={0.35} rot={[0, 0, 0]} />
      {/* 顶灯带 */}
      <Box p={[0, H + 0.1, 0]} s={[L - 0.5, 0.03, 0.06]} c={accent} emit={accent} />
      {/* 刷卡区 */}
      <Box p={[L / 2 - 0.18, 0.82, w / 2 + 0.005]} s={[0.22, 0.28, 0.02]} c="#39424f" rough={0.4} />
      <Box p={[L / 2 - 0.18, 0.9, w / 2 + 0.018]} s={[0.1, 0.06, 0.01]} c="#7ef0b4" emit="#5ef0a0" />
      {/* 小屏 */}
      <Box p={[-L / 2 + 0.2, 0.86, w / 2 + 0.005]} s={[0.2, 0.14, 0.02]} c="#16202c" />
      {/* 两片门扇 */}
      {[1, -1].map((s, i) => (
        <group key={i} rotation={[0, s * open * 1.15, 0]} position={[s * 0.62, 0, 0]}>
          <Box p={[s * 0.28, 0.62, 0]} s={[0.56, 0.72, 0.035]} c={GLASS.c} rough={GLASS.rough} metal={GLASS.metal} o={0.42} />
          <Box p={[s * 0.56, 0.62, 0]} s={[0.03, 0.72, 0.05]} c="#2d3743" />
        </group>
      ))}
      {/* 通行指示 */}
      <Box p={[0, 1.16, 0]} s={[0.34, 0.1, 0.34]} c="#1d2530" />
      <Box p={[0, 1.215, 0]} s={[0.26, 0.02, 0.26]} c={accent} emit={accent} />
      {label && <></>}
    </group>
  );
}

/* ---------------- 扶梯 ---------------- */
export function Escalator({ from = [0, 0], to = [10, 6], z = 0, width = 1.0, dir = 1 }) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const L = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);
  const stepN = Math.max(4, Math.round(L / 0.4));
  const mx = (from[0] + to[0]) / 2, my = (from[1] + to[1]) / 2;
  return (
    <group position={[mx, my, z]} rotation={[0, 0, ang]}>
      {/* 桁架 */}
      <Box p={[0, -0.38, 0]} s={[L, 0.55, width + 0.34]} c="#4b5666" rough={0.8} metal={0.4} />
      <Box p={[0, -0.12, 0]} s={[L, 0.12, width + 0.12]} c="#6d7889" rough={0.7} metal={0.35} />
      {/* 梯级 */}
      {Array.from({ length: stepN }).map((_, i) => {
        const x = -L / 2 + (i + 0.5) * (L / stepN);
        return (
          <Box key={i} p={[x, 0.02, 0]} s={[L / stepN - 0.03, 0.06, width - 0.06]} c="#8d99a8" rough={0.8} metal={0.25} />
        );
      })}
      {/* 梯级黄边 */}
      <Box p={[0, 0.055, 0]} s={[L - 0.1, 0.01, 0.06]} c="#f0c14b" />
      {/* 玻璃栏板 */}
      {[1, -1].map((s) => (
        <React.Fragment key={s}>
          <Box p={[0, 0.62, s * (width / 2 + 0.09)]} s={[L - 0.05, 0.95, 0.035]} c="#bfe4f5" rough={0.1} metal={0.2} o={0.3} />
          <Box p={[0, 1.13, s * (width / 2 + 0.09)]} s={[L, 0.1, 0.14]} c="#20262e" rough={0.55} />
          <Box p={[0, 0.1, s * (width / 2 + 0.09)]} s={[L, 0.22, 0.12]} c="#39424f" />
        </React.Fragment>
      ))}
      {/* 上下端梳齿板 */}
      <Box p={[-L / 2 + 0.35, 0.03, 0]} s={[0.7, 0.05, width - 0.05]} c="#f0c14b" rough={0.6} />
      <Box p={[L / 2 - 0.35, 0.03, 0]} s={[0.7, 0.05, width - 0.05]} c="#f0c14b" rough={0.6} />
    </group>
  );
}

/* ---------------- 楼梯 ---------------- */
export function Stairs({ x = 0, y0 = 0, y1 = 6, z = 0, width = 2.4, run = 10.8, n = 20, rail = true }) {
  const rise = (y1 - y0) / n, tread = run / n;
  const ang = Math.atan2(y1 - y0, run);
  const L = Math.hypot(run, y1 - y0);
  return (
    <group position={[x, y0, z]}>
      {Array.from({ length: n }).map((_, i) => (
        <group key={i}>
          <Box p={[0.15 + i * tread, rise * (i + 0.5), 0]} s={[tread + 0.04, rise, width]} c="#b8c3d1" rough={0.85} />
          <Box p={[0.15 + i * tread, rise * (i + 1) + 0.005, 0]} s={[tread * 0.28, 0.01, width]} c="#f0c14b" rough={0.7} />
        </group>
      ))}
      {rail && [1, -1].map((s) => (
        <group key={s}>
          <Box p={[run / 2 + 0.15, (y1 - y0) / 2 + 0.55, s * (width / 2 - 0.03)]} s={[L, 0.1, 0.1]} c="#2b3542" rot={[0, 0, ang]} />
          <Box p={[run / 2 + 0.15, (y1 - y0) / 2 + 1.0, s * (width / 2 - 0.03)]} s={[L, 0.08, 0.08]} c="#9aa6b6" metal={0.6} rot={[0, 0, ang]} />
          {[0.25, 0.62].map((k) => (
            <Cyl key={k} p={[run * k, (y1 - y0) * k + 0.5, s * (width / 2 - 0.03)]} r={0.035} h={1.05} c="#9aa6b6" metal={0.7} />
          ))}
        </group>
      ))}
    </group>
  );
}

/* ---------------- 屏蔽门 ---------------- */
export function PSD({ x0, x1, z, h = 1.5, y = 0, doorW = 1.6, pitch = 10 }) {
  const n = Math.max(1, Math.round((x1 - x0) / pitch));
  const items = [];
  for (let i = 0; i < n; i++) {
    const cx = x0 + pitch * (i + 0.5);
    items.push(
      <group key={i}>
        {/* 门扇玻璃（中间留 1.6 m 门洞开口） */}
        <Box p={[cx - doorW / 2 - 0.9, y + h / 2, z]} s={[1.8, h, 0.06]} c="#9fd3ea" rough={0.1} metal={0.5} o={0.3} />
        <Box p={[cx + doorW / 2 + 0.9, y + h / 2, z]} s={[1.8, h, 0.06]} c="#9fd3ea" rough={0.1} metal={0.5} o={0.3} />
        {/* 门框立柱 */}
        <Box p={[cx - doorW / 2, y + h / 2, z]} s={[0.09, h, 0.14]} c="#7f8b9c" metal={0.6} />
        <Box p={[cx + doorW / 2, y + h / 2, z]} s={[0.09, h, 0.14]} c="#7f8b9c" metal={0.6} />
        {/* 门楣 + 指示灯 */}
        <Box p={[cx, y + h + 0.06, z]} s={[3.9, 0.12, 0.16]} c="#8f9bab" metal={0.5} />
        <Box p={[cx, y + h - 0.06, z]} s={[doorW - 0.1, 0.05, 0.1]} c="#f0c14b" emit="#f0c14b" />
        {/* 地坎 */}
        <Box p={[cx, y + 0.02, z]} s={[3.9, 0.04, 0.3]} c="#5b6675" />
      </group>
    );
  }
  return <group>{items}</group>;
}

/* ---------------- 车厢 ---------------- */
export function TrainCar({ p = [0, 0, 0], len = 20, w = 3, h = 3.4, doors = 4, doorW = 1.4, side = -1, color = '#dfe6ee', stripe = '#2e86c1', rotY = 0 }) {
  const doorX = Array.from({ length: doors }).map((_, i) => -len / 2 + (len / doors) * (i + 0.5));
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {/* 车身 */}
      <Box p={[0, h / 2, 0]} s={[len, h, w]} c={color} rough={0.5} metal={0.3} />
      {/* 圆润车顶 */}
      <Cyl p={[0, h - 0.15, 0]} r={w / 2} h={len} c="#eef2f7" rot={[0, 0, Math.PI / 2]} seg={18} rough={0.45} />
      {/* 腰线 */}
      <Box p={[0, 1.28, 0]} s={[len + 0.02, 0.16, w + 0.02]} c={stripe} rough={0.5} />
      {/* 裙板 */}
      <Box p={[0, 0.34, 0]} s={[len, 0.66, w - 0.06]} c="#54606f" rough={0.8} />
      {/* 车窗 */}
      {[-1, 1].map((sz) => Array.from({ length: Math.floor(len / 2.6) }).map((_, i) => {
        const x = -len / 2 + 1.4 + i * 2.6;
        if (doorX.some((d) => Math.abs(d - x) < 1.5)) return null;
        return (
          <group key={sz + '' + i}>
            <Box p={[x, 1.95, sz * (w / 2 + 0.01)]} s={[1.6, 0.95, 0.05]} c="#12212e" rough={0.3} metal={0.2} />
            <Box p={[x, 1.95, sz * (w / 2 + 0.02)]} s={[1.45, 0.82, 0.02]} c="#3d5b70" rough={0.2} metal={0.1} emit="#1b3346" />
          </group>
        );
      }))}
      {/* 车门 */}
      {doorX.map((x, i) => (
        <group key={i}>
          <Box p={[x, 1.15, side * (w / 2 + 0.02)]} s={[doorW, 2.3, 0.06]} c="#1b2530" rough={0.5} />
          <Box p={[x - doorW / 4 - 0.02, 1.15, side * (w / 2 + 0.03)]} s={[doorW / 2 - 0.06, 2.24, 0.03]} c="#cfd8e4" rough={0.4} metal={0.3} />
          <Box p={[x + doorW / 4 + 0.02, 1.15, side * (w / 2 + 0.03)]} s={[doorW / 2 - 0.06, 2.24, 0.03]} c="#cfd8e4" rough={0.4} metal={0.3} />
          {/* 门灯 */}
          <Box p={[x, 2.44, side * (w / 2 + 0.04)]} s={[doorW, 0.08, 0.04]} c="#ef4444" emit="#ff5a5a" />
        </group>
      ))}
      {/* 转向架 */}
      {[-len / 2 + 2.6, len / 2 - 2.6].map((x) => (
        <group key={x}>
          <Box p={[x, 0.5, 0]} s={[2.2, 0.5, w - 0.5]} c="#2f3945" />
          {[-0.7, 0.7].map((z) => [-1, 1].map((s) => (
            <Cyl key={z + '' + s} p={[x + s * 0.8, 0.28, z]} r={0.28} h={0.14} c="#1d2630" rot={[Math.PI / 2, 0, 0]} />
          )))}
        </group>
      ))}
      {/* 车顶空调 */}
      <Box p={[0, h + 0.12, 0]} s={[3.2, 0.28, 2]} c="#c7d0dc" />
      {/* 受电弓简化 */}
      <Box p={[len / 2 - 3, h + 0.35, 0]} s={[2.4, 0.06, 0.06]} c="#7d8794" rot={[0, 0, 0.18]} />
    </group>
  );
}

/* ---------------- 防淹挡板 ---------------- */
export function FloodBarrier({ p = [0, 0, 0], w = 4, h = 0.8, rotY = 0 }) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Box p={[0, h / 2, 0]} s={[w, h, 0.08]} c="#c8d3e0" rough={0.55} metal={0.25} />
      <Box p={[0, h - 0.06, 0]} s={[w, 0.1, 0.12]} c="#8c99a9" metal={0.5} />
      <Box p={[0, 0.06, 0]} s={[w, 0.12, 0.14]} c="#20262e" rough={0.9} />
      {/* 斜撑 */}
      {[-w / 2 + 0.5, w / 2 - 0.5].map((x) => (
        <Box key={x} p={[x, h / 2 - 0.05, -0.35]} s={[0.07, h + 0.3, 0.07]} c="#9aa6b6" metal={0.6} rot={[0.55, 0, 0]} />
      ))}
      {/* 卡槽 */}
      {[-1, 1].map((s) => (
        <Box key={s} p={[s * (w / 2 + 0.06), h / 2, 0]} s={[0.12, h + 0.24, 0.2]} c="#7d8794" metal={0.7} />
      ))}
      {/* 水位线 */}
      <Box p={[0, 0.02, 0.06]} s={[w - 0.1, 0.02, 0.02]} c="#38bdf8" emit="#38bdf8" />
    </group>
  );
}

/* ---------------- 限流栏 ---------------- */
export function QueueRail({ p = [0, 0, 0], len = 2, rotY = 0, post = true }) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {post && (
        <>
          <Cyl p={[0, 0.5, 0]} r={0.045} h={1.0} c="#c3ccd8" metal={0.75} rough={0.3} />
          <Cyl p={[0, 0.03, 0]} r={0.17} h={0.06} c="#3b4553" metal={0.6} />
          <Cyl p={[0, 1.02, 0]} r={0.06} h={0.08} c="#8f9bab" metal={0.8} />
        </>
      )}
      {/* 红色伸缩带 */}
      <Box p={[len / 2, 0.92, 0]} s={[len, 0.06, 0.02]} c="#e23b3b" rough={0.6} />
      <Box p={[len / 2, 0.92, 0]} s={[len, 0.008, 0.024]} c="#ffd7d7" emit="#ff9b9b" />
    </group>
  );
}

/* ---------------- 缝隙补偿踏板 ---------------- */
export function GapFiller({ p = [0, 0, 0], w = 1.4, len = 0.5, rotY = 0 }) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Box p={[0, 0.02, 0]} s={[w, 0.05, len]} c="#d8b25a" rough={0.8} metal={0.3} />
      <Box p={[0, 0.05, -len / 2 + 0.02]} s={[w, 0.03, 0.06]} c="#f0c14b" emit="#f0c14b" />
      {Array.from({ length: 6 }).map((_, i) => (
        <Box key={i} p={[-w / 2 + 0.14 + i * (w - 0.28) / 5, 0.055, 0]} s={[0.05, 0.02, len - 0.06]} c="#9c7c34" />
      ))}
    </group>
  );
}

/* ---------------- 成交柱 ---------------- */
export function Column({ p = [0, 0, 0], h = 3.2, r = 0.26, label = true }) {
  return (
    <group position={p}>
      <Cyl p={[0, 0.04, 0]} r={r + 0.16} h={0.08} c="#4b5666" metal={0.4} />
      <Cyl p={[0, h / 2, 0]} r={r} h={h} c="#c6cfdb" rough={0.45} metal={0.3} seg={20} />
      {[0.5, 1.5, 2.5].map((y) => (
        <Cyl key={y} p={[0, y, 0]} r={r + 0.012} h={0.06} c="#98a4b3" metal={0.6} />
      ))}
      {label && (
        <group>
          <Box p={[0, h - 0.6, 0]} s={[0.02, 0.5, 0.62]} c="#1f7a45" emit="#1f7a45" />
          <Box p={[0, h - 0.6, 0]} s={[0.03, 0.42, 0.54]} c="#eafaf1" />
        </group>
      )}
    </group>
  );
}

/* ---------------- 疏散平台 ---------------- */
export function EvacPlatform({ len = 800, z = -3.4, w = 1.6, h = 1.2 }) {
  return (
    <group>
      <Box p={[0, h / 2, z]} s={[len, h, w]} c="#6d7a8c" rough={0.85} />
      <Box p={[0, h + 0.03, z]} s={[len, 0.06, w]} c="#8896a8" rough={0.8} />
      <Box p={[0, h + 0.07, z + w / 2 - 0.1]} s={[len, 0.02, 0.16]} c="#f0c14b" emit="#f0c14b" />
      {Array.from({ length: Math.floor(len / 12) }).map((_, i) => (
        <Cyl key={i} p={[-len / 2 + 6 + i * 12, 0.6, z]} r={0.09} h={1.2} c="#59636f" />
      ))}
    </group>
  );
}

/* ---------------- 婴儿车 / 行李箱 ---------------- */
export function Stroller({ p = [0, 0, 0], rotY = 0 }) {
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Box p={[0, 0.42, 0]} s={[0.5, 0.34, 0.72]} c="#3d4a5c" rough={0.8} />
      <mesh position={[0, 0.72, 0.06]}>
        <sphereGeometry args={[0.3, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#e2725b" roughness={0.7} />
      </mesh>
      <Cyl p={[0, 0.62, -0.36]} r={0.02} h={0.5} c="#b9c3cf" metal={0.7} rot={[0, 0, Math.PI / 2]} />
      {[[-0.22, 0.3], [0.22, 0.3], [-0.22, -0.3], [0.22, -0.3]].map((q, i) => (
        <Cyl key={i} p={[q[0], 0.14, q[1]]} r={0.14} h={0.05} c="#1d2630" rot={[0, 0, Math.PI / 2]} />
      ))}
    </group>
  );
}

export function Luggage({ p = [0, 0, 0], rotY = 0, big = false }) {
  const s = big ? 1.15 : 0.9;
  return (
    <group position={p} rotation={[0, rotY, 0]} scale={[s, s, s]}>
      <Box p={[0, 0.32, 0]} s={[0.44, 0.62, 0.26]} c="#2f6f8f" rough={0.6} />
      <Box p={[0, 0.32, 0.135]} s={[0.4, 0.5, 0.01]} c="#3c88ab" rough={0.5} />
      <Box p={[0, 0.66, 0]} s={[0.44, 0.03, 0.26]} c="#1d2630" />
      <Box p={[0, 0.72, 0]} s={[0.06, 0.1, 0.03]} c="#b9c3cf" metal={0.7} />
      {[-0.13, 0.13].map((z) => [-0.16, 0.16].map((x) => (
        <Cyl key={x + '' + z} p={[x, 0.04, z]} r={0.04} h={0.03} c="#1d2630" rot={[0, 0, Math.PI / 2]} />
      )))}
    </group>
  );
}

/* ---------------- 站台地面 ---------------- */
/* 轨道：一根钢轨 + 每 2.2 m 一个扣件；z 是轨道中心线 */
export const Rail = ({ z, len = 84, x = 0 }) => (
  <group>
    <Box p={[x, -0.1, z]} s={[len, 0.14, 0.14]} c="#8a9099" rough={0.5} metal={0.8} />
    {Array.from({ length: Math.floor(len / 2.2) }).map((_, i) => (
      <Box key={i} p={[x - len / 2 + 1 + i * 2.2, -0.24, z]} s={[0.2, 0.16, 0.5]} c="#4a5462" />
    ))}
  </group>
);

export function PlatformFloor({ x = 0, z = 0, len = 80, w = 8, y = 0, band = 0.6, tile = '#5d6a7c' }) {
  const nm = Math.floor(len / 2);
  return (
    <group position={[x, y, z]}>
      <Box p={[0, -0.2, 0]} s={[len, 0.4, w]} c={tile} rough={0.9} />
      {/* 地砖缝 */}
      {Array.from({ length: nm }).map((_, i) => (
        <Box key={i} p={[-len / 2 + 1 + i * 2, 0.005, 0]} s={[0.02, 0.01, w]} c="#67748a" />
      ))}
      {band > 0 && <Box p={[0, 0.012, -w / 2 + band / 2]} s={[len, 0.02, band]} c="#e8c14a" rough={0.8} />}
      {band > 0 && <Box p={[0, 0.012, w / 2 - band / 2]} s={[len, 0.02, band]} c="#e8c14a" rough={0.8} />}
    </group>
  );
}
