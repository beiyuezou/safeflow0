/* 最高风险格的红环标记 */
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function RiskRing({ simRef, cellY }) {
  const g = useRef();
  useFrame((st) => {
    const sim = simRef.current;
    if (!g.current || !sim || !sim.stats) return;
    const t = sim.stats.top;
    const y = cellY ? cellY(t.x, t.z) : 0;
    g.current.position.set(t.x, y + 0.14, t.z);
    const k = 1 + 0.12 * Math.sin(st.clock.elapsedTime * 4);
    g.current.scale.set(k, k, 1);
  });
  return (
    <mesh ref={g} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.6, 0.76, 28]} />
      <meshBasicMaterial color="#ff4d5e" side={THREE.DoubleSide} toneMapped={false} transparent opacity={0.9} />
    </mesh>
  );
}

/* ---------- 点选格子 + 引线 ---------- */
