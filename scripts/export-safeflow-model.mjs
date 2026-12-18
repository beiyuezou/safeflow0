/* 导出 SafeFlow 标志性防卫构件的独立三维模型（.glb，可选 .usdz）。
   尺寸与配色取自 src/safeflow/views/retrofit.jsx（绳索门）与 views/Defense.jsx（凸面镜、应急点立桩）：
   一个 10 m 站台开间，单位为米，Y 轴向上。
   用法：bun scripts/export-safeflow-model.mjs <输出目录> */
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { USDZExporter } from 'three/examples/jsm/exporters/USDZExporter.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/* GLTFExporter 写二进制时要用浏览器的 FileReader；命令行里补一个最小实现 */
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class {
    readAsArrayBuffer(blob) { blob.arrayBuffer().then((b) => { this.result = b; this.onloadend && this.onloadend(); }); }
    readAsDataURL() { throw new Error('模型不含贴图，不应读取 DataURL'); }
  };
}

const mats = new Map();
function mat({ c, rough = 0.7, metal = 0.15, emit, ei = 1.1, o }) {
  const key = [c, rough, metal, emit, ei, o].join('|');
  if (!mats.has(key)) {
    const m = new THREE.MeshStandardMaterial({
      color: c, roughness: rough, metalness: metal,
      emissive: emit || '#000000', emissiveIntensity: emit ? ei : 1,
      transparent: o !== undefined, opacity: o === undefined ? 1 : o,
    });
    m.name = key;
    mats.set(key, m);
  }
  return mats.get(key);
}
function add(parent, geo, m, p, rot, name) {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(...p);
  if (rot) mesh.rotation.set(...rot);
  if (name) mesh.name = name;
  parent.add(mesh);
  return mesh;
}
const box = (g, p, s, o = {}) => add(g, new THREE.BoxGeometry(...s), mat(o), p, o.rot, o.name);
const cyl = (g, p, r, h, o = {}) => add(g, new THREE.CylinderGeometry(r, r, h, o.seg || 16), mat({ rough: 0.6, metal: 0.2, ...o }), p, o.rot, o.name);
const group = (parent, name, p = [0, 0, 0]) => { const g = new THREE.Group(); g.name = name; g.position.set(...p); parent.add(g); return g; };

const BAY = 10;            // 相邻两根绳索门导轨立柱的间距
const LEN = BAY + 1;       // 站台切片长度
const ROPE_Y = [0.35, 0.6, 0.85, 1.1, 1.35];
const Z = 0.14;            // 绳索门到站台边缘的距离

