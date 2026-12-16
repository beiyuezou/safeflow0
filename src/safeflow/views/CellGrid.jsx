/* 密度格：1 m 网格按人/㎡ 着色；≥8 人/㎡ 红白闪动，参数变化时整片闪白 */
import React, { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { densityColor } from '../engine.js';
import { RED, WHITE } from './_shared.js';

export function CellGrid({ simRef, lift = 0.05, opacity = 0.62, cellY, cellIn, phase = 0, flash = 0 }) {
  const { mesh, dummy, color } = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.94, 0.94); g.rotateX(-Math.PI / 2);
    const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity, toneMapped: false, depthWrite: false }), 1200);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.setColorAt(0, new THREE.Color('#ffffff'));
    m.count = 0; m.frustumCulled = false;
    return { mesh: m, dummy: new THREE.Object3D(), color: new THREE.Color() };
  }, [opacity]);
  useFrame(({ clock }) => {
    const sim = simRef.current;
    const tt = clock.elapsedTime;
    if (!sim || !sim.grid) { mesh.count = 0; return; }
    const g = sim.grid; let n = 0;
    for (let ix = 0; ix < g.nx; ix++) {
      for (let iz = 0; iz < g.nz; iz++) {
        const k = ix * g.nz + iz;
        if (!g.valid[k]) continue;
        const c = g.f[k];
        if (c < 0.5 || n >= 1200) continue;
        const x = g.ox + ix + 0.5, z = g.oz + iz + 0.5;
        if (cellIn && !cellIn(x, z)) continue;   // 只画真实地面范围内的格子
        const y = cellY ? cellY(x, z) : 0;
        dummy.position.set(x, lift + y, z);
        dummy.updateMatrix();
        mesh.setMatrixAt(n, dummy.matrix);
        const fk = flash ? Math.max(0, 1 - (Date.now() - flash) / 480) : 0;
        if (c >= 8) {
          // 8 人/㎡ 以上的格子红白交替闪动；两屏 phase 错开，一眼看出差别
          const f = 0.5 + 0.5 * Math.sin(tt * 5.2 + phase + ix * 0.9 + iz * 1.7);
          color.copy(RED).lerp(WHITE, 0.5 * f);
          mesh.setColorAt(n, color);
        } else {
          color.set(densityColor(c));
          if (fk > 0) color.lerp(WHITE, 0.45 * fk);      // 参数变化时格子亮一下
          mesh.setColorAt(n, color);
        }
        n++;
      }
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return <primitive object={mesh} />;
}

/* ---------- 人群 ---------- */
