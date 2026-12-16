/* 区间隧道 · 疏散平台 + 烟雾 + 出口距离 */
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Box, Cyl, EvacPlatform, Rail, TrainCar } from '../models.jsx';

/* ================= 8. 区间隧道 ================= */
export function TunnelView({ ui, simRef }) {
  const smRef = useRef();
  useFrame(() => {
    const sim = simRef.current;
    const m = smRef.current;
    if (!sim || !m || typeof sim.smoke !== 'function') return;
    const sm = sim.smoke();
    m.position.x = (sm.smoke.x0 + sm.smoke.x1) / 2;
    m.scale.x = Math.max(6, sm.smoke.x1 - sm.smoke.x0);
    m.material.opacity = Math.min(0.6, sm.smoke.thick * 1.5);
  });
  return (
    <group>
      <Box p={[0, -0.22, 0]} s={[800, 0.45, 9]} c="#3d4553" rough={0.95} />
      <Box p={[0, 2.6, 4.5]} s={[800, 5.2, 0.3]} c="#2f3742" rough={0.9} />
      <Box p={[0, 2.6, -4.6]} s={[800, 5.2, 0.3]} c="#2f3742" rough={0.9} />

      {/* 环向管片纹理 */}
      {Array.from({ length: 40 }).map((_, i) => (
        <group key={i}>
          <Box p={[-390 + i * 20, 2.6, 4.42]} s={[0.1, 5, 0.1]} c="#39424f" />
          <Box p={[-390 + i * 20, 2.6, -4.52]} s={[0.1, 5, 0.1]} c="#39424f" />
        </group>
      ))}
      {ui.platform ? <EvacPlatform len={800} /> : (
        <Box p={[0, -0.02, -2.9]} s={[800, 0.08, 1.6]} c="#4a5462" />
      )}
      {/* 钢轨 */}
      {[-1.05, 1.05].map((z) => <Rail key={z} z={z} len={800} />)}
      {/* 列车 */}
      {[-50, -30, -10, 10, 30, 50].map((x) => (
        <TrainCar key={x} p={[x, 0, 0]} len={19.6} w={3} h={3.4} doors={2} doorW={1.4} side={-1} />
      ))}
      {/* 火源 */}
      <pointLight position={[0, 1.6, 0]} color="#ff7a3c" intensity={ui.fans ? 6 : 12} distance={46} />
      <mesh position={[0, 0.9, -1.6]}>
        <sphereGeometry args={[0.85, 12, 12]} />
        <meshBasicMaterial color="#ff8a3d" transparent opacity={0.75} toneMapped={false} />
      </mesh>
      {/* 出口 */}
      {[-ui.exit, ui.exit].map((x) => (
        <group key={x}>
          <Box p={[x, 1.5, -4.4]} s={[2.6, 3, 0.3]} c="#38d47a" emit="#38d47a" />
          <Box p={[x, 1.5, -4.3]} s={[2.2, 2.6, 0.2]} c="#eafff2" />
          <pointLight position={[x, 2.4, -3.6]} color="#7bf0a8" intensity={ui.light ? 10 : 4} distance={34} />
        </group>
      ))}
      {/* 风机 */}
      {ui.fans && [110, -110].map((x) => (
        <group key={x}>
          <Cyl p={[x, 4.2, 0]} r={0.9} h={0.5} c="#8f9bab" metal={0.7} rot={[Math.PI / 2, 0, 0]} />
          <Box p={[x, 4.2, 0.3]} s={[1.9, 1.9, 0.06]} c="#5b6675" />
        </group>
      ))}
      <mesh ref={smRef} position={[0, 3.1, 0]}>
        <boxGeometry args={[1, 2.4, 8.2]} />
        <meshBasicMaterial color="#5d6670" transparent opacity={0.4} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
}
