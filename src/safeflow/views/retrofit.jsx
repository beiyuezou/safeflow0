/* 老旧站台改造 · 60 m 侧式站台 + 端部楼梯 + 四根立柱 */
import React from 'react';
import { Box, Column, PSD, PlatformFloor, QueueRail, Rail, Stairs } from '../models.jsx';

const DOORS = [-25, -15, -5, 5, 15, 25];

export function RetrofitView({ ui }) {
  const h = ui.screen === 'half' ? 1.5 : ui.screen === 'full' ? 2.6 : 0;
  return (
    <group>
      <PlatformFloor z={3} len={60} w={6} band={0.55} tile="#686b6d" />
      <Box p={[0, -0.62, -2]} s={[64, 0.4, 4]} c="#39414d" rough={0.95} />
      <Rail z={-1.05} len={64} /><Rail z={-2.95} len={64} />
      {h > 0 && <PSD x0={-30} x1={30} z={0.05} h={h} />}
      {ui.screen === 'none' && <Box p={[0, 0.025, 0.12]} s={[60, 0.035, 0.14]} c="#e8c14a" />}

      {/* 老旧站台的立柱与后墙 */}
      {[-18, -6, 6, 18].map((x) => <Column key={x} p={[x, 0, 3.2]} h={3.25} r={0.32} label={false} />)}
      <Box p={[0, 1.65, 6.15]} s={[61, 3.3, 0.3]} c="#77776f" rough={0.96} />
      <Box p={[0, 0.65, 5.98]} s={[60, 0.08, 0.04]} c="#b4a76a" />
      {[-12, 12].map((x) => (
        <group key={x}>
          <Box p={[x, 2.45, 5.94]} s={[5.2, 0.72, 0.08]} c="#173c52" />
          <Box p={[x - 1.65, 2.45, 5.88]} s={[0.7, 0.16, 0.03]} c="#d7edf5" emit="#8db7c9" />
          <Box p={[x + 0.25, 2.45, 5.88]} s={[2.2, 0.1, 0.03]} c="#8db7c9" />
        </group>
      ))}

      {/* 端部楼梯是聚集与视线遮挡的固定来源，不随改造消失 */}
      <Box p={[-25, 0.035, 4.2]} s={[8, 0.07, 2.8]} c="#303944" />
      <Stairs x={-29} y0={-3.2} y1={0} z={4.2} width={2.4} run={7} n={14} />
      <QueueRail p={[-28.5, 0, 2.75]} len={7} />
      <QueueRail p={[-28.5, 0, 5.65]} len={7} />

      {/* 候车后移线与门侧排队区 */}
      {ui.guide && (
        <group>
          <Box p={[0, 0.03, 1.58]} s={[60, 0.025, 0.09]} c="#67e8f9" emit="#0e7490" />
          {DOORS.map((d) => (
            <group key={d}>
              <Box p={[d - 1.25, 0.035, 2.55]} s={[0.06, 0.025, 1.7]} c="#e8c14a" />
              <Box p={[d + 1.25, 0.035, 2.55]} s={[0.06, 0.025, 1.7]} c="#e8c14a" />
            </group>
          ))}
        </group>
      )}
    </group>
  );
}
