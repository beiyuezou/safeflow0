/* 换乘通道 · L 形 90° 转弯 + 隔栏 + 双通道 */
import React from 'react';
import { Box } from '../models.jsx';

/* ================= 7. 换乘通道 ================= */
function CorridorArm({ W, barrier }) {
  const TURN = 110, legB = 40 + W / 2;
  return (
    <group>
      <Box p={[55, -0.14, 0]} s={[110, 0.28, W]} c="#6b7a8e" rough={0.9} />
      <Box p={[TURN, -0.14, (40 - W / 2) / 2]} s={[W, 0.28, legB]} c="#6b7a8e" rough={0.9} />
      {/* 墙 */}
      <Box p={[57, 1.3, -W / 2]} s={[114 + W / 2, 2.6, 0.14]} c="#3f4a58" rough={0.9} />
      <Box p={[(110 - W / 2) / 2, 1.3, W / 2]} s={[110 - W / 2, 2.6, 0.14]} c="#3f4a58" rough={0.9} />
      <Box p={[TURN + W / 2, 1.3, (40 - W / 2) / 2]} s={[0.14, 2.6, legB]} c="#3f4a58" rough={0.9} />
      <Box p={[TURN - W / 2, 1.3, (40 + W / 2) / 2]} s={[0.14, 2.6, 40 - W / 2]} c="#3f4a58" rough={0.9} />
      {/* 墙裙 */}
      <Box p={[55, 0.5, -W / 2 + 0.08]} s={[110, 1, 0.03]} c="#5a6779" />
      <Box p={[55, 0.5, W / 2 - 0.08]} s={[110, 1, 0.03]} c="#5a6779" />
      {/* 隔栏 */}
      {barrier && (
        <>
          <Box p={[55, 0.55, 0]} s={[110, 1.1, 0.07]} c="#a7b4c4" metal={0.6} />
          <Box p={[TURN, 0.55, 20]} s={[0.07, 1.1, 40]} c="#a7b4c4" metal={0.6} />
        </>
      )}
      {/* 转弯警示条 */}
      <Box p={[TURN, 0.02, 0]} s={[W + 1, 0.02, W + 1]} c="#f59e0b" o={0.28} />
      <Box p={[TURN, 0.02, 40]} s={[W + 1, 0.02, 1.4]} c="#38bdf8" o={0.3} />
      {/* 墙面导向灯 */}
      {[0, 30, 60, 90, 105].map((x) => <Box key={x} p={[x, 2.2, -W / 2 + 0.1]} s={[2.4, 0.16, 0.05]} c="#8ef0b8" emit="#6ee0a0" />)}
    </group>
  );
}

export function CorridorView({ ui }) {
  const W = ui.width, k = W + 4;
  return (
    <group>
      <CorridorArm W={W} barrier={ui.mode === 'barrier'} />
      {ui.second && <group position={[-k, 0, -k]}><CorridorArm W={W} barrier={ui.mode === 'barrier'} /></group>}
    </group>
  );
}
