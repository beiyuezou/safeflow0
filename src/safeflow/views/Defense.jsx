/* 空间防卫图层：监控盲区地面、应急点立桩与爆闪灯、监控点、立柱凸面镜 */
import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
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

/* 系统设置了“减少动态效果”时，灯常亮不闪 */
export const prefersStill = () =>
  typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 应急点立桩：呼叫面板 + AED 箱 + 顶部爆闪灯。
   爆闪是让人在几十米外找到求助点的点位标识：每 1.6 s 双闪一次（低于光敏安全上限），
   所有灯共用材质，不加实时光源。 */
function SosPosts({ points }) {
  const mats = useMemo(() => ({
    lamp: new THREE.MeshStandardMaterial({ color: '#ffe4e6', emissive: '#ff2d55', emissiveIntensity: 1, roughness: 0.25 }),
    glow: new THREE.MeshBasicMaterial({ color: '#ff3b5c', transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    pool: new THREE.MeshBasicMaterial({ color: '#ff3b5c', transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
  }), []);
  const still = useMemo(prefersStill, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime % 1.6;
    const k = still ? 0.55 : t < 0.14 || (t > 0.3 && t < 0.44) ? 1 : 0.1;
    mats.lamp.emissiveIntensity = 0.5 + k * 3.6;
    mats.glow.opacity = 0.06 + k * 0.5;
    mats.pool.opacity = 0.05 + k * 0.22;
  });
  return points.map((p, i) => (
    <group key={'s' + i} position={[p.x, 0, p.z]}>
      <Box p={[0, 0.05, 0]} s={[0.42, 0.1, 0.42]} c="#3a1220" metal={0.4} />
      <Box p={[0, 0.8, 0]} s={[0.26, 1.5, 0.26]} c="#e11d48" emit="#7f1d1d" />
      {[-1, 1].map((s) => (
        <group key={s}>
          {/* 呼叫面板：白底、扬声格栅、红色按钮 */}
          <Box p={[0, 1.22, s * 0.135]} s={[0.2, 0.34, 0.012]} c="#fff1f2" />
          <Box p={[0, 1.3, s * 0.143]} s={[0.13, 0.07, 0.008]} c="#1f2937" />
          <Box p={[0, 1.15, s * 0.146]} s={[0.07, 0.07, 0.014]} c="#ef4444" emit="#ef4444" />
          {/* AED 箱：绿色 */}
          <Box p={[0, 0.66, s * 0.15]} s={[0.24, 0.3, 0.05]} c="#16a34a" emit="#14532d" />
          <Box p={[0, 0.66, s * 0.178]} s={[0.12, 0.04, 0.006]} c="#ffffff" />
          <Box p={[0, 0.66, s * 0.178]} s={[0.04, 0.12, 0.006]} c="#ffffff" />
        </group>
      ))}
      <Cyl p={[0, 1.6, 0]} r={0.1} h={0.1} c="#1f2937" metal={0.6} />
      <mesh position={[0, 1.65, 0]} material={mats.lamp}><sphereGeometry args={[0.13, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh position={[0, 1.7, 0]} material={mats.glow}><sphereGeometry args={[0.36, 16, 12]} /></mesh>
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.pool}><circleGeometry args={[1.7, 32]} /></mesh>
      <Cyl p={[0, 0.02, 0]} r={0.6} h={0.03} c="#e11d48" o={0.55} />
    </group>
  ));
}

export function DefenseLayer({ simRef }) {
  const d = simRef.current && simRef.current.defense;
  if (!d) return null;
  return (
    <group>
      <BlindCells cells={d.blindCells} />
      <SosPosts points={d.sos} />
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
            <group key={s}>
              {/* 支架 + 凸起的镜面 + 橙色警示边框 */}
              <Box p={[s * (c.r + 0.05), 0, 0]} s={[0.12, 0.07, 0.07]} c="#4b5666" metal={0.6} />
              <mesh position={[s * (c.r + 0.1 - 0.261), 0, 0]} rotation={[0, 0, -s * Math.PI / 2]}>
                <sphereGeometry args={[0.42, 28, 10, 0, Math.PI * 2, 0, 0.9]} />
                <meshStandardMaterial color="#e2f1ff" metalness={0.95} roughness={0.06} emissive="#60a5fa" emissiveIntensity={0.3} />
              </mesh>
              <mesh position={[s * (c.r + 0.1), 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.335, 0.028, 8, 28]} />
                <meshStandardMaterial color="#fb923c" roughness={0.5} emissive="#9a3412" emissiveIntensity={0.5} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}
