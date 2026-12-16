/* 老旧站台改造 · 60 m 侧式站台 + 端部楼梯 + 四根立柱 */
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Box, Column, Cyl, PSD, PlatformFloor, QueueRail, Rail, Stairs } from '../models.jsx';
import { prefersStill } from './Defense.jsx';

const ROPE_Y = [0.35, 0.6, 0.85, 1.1, 1.35];
const ROPE_POSTS = [-30, -20, -10, 0, 10, 20, 30];
const ROPE_LIFT = 1.75; // 升起后最低一道钢索离地 2.1 m

/* 轻质升降绳索门：导轨立柱 + 五道钢索；列车逼近时柱顶琥珀灯闪烁，停稳后钢索整体升起 */
function RopeGate({ simRef, z = 0.14 }) {
  const ropes = useRef();
  const lamp = useMemo(() => new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: '#f59e0b', emissiveIntensity: 0.6, roughness: 0.3 }), []);
  const still = useMemo(prefersStill, []);
  useFrame(({ clock }) => {
    const sim = simRef && simRef.current;
    const sg = sim && sim.signal ? sim.signal() : { approaching: false, lift: 0 };
    if (ropes.current) ropes.current.position.y = sg.lift * ROPE_LIFT;
    const busy = sg.approaching || (sg.lift > 0 && sg.lift < 1);
    /* 每 0.9 s 亮灭一次，低于光敏安全上限 */
    const on = !busy ? 0.2 : still ? 1 : clock.elapsedTime % 0.9 < 0.45 ? 1 : 0.08;
    lamp.emissiveIntensity = 0.25 + on * 2.8;
  });
  return (
    <group>
      <Box p={[0, 0.02, z]} s={[60, 0.04, 0.26]} c="#e8c14a" rough={0.8} />
      {ROPE_POSTS.map((x) => (
        <group key={x} position={[x, 0, z]}>
          <Box p={[0, 0.06, 0]} s={[0.42, 0.12, 0.42]} c="#2b3440" metal={0.5} />
          <Box p={[0, 1.55, 0]} s={[0.16, 3.0, 0.2]} c="#c3ccd8" rough={0.45} metal={0.3} />
          <Box p={[0, 1.55, 0.105]} s={[0.05, 2.8, 0.012]} c="#1b222c" />
          {[0.22, 0.46].map((y, i) => <Box key={y} p={[0, y, 0]} s={[0.175, 0.12, 0.215]} c={i ? '#111827' : '#facc15'} />)}
          <Box p={[0, 3.14, 0]} s={[0.32, 0.2, 0.34]} c="#f5b301" rough={0.5} />
          <mesh position={[0, 3.3, 0]} material={lamp}><sphereGeometry args={[0.09, 14, 10]} /></mesh>
        </group>
      ))}
      <group ref={ropes}>
        {ROPE_Y.map((y, i) => (
          <Cyl key={y} p={[0, y, z]} r={i === ROPE_Y.length - 1 ? 0.03 : 0.02} h={60} seg={8} rot={[0, 0, Math.PI / 2]}
            c={i === ROPE_Y.length - 1 ? '#f5b301' : '#e3e8ef'} rough={0.3} metal={0.85} />
        ))}
        {/* 滑块：钢索在每根立柱上的升降托架 */}
        {ROPE_POSTS.map((x) => <Box key={x} p={[x, 0.85, z + 0.13]} s={[0.22, 1.2, 0.07]} c="#566273" metal={0.6} />)}
        {/* 间距保持带，让五道钢索不被扒开 */}
        {Array.from({ length: 24 }).map((_, i) => {
          const x = -28.75 + i * 2.5;
          return Math.abs((x + 30) % 10) < 0.3 ? null : <Box key={i} p={[x, 0.85, z]} s={[0.035, 1.06, 0.03]} c="#f5b301" rough={0.6} />;
        })}
      </group>
    </group>
  );
}

const DOORS = [-25, -15, -5, 5, 15, 25];

export function RetrofitView({ ui, simRef }) {
  const h = ui.screen === 'half' ? 1.5 : ui.screen === 'full' ? 2.6 : 0;
  return (
    <group>
      <PlatformFloor z={3} len={60} w={6} band={0.55} tile="#686b6d" />
      <Box p={[0, -0.62, -2]} s={[64, 0.4, 4]} c="#39414d" rough={0.95} />
      <Rail z={-1.05} len={64} /><Rail z={-2.95} len={64} />
      {h > 0 && <PSD x0={-30} x1={30} z={0.05} h={h} />}
      {ui.screen === 'rope' && <RopeGate simRef={simRef} />}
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
