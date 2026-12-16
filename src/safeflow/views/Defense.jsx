/* 空间防卫图层：监控盲区地面、应急点立桩、监控点、立柱凸面镜 */
import React, { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { Box, Cyl } from '../models.jsx';

function BlindCells({ cells }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    o.rotation.x = -Math.PI / 2;
    cells.forEach((c, i) => { o.position.set(c.x, 0.035, c.z); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.count = cells.length;
    m.instanceMatrix.needsUpdate = true;
  }, [cells]);
  if (!cells.length) return null;
  return (
    <instancedMesh ref={ref} key={cells.length} args={[undefined, undefined, cells.length]} frustumCulled={false}>
      <planeGeometry args={[0.98, 0.98]} />
      <meshBasicMaterial color="#8b5cf6" transparent opacity={0.4} depthWrite={false} toneMapped={false} />
    </instancedMesh>
  );
}

export function DefenseLayer({ simRef }) {
  const d = simRef.current && simRef.current.defense;
  if (!d) return null;
  return (
    <group>
      <BlindCells cells={d.blindCells} />
      {d.sos.map((p, i) => (
        <group key={'s' + i} position={[p.x, 0, p.z]}>
          <Box p={[0, 0.7, 0]} s={[0.26, 1.4, 0.26]} c="#e11d48" emit="#7f1d1d" />
          <Box p={[0, 1.55, 0]} s={[0.34, 0.3, 0.34]} c="#fff1f2" emit="#fb7185" />
          <Cyl p={[0, 0.02, 0]} r={0.6} h={0.03} c="#e11d48" o={0.55} />
        </group>
      ))}
      {d.cams.map((p, i) => (
        <group key={'c' + i} position={[p.x, 0, p.z]}>
          <Cyl p={[0, 1.45, 0]} r={0.035} h={2.9} c="#4b5666" />
          <Box p={[0, 2.95, 0]} s={[0.42, 0.2, 0.22]} c="#111827" />
          <Box p={[p.x < 0 ? 0.22 : -0.22, 2.95, 0]} s={[0.04, 0.1, 0.1]} c="#22d3ee" emit="#22d3ee" />
        </group>
      ))}
      {d.mirror && d.cols.map((c, i) => (
        <group key={'m' + i} position={[c.x, 2.3, c.z]}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * (c.r + 0.1), 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.3, 0.3, 0.05, 24]} />
              <meshStandardMaterial color="#e2f1ff" metalness={0.95} roughness={0.08} emissive="#3b82f6" emissiveIntensity={0.35} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
