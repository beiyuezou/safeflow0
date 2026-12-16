/* 站台等车 · 80 m 站台 + 屏蔽门 + 轨道 */
import React from 'react';
import { Box, Column, PSD, PlatformFloor, Rail } from '../models.jsx';

/* ================= 1. 站台等车 ================= */
export function WaitView({ ui }) {
  const h = ui.screen === 'half' ? 1.5 : 2.6;
  return (
    <group>
      <PlatformFloor z={4} len={84} w={8} band={0.6} />
      <Box p={[0, -0.62, -2.3]} s={[84, 0.4, 4.6]} c="#39414d" rough={0.95} />
      <Rail z={-1.2} /><Rail z={-3.4} />
      {ui.screen !== 'none' && <PSD x0={-40} x1={40} z={0.06} h={h} />}
      {ui.screen === 'none' && <Box p={[0, 0.02, 0.1]} s={[80, 0.04, 0.12]} c="#e8c14a" />}
      {ui.guide && [-25, -15, -5, 5, 15, 25].map((d) => (
        <group key={d}>
          <Box p={[d, 0.02, 2.6]} s={[0.06, 0.02, 2.2]} c="#e8c14a" />
          <Box p={[d - 1.15, 0.02, 2.6]} s={[0.05, 0.02, 2.2]} c="#e8c14a" />
          <Box p={[d + 1.15, 0.02, 2.6]} s={[0.05, 0.02, 2.2]} c="#e8c14a" />
        </group>
      ))}
      {[-34, -14, 14, 34].map((x) => <Column key={x} p={[x, 0, 3.2]} h={3.1} r={0.2} label={false} />)}
      
    </group>
  );
}
