/* 人群：胶囊体 + 肤色头球 + 脚下阴影，9 种衣色 */
import React, { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { MAX, COAT } from './_shared.js';

export function Crowd({ simRef }) {
  const { camera } = useThree();
  const { body, head, shadow, dummy, color } = useMemo(() => {
    const gb = new THREE.CapsuleGeometry(0.185, 0.9, 4, 12);
    const b = new THREE.InstancedMesh(gb, new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.05 }), MAX);
    b.instanceMatrix.setUsage(THREE.DynamicDrawUsage); b.setColorAt(0, new THREE.Color('#fff')); b.count = 0; b.frustumCulled = false;
    const gh = new THREE.SphereGeometry(0.115, 12, 10);
    const h = new THREE.InstancedMesh(gh, new THREE.MeshStandardMaterial({ color: '#edd0b6', roughness: 0.82 }), MAX);
    h.instanceMatrix.setUsage(THREE.DynamicDrawUsage); h.count = 0; h.frustumCulled = false;
    const gs = new THREE.CircleGeometry(0.3, 12); gs.rotateX(-Math.PI / 2);
    const sh = new THREE.InstancedMesh(gs, new THREE.MeshBasicMaterial({ color: '#04070b', transparent: true, opacity: 0.3, depthWrite: false }), MAX);
    sh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); sh.count = 0; sh.frustumCulled = false;
    return { body: b, head: h, shadow: sh, dummy: new THREE.Object3D(), color: new THREE.Color() };
  }, []);
  useFrame(() => {
    const sim = simRef.current;
    if (!sim) { body.count = 0; head.count = 0; shadow.count = 0; return; }
    const cam = camera.position;
    let n = 0;
    for (const a of sim.agents) {
      if (n >= MAX) break;
      const y = a.y || 0;
      if (Math.abs(a.x - cam.x) < 0.7 && Math.abs(a.z - cam.z) < 0.7 && Math.abs(y - cam.y) < 1.6) continue;
      if (a._c === undefined) {
        const k = Math.abs(Math.round(a.x * 31.7 + a.z * 17.3));
        a._c = a.color || (a.lug ? '#e8863c' : COAT[k % COAT.length]);
      }
      const s = a.r > 0.24 ? 1.28 : 1;
      const f = a.fall || 0;
      dummy.position.set(a.x, y + 0.6 * s - f * 0.28, a.z);
      dummy.rotation.set(f * 1.25, a.dir || 0, 0);
      dummy.scale.set(s, f ? 0.86 : s, s);
      dummy.updateMatrix();
      body.setMatrixAt(n, dummy.matrix);
      body.setColorAt(n, color.set(a._c));
      dummy.position.set(a.x, y + 1.29 * s - f * 0.5, a.z + f * 0.36);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      head.setMatrixAt(n, dummy.matrix);
      dummy.position.set(a.x, y + 0.015, a.z);
      dummy.scale.set(s, 1, s);
      dummy.updateMatrix();
      shadow.setMatrixAt(n, dummy.matrix);
      n++;
    }
    body.count = n; head.count = n; shadow.count = n;
    body.instanceMatrix.needsUpdate = true; head.instanceMatrix.needsUpdate = true;
    shadow.instanceMatrix.needsUpdate = true;
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
  });
  return (<><primitive object={shadow} /><primitive object={body} /><primitive object={head} /></>);
}
