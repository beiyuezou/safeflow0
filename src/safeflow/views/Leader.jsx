/* 引线：把选中的格子投影到屏幕，用 SVG 连到成因卡 */
import React, { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export function Leader({ pick, cellY, dotRef, svgRef, anchorRef }) {
  const { camera, gl } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const dot = dotRef && dotRef.current, svg = svgRef && svgRef.current;
    if (!dot || !svg) return;
    if (!pick) { dot.style.opacity = 0; svg.style.opacity = 0; return; }
    const y = (cellY ? cellY(pick.x, pick.z) : 0) + 0.4;
    v.set(pick.x, y, pick.z).project(camera);
    // 坐标都换算到引线层自身（即 SafeFlow 容器）内，嵌入到别的页面、不占满窗口时也对得上
    const r = gl.domElement.getBoundingClientRect();
    const o = svg.getBoundingClientRect();
    const sx = r.left - o.left + (v.x * 0.5 + 0.5) * r.width;
    const sy = r.top - o.top + (-v.y * 0.5 + 0.5) * r.height;
    const a = anchorRef && anchorRef.current ? anchorRef.current.getBoundingClientRect() : null;
    const ax = a ? a.left - o.left : r.right - o.left - 300, ay = a ? a.top - o.top + 34 : r.top - o.top + 300;
    dot.style.opacity = 1; svg.style.opacity = 1;
    dot.style.transform = `translate(${sx}px, ${sy}px)`;
    const ln = svg.querySelector('line');
    if (ln) { ln.setAttribute('x1', sx); ln.setAttribute('y1', sy); ln.setAttribute('x2', ax); ln.setAttribute('y2', ay); }
    const c2 = svg.querySelector('circle');
    if (c2) { c2.setAttribute('cx', sx); c2.setAttribute('cy', sy); }
  });
  return null;
}

/* ---------- 相机 ---------- */