export function buildModel() {
  const root = new THREE.Group();
  root.name = 'SafeFlow_PlatformSafetyUnit';

  /* 站台切片 + 轨行区 */
  const base = group(root, 'Platform');
  box(base, [0, -0.2, 3], [LEN, 0.4, 6], { c: '#686b6d', rough: 0.9 });
  for (let i = 0; i < 5; i++) box(base, [-4 + i * 2, 0.005, 3], [0.02, 0.01, 6], { c: '#67748a' });
  box(base, [0, 0.012, 0.275], [LEN, 0.02, 0.55], { c: '#e8c14a', rough: 0.8, name: 'TactileEdgeBand' });
  box(base, [0, -0.62, -1.9], [LEN, 0.4, 3.8], { c: '#39414d', rough: 0.95, name: 'TrackBed' });
  [-1.05, -2.95].forEach((z) => box(base, [0, -0.35, z], [LEN, 0.14, 0.08], { c: '#aab4c2', rough: 0.35, metal: 0.85, name: 'Rail' }));
  for (let i = 0; i < 16; i++) box(base, [-5.1 + i * 0.68, -0.4, -2], [0.22, 0.05, 2.5], { c: '#4a4f57', rough: 0.95 });

  /* 轻质升降绳索门：导轨立柱 + 五道钢索（落下状态） */
  const gate = group(root, 'RopeGate');
  box(gate, [0, 0.02, Z], [LEN, 0.04, 0.26], { c: '#e8c14a', rough: 0.8 });
  [-BAY / 2, BAY / 2].forEach((x) => {
    const post = group(gate, 'GuidePost', [x, 0, Z]);
    box(post, [0, 0.06, 0], [0.42, 0.12, 0.42], { c: '#2b3440', metal: 0.5 });
    box(post, [0, 1.55, 0], [0.16, 3.0, 0.2], { c: '#c3ccd8', rough: 0.45, metal: 0.3 });
    box(post, [0, 1.55, 0.105], [0.05, 2.8, 0.012], { c: '#1b222c' });
    box(post, [0, 0.22, 0], [0.175, 0.12, 0.215], { c: '#facc15' });
    box(post, [0, 0.46, 0], [0.175, 0.12, 0.215], { c: '#111827' });
    box(post, [0, 3.14, 0], [0.32, 0.2, 0.34], { c: '#f5b301', rough: 0.5 });
    add(post, new THREE.SphereGeometry(0.09, 14, 10), mat({ c: '#fde68a', rough: 0.3, emit: '#f59e0b', ei: 2.4 }), [0, 3.3, 0], null, 'AmberBeacon');
    box(post, [0, 0.85, 0.13], [0.22, 1.2, 0.07], { c: '#566273', metal: 0.6, name: 'Carriage' });
  });
  const ropes = group(gate, 'Ropes');
  ROPE_Y.forEach((y, i) => {
    const top = i === ROPE_Y.length - 1;
    cyl(ropes, [0, y, Z], top ? 0.03 : 0.02, BAY, { seg: 8, rot: [0, 0, Math.PI / 2], c: top ? '#f5b301' : '#e3e8ef', rough: 0.3, metal: 0.85, name: 'Rope' });
  });
  [-3.75, -1.25, 1.25, 3.75].forEach((x) => box(ropes, [x, 0.85, Z], [0.035, 1.06, 0.03], { c: '#f5b301', rough: 0.6, name: 'Spacer' }));

  /* 立柱 + 两面凸面镜 */
  const R = 0.32, H = 3.25;
  const col = group(root, 'ColumnWithMirrors', [0, 0, 3.2]);
  cyl(col, [0, 0.04, 0], R + 0.16, 0.08, { c: '#4b5666', metal: 0.4 });
  cyl(col, [0, H / 2, 0], R, H, { c: '#c6cfdb', rough: 0.45, metal: 0.3, seg: 24 });
  [0.5, 1.5, 2.5].forEach((y) => cyl(col, [0, y, 0], R + 0.012, 0.06, { c: '#98a4b3', metal: 0.6, seg: 24 }));
  [-1, 1].forEach((s) => {
    const m = group(col, 'ConvexMirror', [0, 2.3, 0]);
    box(m, [s * (R + 0.05), 0, 0], [0.12, 0.07, 0.07], { c: '#4b5666', metal: 0.6 });
    add(m, new THREE.SphereGeometry(0.42, 28, 10, 0, Math.PI * 2, 0, 0.9),
      mat({ c: '#e2f1ff', rough: 0.06, metal: 0.95, emit: '#60a5fa', ei: 0.3 }),
      [s * (R + 0.1 - 0.261), 0, 0], [0, 0, -s * Math.PI / 2], 'MirrorDome');
    add(m, new THREE.TorusGeometry(0.335, 0.028, 8, 28),
      mat({ c: '#fb923c', rough: 0.5, emit: '#9a3412', ei: 0.5 }),
      [s * (R + 0.1), 0, 0], [0, Math.PI / 2, 0], 'MirrorRim');
  });

  /* 应急点立桩：呼叫面板 + AED 箱 + 顶部爆闪灯 */
  const sos = group(root, 'SosAedPost', [3, 0, 4.9]);
  cyl(sos, [0, 0.015, 0], 0.6, 0.03, { c: '#e11d48', seg: 32, name: 'FloorMarker' });
  box(sos, [0, 0.05, 0], [0.42, 0.1, 0.42], { c: '#3a1220', metal: 0.4 });
  box(sos, [0, 0.8, 0], [0.26, 1.5, 0.26], { c: '#e11d48', emit: '#7f1d1d' });
  [-1, 1].forEach((s) => {
    box(sos, [0, 1.22, s * 0.135], [0.2, 0.34, 0.012], { c: '#fff1f2' });
    box(sos, [0, 1.3, s * 0.143], [0.13, 0.07, 0.008], { c: '#1f2937' });
    box(sos, [0, 1.15, s * 0.146], [0.07, 0.07, 0.014], { c: '#ef4444', emit: '#ef4444', name: 'CallButton' });
    box(sos, [0, 0.66, s * 0.15], [0.24, 0.3, 0.05], { c: '#16a34a', emit: '#14532d', name: 'AedBox' });
    box(sos, [0, 0.66, s * 0.178], [0.12, 0.04, 0.006], { c: '#ffffff' });
    box(sos, [0, 0.66, s * 0.178], [0.04, 0.12, 0.006], { c: '#ffffff' });
  });
  cyl(sos, [0, 1.6, 0], 0.1, 0.1, { c: '#1f2937', metal: 0.6 });
  add(sos, new THREE.SphereGeometry(0.13, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    mat({ c: '#ffe4e6', rough: 0.25, emit: '#ff2d55', ei: 2.6 }), [0, 1.65, 0], null, 'StrobeBeacon');

  const scene = new THREE.Scene();
  scene.name = 'SafeFlow';
  scene.add(root);
  scene.updateMatrixWorld(true);
  return scene;
}

if (import.meta.main) {
  const out = process.argv[2];
  if (!out) throw new Error('用法：bun scripts/export-safeflow-model.mjs <输出目录>');
  mkdirSync(out, { recursive: true });
  const glb = await new GLTFExporter().parseAsync(buildModel(), { binary: true });
  writeFileSync(join(out, 'safeflow-platform-safety-unit.glb'), Buffer.from(glb));
  console.log('glb bytes', glb.byteLength);
  try {
    const usdz = await new USDZExporter().parseAsync(buildModel());
    writeFileSync(join(out, 'safeflow-platform-safety-unit.usdz'), Buffer.from(usdz));
    console.log('usdz bytes', usdz.byteLength);
  } catch (e) { console.log('usdz skipped:', e.message); }
}
