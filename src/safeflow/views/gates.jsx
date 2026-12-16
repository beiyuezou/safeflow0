/* 站厅闸机 · 闸机组 + 进出站箭头 + 交叉区闪烁 */
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Box, Gate, QueueRail } from '../models.jsx';

/* ================= 6. 站厅闸机 ================= */
export function GatesView({ ui }) {
  const n = ui.n, pitch = 2.2;
  const gates = Array.from({ length: n }).map((_, i) => ({ z: (i - (n - 1) / 2) * pitch, entry: ui.split === 'sep' ? i < Math.ceil(n / 2) : i % 2 === 0 }));
  return (
    <group>
      <Box p={[0, -0.2, 0]} s={[40, 0.4, 20]} c="#6d7a8c" rough={0.92} />
      <Box p={[0, 0.005, 0]} s={[40, 0.02, 20]} c="#7c8a9c" rough={0.88} />
      {Array.from({ length: 20 }).map((_, i) => <Box key={i} p={[-20 + i * 2, 0.02, 0]} s={[0.02, 0.01, 20]} c="#5f6c7d" />)}
      {gates.map((g, i) => (
        <Gate key={i} p={[0, 0, g.z]} rotY={Math.PI / 2} open={0.55} accent={g.entry ? '#38d47a' : '#38bdf8'} />
      ))}
      {/* 地面箭头 */}
      {[-7, -3.5, 0, 3.5, 7].map((z) => (
        <group key={z}>
          <Box p={[-6, 0.03, z]} s={[1.8, 0.02, 0.3]} c="#38d47a" o={0.75} />
          <mesh position={[-4.9, 0.04, z]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.36, 0.6, 3]} />
            <meshBasicMaterial color="#38d47a" transparent opacity={0.75} toneMapped={false} />
          </mesh>
          <Box p={[6, 0.03, z]} s={[1.8, 0.02, 0.3]} c="#38bdf8" o={0.75} />
          <mesh position={[4.9, 0.04, z]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
            <coneGeometry args={[0.36, 0.6, 3]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.75} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {ui.split === 'mix' && <CrossZone />}
      {ui.limit && [-8, 8].map((z, i) => <QueueRail key={i} p={[-9, 0, z]} len={5} rotY={0} />)}
      
    </group>
  );
}

function CrossZone() {
  const ref = useRef();
  useFrame((st) => {
    if (!ref.current) return;
    ref.current.material.opacity = 0.22 + 0.26 * (0.5 + 0.5 * Math.sin(st.clock.elapsedTime * 3));
  });
  return (
    <mesh ref={ref} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[7, 10]} />
      <meshBasicMaterial color="#ff4d4d" transparent opacity={0.4} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}
