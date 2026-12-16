/* 车厢内部 · 纵向座椅 + 立柱吊环 + 监控覆盖 */
import React from 'react';
import { Box, Cyl } from '../models.jsx';

/* ================= 9. 车厢内部 ================= */
export function CarInsideView({ ui, simRef }) {
  const NP = ui.rail === 'few' ? 4 : ui.rail === 'many' ? 10 : 7;
  const poles = Array.from({ length: NP }).map((_, i) => -8.4 + (16.8 / (NP - 1)) * i);
  return (
    <group>
      <Box p={[0, -0.1, 0]} s={[20, 0.2, 3]} c="#8d99a8" rough={0.85} />
      {/* 侧墙 + 车窗 */}
      {[-1, 1].map((s) => (
        <group key={s}>
          {s < 0 && <Box p={[0, 1.5, s * 1.55]} s={[20, 3, 0.1]} c="#c3cdda" rough={0.7} />}
          {s < 0 && <Box p={[0, 0.5, s * 1.48]} s={[20, 1, 0.06]} c="#5c6878" />}
          {s < 0 && Array.from({ length: 7 }).map((_, i) => (
            <Box key={i} p={[-8.4 + i * 2.8, 1.9, s * 1.5]} s={[1.9, 0.9, 0.04]} c="#22303c" rough={0.25} metal={0.3} />
          ))}
          {/* 纵向座椅 */}
          <Box p={[0, 0.42, s * 1.15]} s={[17, 0.16, 0.6]} c="#3f6fa8" rough={0.8} />
          <Box p={[0, 0.72, s * 1.42]} s={[17, 0.5, 0.12]} c="#38618f" rough={0.8} />
          {Array.from({ length: 9 }).map((_, i) => (
            <Box key={i} p={[-8 + i * 2, 0.52, s * 1.15]} s={[1.9, 0.06, 0.56]} c="#4a7cba" />
          ))}
        </group>
      ))}
      {/* 顶部横杆 + 吊环（去顶便于俯视观察） */}
      <Cyl p={[0, 2.35, -0.85]} r={0.03} h={19} c="#c8d2de" metal={0.8} rot={[0, 0, Math.PI / 2]} />
      <Cyl p={[0, 2.35, 0.85]} r={0.03} h={19} c="#c8d2de" metal={0.8} rot={[0, 0, Math.PI / 2]} />
      {Array.from({ length: 14 }).map((_, i) => [ -9 + i * 1.35 ].map((x) => (
        <group key={i}>
          {[-0.85, 0.85].map((z) => (
            <React.Fragment key={z}>
              <Cyl p={[x, 2.1, z]} r={0.012} h={0.5} c="#e2e9f2" />
              <mesh position={[x, 1.85, z]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.08, 0.014, 6, 12]} />
                <meshStandardMaterial color="#f0f4f9" roughness={0.6} />
              </mesh>
            </React.Fragment>
          ))}
        </group>
      )))}
      {/* 立柱 */}
      {poles.map((x) => <Cyl key={x} p={[x, 1.2, 0]} r={0.035} h={2.3} c="#d5dee9" metal={0.85} />)}
      {/* 摄像头 */}
      {(ui.cams === 4 ? [-7.5, -2.5, 2.5, 7.5] : [-7.5, 7.5]).map((x) => (
        <group key={x}>
          <mesh position={[x, 2.86, 0]} rotation={[0.6, 0, 0]}>
            <coneGeometry args={[0.14, 0.3, 10]} />
            <meshStandardMaterial color="#1f2733" roughness={0.6} />
          </mesh>
          <mesh position={[x, 2.7, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.42, 12]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.25} toneMapped={false} depthWrite={false} />
          </mesh>
        </group>
      ))}
      {/* 紧急对讲 */}
      <Box p={[7.6, 1.5, -1.45]} s={[0.3, 0.4, 0.06]} c="#c0392b" />
      <Box p={[7.6, 1.5, -1.41]} s={[0.22, 0.28, 0.02]} c="#ff5a4a" emit="#ff5a4a" />
    </group>
  );
}
