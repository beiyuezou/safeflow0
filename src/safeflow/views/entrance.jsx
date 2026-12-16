/* 出入口 · 街面 / 0.3 m 路缘 / 20 级台阶 / 中央扶手 / 积水 */
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Box, FloodBarrier, QueueRail } from '../models.jsx';

/* ================= 4. 出入口 ================= */
export function EntranceView({ ui, simRef }) {
  const W = ui.width;
  const waterRef = useRef();
  useFrame(() => {
    const s = simRef.current;
    if (!waterRef.current || !s) return;
    const hh = Math.max(0.002, s.water / 100);
    waterRef.current.visible = s.water > 0.5;
    waterRef.current.position.y = -3.48 + hh / 2;
    waterRef.current.scale.y = hh;
  });
  const stepN = 20, rise = 3.2 / stepN, tread = 8.7 / stepN;   // 0.16 m 踢面 / 0.435 m 踏面
  const stairTop = 1.4;
  return (
    <group>
      {/* 街面：比口部高 0.3 m */}
      <Box p={[0, -0.15, -5.4]} s={[18, 0.3, 11.2]} c="#4c5461" rough={0.95} />
      <Box p={[0, 0.005, -5.4]} s={[18, 0.01, 11.2]} c="#5b6470" />
      {[-14, -9, 9, 14].map((x) => <Box key={x} p={[x, 0.9, -7]} s={[0.3, 1.8, 0.3]} c="#8f9bab" metal={0.6} />)}
      {/* 口部平台：低街面 0.3 m，1.2 m 进深 */}
      <Box p={[0, -0.45, 0.8]} s={[W + 0.8, 0.3, 1.2]} c="#7e8b9d" />
      <Box p={[0, -0.15, 0.21]} s={[W + 0.8, 0.3, 0.08]} c="#8b97a6" />
      {/* 路缘黄黑警示条 + 街面铺装分缝 */}
      <Box p={[0, 0.012, 0.12]} s={[W + 0.8, 0.02, 0.14]} c="#e2b23c" rough={0.7} />
      {[-2.6, -5.0, -7.4].map((z) => <Box key={z} p={[0, 0.012, z]} s={[18, 0.01, 0.05]} c="#4a525f" />)}
      {/* 出入口导向牌 */}
      <Box p={[W / 2 + 1.5, 1.05, -0.9]} s={[0.09, 2.1, 0.09]} c="#8f9bab" metal={0.6} />
      <Box p={[W / 2 + 1.5, 1.62, -0.9]} s={[0.06, 0.62, 0.86]} c="#1d6fb8" rough={0.5} />
      {/* 台阶两侧挡墙（坑深 3.5 m） */}
      {[-1, 1].map((sg) => (
        <group key={sg}>
          <Box p={[sg * (W / 2 + 0.14), -1.5, 5.15]} s={[0.28, 4.2, 9.9]} c="#4e5866" rough={0.9} />
          <Box p={[sg * (W / 2 + 0.14), 0.05, 5.15]} s={[0.2, 1.1, 9.9]} c="#5c6675" rough={0.9} />
          <Box p={[sg * (W / 2 + 0.14), 1.12, 5.15]} s={[0.14, 0.08, 9.9]} c="#9aa7b8" metal={0.6} />
          <Box p={[sg * (W / 2 + 0.14), -1.5, 12.15]} s={[0.28, 4.2, 4.1]} c="#414a56" rough={0.9} />
        </group>
      ))}
      {/* 台阶中央扶手：把进、出两股人流分开 */}
      {(() => {
        const ang = Math.atan2(3.2, 8.7), len = Math.hypot(8.7, 3.2);
        return (
          <group>
            <Box p={[0, -1.05, 5.75]} s={[0.06, 0.06, len]} c="#c9d3df" metal={0.7} rot={[ang, 0, 0]} />
            {[1.8, 3.7, 5.6, 7.5, 9.4].map((z) => (
              <Box key={z} p={[0, -0.3 - Math.min(1, (z - 1.4) / 8.7) * 3.2 + 0.52, z]} s={[0.05, 1.04, 0.05]} c="#b6c1ce" metal={0.6} />
            ))}
          </group>
        );
      })()}
      {/* 20 级台阶：每级 0.16 m */}
      {Array.from({ length: stepN }).map((_, i) => {
        const top = -0.3 - rise * (i + 1);
        return (
          <group key={i}>
            <Box p={[0, top - rise / 2, stairTop + tread * (i + 0.5)]} s={[W, rise, tread + 0.02]} c="#b9c4d2" rough={0.9} />
            <Box p={[0, top + 0.008, stairTop + tread * (i + 0.85)]} s={[W, 0.02, 0.08]} c="#e8c14a" rough={0.7} />
          </group>
        );
      })}
      {/* 底部通道 */}
      <Box p={[0, -3.65, 12.15]} s={[W + 3, 0.3, 4.1]} c="#7b8899" rough={0.9} />
      <Box p={[0, -1.9, 14.16]} s={[W + 3, 3.2, 0.24]} c="#2c343e" rough={0.95} />
      {/* 挡板立在口部，挡住街面倒灌 */}
      {ui.flood && <FloodBarrier p={[0, -0.3, 0.42]} w={W + 0.6} h={0.8} />}
      {/* 限流栏：1.6 m 排队口，只约束进站 */}
      {ui.rail && [-0.8, 0.8].map((x, i) => (
        <QueueRail key={i} p={[x, 0, -2.3]} len={3.6} rotY={i ? Math.PI : 0} />
      ))}
      {/* 坑底积水 */}
      <mesh ref={waterRef} position={[0, -3.48, 11.9]}>
        <boxGeometry args={[W - 0.35, 1, 4.4]} />
        <meshStandardMaterial color="#2e86c1" transparent opacity={0.55} roughness={0.15} metalness={0.4} />
      </mesh>
    </group>
  );
}
