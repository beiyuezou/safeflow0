/* 点选：在 canvas 上直接监听 pointerdown/up，射线反复求交贴合坡道与台阶 */
import React, { useRef, useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

export function PickLayer({ simRef, onPick, cellY }) {
  const { camera, gl } = useThree();
  const down = useRef(null);
  useEffect(() => {
    const el = gl.domElement;
    const dn = (e) => { down.current = { x: e.clientX, y: e.clientY }; };
    const up = (e) => {
      const p = down.current;
      if (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 7) return;   // 拖拽旋转时不误触
      const r = el.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, camera);
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const hit = new THREE.Vector3();
      let y = 0;
      for (let i = 0; i < 5; i++) {
        plane.constant = -y;
        if (!ray.ray.intersectPlane(plane, hit)) return;
        const ny = cellY ? cellY(hit.x, hit.z) : 0;
        if (Math.abs(ny - y) < 0.08) { onPick && onPick(hit.x, hit.z); return; }
        y = ny;
      }
      onPick && onPick(hit.x, hit.z);
    };
    el.addEventListener('pointerdown', dn);
    el.addEventListener('pointerup', up);
    return () => { el.removeEventListener('pointerdown', dn); el.removeEventListener('pointerup', up); };
  }, [camera, gl, cellY, onPick]);
  return null;
}
