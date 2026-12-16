/* 垂直交通 · 两部扶梯 + 楼梯 + 高差 6 m */
import React from 'react';
import { Box, Cyl, Escalator, Stairs } from '../models.jsx';

/* ================= 5. 垂直交通 ================= */
export function VerticalView({ ui }) {
  const slope = Math.atan2(6, 10.8);
  const up = ui.dir === 'normal';
  return (
    <group>
      <Box p={[-4.2, -6.25, 0]} s={[9.6, 0.5, 12]} c="#48525f" rough={0.9} />
      <Box p={[16.5, -0.25, 0]} s={[14, 0.5, 12]} c="#6a7788" rough={0.9} />
      <Box p={[9.6, -0.02, 0]} s={[2, 0.06, 12]} c="#8895a6" />
      {/* 上行 / 下行扶梯 */}
      <Escalator from={[-1.2, -6]} to={[9.6, 0]} z={-2.6} width={1.0} />
      <Escalator from={[9.6, 0]} to={[-1.2, -6]} z={0.2} width={1.0} />
      {/* 楼梯 */}
      <Stairs x={-1.2} y0={-6} y1={0} z={3.2} width={2.4} run={10.8} n={20} />
      {/* 出口缓冲区 */}
      <mesh position={[9.6 + ui.buffer / 2, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[ui.buffer, 10]} />
        <meshBasicMaterial color="#2e86c1" transparent opacity={0.22} toneMapped={false} depthWrite={false} />
      </mesh>
      {/* 方向灯 */}
      {[-2.6, 0.2].map((z, i) => {
        const dirUp = i === 0 ? up : !up;
        return (
          <group key={z}>
            <Box p={[-1.6, -5.6, z]} s={[0.9, 0.18, 0.9]} c={dirUp ? '#1f7a45' : '#7a2f2f'} emit={dirUp ? '#25c06a' : '#e2564a'} />
            <Cyl p={[0.4, -5.1 + slope * 0.4, z]} r={0.05} h={0.7} c="#c3ccd8" metal={0.7} />
          </group>
        );
      })}
      
      <Box p={[9.65, 1.4, -6]} s={[0.2, 3.2, 0.2]} c="#8f9bab" />
    </group>
  );
}
