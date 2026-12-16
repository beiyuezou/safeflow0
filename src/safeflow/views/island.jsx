/* 岛式站台 · 双侧轨道 + 警戒带 + 立柱 */
import React from 'react';
import { Box, Column, PSD, PlatformFloor, Rail, Stairs, TrainCar } from '../models.jsx';

/* ================= 3. 岛式站台 ================= */
export function IslandView({ ui }) {
  const W = ui.width, half = W / 2;
  const h = ui.screen === 'half' ? 1.5 : ui.screen === 'full' ? 2.6 : 0;
  return (
    <group>
      <PlatformFloor z={0} len={120} w={W} band={0.6} tile="#5d6a7c" />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box p={[0, -0.6, s * (half + 1.9)]} s={[120, 0.45, 3.6]} c="#39414d" rough={0.95} />
          <Rail z={s * (half + 1.1)} len={120} /><Rail z={s * (half + 2.7)} len={120} />
          {h > 0 && <PSD x0={-58} x1={58} z={s * (half + 0.06)} h={h} />}
        </group>
      ))}
      {/* 轨道侧静态列车（对侧） */}
      <TrainCar p={[-8, -0.45, -(half + 1.9)]} len={96} w={2.9} side={-1} doors={16} doorW={1.4} color="#eef3f8" />
      {/* 楼梯口 */}
      {[-20, 20].map((x) => (
        <group key={x}>
          <Box p={[x, 0.03, 0]} s={[8, 0.06, 4]} c="#3d4757" />
          <Stairs x={x - 7} y0={-0.02} y1={-3.4} z={0} width={4} run={7} n={12} rail={false} />
        </group>
      ))}
      {/* 立柱 */}
      {ui.columns && [-48, -32, 32, 48].map((x) => <Column key={x} p={[x, 0, 0]} h={3.4} r={0.3} />)}
      
    </group>
  );
}
