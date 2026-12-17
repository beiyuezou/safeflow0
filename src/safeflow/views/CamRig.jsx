/* 相机：环绕 / 俯视 / 特写 / 第一人称（WASD） */
import React, { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { clamp } from '../engine.js';
import { Box } from '../models.jsx';

export function CamRig({ mode, cfg, cam, groundY }) {
  const { camera, gl } = useThree();
  const st = useRef({ theta: cfg.theta ?? 0.4, phi: cfg.phi ?? 0.72, r: cfg.r ?? 40 });
  const ext = useRef(null); ext.current = cam || null;         // 分屏时两屏共用同一机位
  const cs = () => ext.current || st.current;
  const drag = useRef(null);
  const keys = useRef({});
  const fp = useRef({ x: 0, z: 0, init: false });
  useEffect(() => {
    const el = gl.domElement;
    const down = (e) => { drag.current = { x: e.clientX, y: e.clientY }; };
    const up = () => { drag.current = null; };
    const move = (e) => {
      if (!drag.current) return;
      const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y;
      drag.current = { x: e.clientX, y: e.clientY };
      const c = cs();
      c.theta -= dx * 0.006;
      c.phi = clamp(c.phi - dy * 0.005, 0.12, 1.45);
    };
    const wheel = (e) => { e.preventDefault(); const c = cs(); c.r = clamp(c.r * (1 + Math.sign(e.deltaY) * 0.08), 3, 300); };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointermove', move);
    el.addEventListener('wheel', wheel, { passive: false });
    const kd = (e) => { keys.current[e.key.toLowerCase()] = true; };
    const ku = (e) => { keys.current[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointermove', move);
      el.removeEventListener('wheel', wheel);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
    };
  }, [gl]);
  useFrame((_, dt) => {
    const t = cfg.target || [0, 1, 0];
    if (mode === 'top') {
      camera.up.set(0, 0, -1);
      // 俯视时滚轮同样可缩放：以默认 r 为基准等比调整高度
      const ratio = st.current.r / (cfg.r || 40);
      camera.position.set(t[0] + 0.001, Math.max((cfg.topH || 40) * ratio, 4), t[2]);
      camera.lookAt(t[0], 0, t[2]);
      return;
    }
    camera.up.set(0, 1, 0);
    if (mode === 'first') {
      const f = cfg.fp || { x0: -10, x1: 10, z0: -3, z1: 3, y: 1.62, sx: 0, sz: 3 };
      // 换场景要回到新场景的出生点与活动范围；机位对象被替换（换场景 / 分屏）后要重新朝向场景中心。
      const c = cs();
      const moved = !fp.current.init || fp.current.box !== f;
      if (moved) fp.current = { x: f.sx ?? 0, z: f.sz ?? 0, init: true, box: f, eye: null, look: null };
      if (moved || fp.current.cam !== c) {
        const dx = (t[0] || 0) - fp.current.x, dz = (t[2] || 0) - fp.current.z;
        c.theta = (dx || dz ? Math.atan2(dx, dz) : Math.PI) - Math.PI;
        fp.current.cam = c;
      }
      const b = fp.current.box, k = keys.current, sp = 4;
      const yaw = c.theta + Math.PI;
      const fwd = (k.w ? 1 : 0) - (k.s ? 1 : 0);
      const side = (k.d ? 1 : 0) - (k.a ? 1 : 0);
      // 右向量 = 前向量 × 世界上向量；A 左移，D 右移。
      fp.current.x = clamp(fp.current.x + (Math.sin(yaw) * fwd - Math.cos(yaw) * side) * sp * dt, b.x0, b.x1);
      fp.current.z = clamp(fp.current.z + (Math.cos(yaw) * fwd + Math.sin(yaw) * side) * sp * dt, b.z0, b.z1);
      // 视高跟着脚下地面走（台阶、扶梯），视线看向前方 4 m 处的地面高度，上下坡时自然俯仰。
      const eyeH = b.y + (b.dy || 0);
      const floor = (x, z) => (groundY ? groundY(clamp(x, b.x0, b.x1), clamp(z, b.z0, b.z1)) : 0);
      const eye = floor(fp.current.x, fp.current.z) + eyeH;
      const look = floor(fp.current.x + Math.sin(yaw) * 4, fp.current.z + Math.cos(yaw) * 4) + eyeH;
      const ease = Math.min(1, dt * 8);
      fp.current.eye = fp.current.eye == null ? eye : fp.current.eye + (eye - fp.current.eye) * ease;
      fp.current.look = fp.current.look == null ? look : fp.current.look + (look - fp.current.look) * ease;
      camera.position.set(fp.current.x, fp.current.eye, fp.current.z);
      camera.lookAt(fp.current.x + Math.sin(yaw) * 4, fp.current.look - 0.1, fp.current.z + Math.cos(yaw) * 4);
      return;
    }
    const s = cs();
    const r = mode === 'close' ? Math.max(3, (cfg.r || 40) * 0.3) : s.r;
    const horiz = r * Math.sin(s.phi);
    camera.position.set(t[0] + horiz * Math.sin(s.theta), t[1] + r * Math.cos(s.phi), t[2] + horiz * Math.cos(s.theta));
    camera.lookAt(t[0], t[1] - 0.4, t[2]);
  });
  return null;
}

