/* 上下车 · 站台 + 车厢剖视 + 缝隙/踏板 */
import React from 'react';
import { Box, Cyl, PSD, TrainCar, GapFiller, Column, PlatformFloor } from '../models.jsx';

/* ================= 2. 上下车 ================= */
export function BoardView({ ui }) {
  const curve = ui.shape === 'curve';
  const dGap = curve ? 0.25 : 0.07;
  return (
    <group>
      <PlatformFloor z={4} len={40} w={8} band={0.6} />
      <PSD x0={-19} x1={19} z={0.06} h={2.6} doorW={1.4} pitch={6} />
      <group rotation={[0, curve ? 0.012 : 0, 0]} position={[0, 0, 0]}>
        <TrainCar p={[0, 0, -1.65 - dGap]} len={24} w={3} side={1} doors={4} doorW={1.4} />
      </group>
      {[-9, -3, 3, 9].map((x) => (
        <group key={x}>
          {ui.pedal && <GapFiller p={[x, 0, -dGap - 0.1]} w={1.4} len={dGap + 0.5} />}
          {ui.marking && (
            <>
              <Box p={[x - 1.25, 0.012, 2.2]} s={[0.9, 0.02, 3.6]} c="#2e86c1" o={0.35} />
              <Box p={[x + 1.25, 0.012, 2.2]} s={[0.9, 0.02, 3.6]} c="#2e86c1" o={0.35} />
              <Box p={[x, 0.012, 1.2]} s={[1.4, 0.02, 0.12]} c="#e8c14a" />
            </>
          )}
          {ui.chime && <Cyl p={[x, 2.62, -0.3]} r={0.11} h={0.12} c="#ff5a5a" />}
        </group>
      ))}
      {[-16, 16].map((x) => <Column key={x} p={[x, 0, 4]} h={3.1} r={0.2} label={false} />)}
    </group>
  );
}
