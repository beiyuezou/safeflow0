/* 3D 视图分发：一个场景 = 一个 View 模块，这里按 id 组装 + 统一布光。
   相机参数集中在 camcfg.js，改构图只动那个文件。 */
import React from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { clamp } from '../engine.js';
import { CamRig } from './CamRig.jsx';
import { CellGrid } from './CellGrid.jsx';
import { Crowd } from './Crowd.jsx';
import { RiskRing } from './RiskRing.jsx';
import { PickLayer } from './PickLayer.jsx';
import { Leader } from './Leader.jsx';
import { DefenseLayer } from './Defense.jsx';
import { WaitView } from './wait.jsx';
import { BoardView } from './board.jsx';
import { IslandView } from './island.jsx';
import { RetrofitView } from './retrofit.jsx';
import { EntranceView } from './entrance.jsx';
import { VerticalView } from './vertical.jsx';
import { GatesView } from './gates.jsx';
import { CorridorView } from './corridor.jsx';
import { TunnelView } from './tunnel.jsx';
import { CarInsideView } from './carinside.jsx';
import { CAMCFG } from './camcfg.js';
export { CAMCFG };

function SceneReady() {
  const frames = React.useRef(0);
  useFrame(({ gl }) => {
    frames.current += 1;
    if (frames.current !== 2) return;
    gl.domElement.setAttribute('data-scene-ready', 'true');
    gl.domElement.closest('.root')?.setAttribute('data-scene-ready', 'true');
  });
  return null;
}

/* ================= 分发 ================= */
export function GroundView({ id, simRef, ui, cam, onPick, pick, refs, riskPins = [] }) {
  const base = CAMCFG[id] || CAMCFG.wait;
  const mul = ui.rMul || 1;
  const cfg = mul === 1 ? base : { ...base, r: (base.r || 40) * mul, phi: Math.max(0.3, (base.phi || 0.72) * 0.92), topH: (base.topH || 40) * 1.7 };
  const cellY =
    id === 'entrance' ? (x, z) => (z < 0.2 ? 0 : z < 1.4 ? -0.3 : z < 10.1 ? -0.3 - clamp((z - 1.4) / 8.7, 0, 1) * 3.2 : -3.5)
    : id === 'vertical' ? (x) => (x < 9.6 ? -6 + clamp((x + 1.2) / 10.8, 0, 1) * 6 : 0)
    : undefined;
  const cellIn = id === 'carinside' ? (x, z) => Math.abs(z) < 1.45 && Math.abs(x) < 9.9 : undefined;
  return (
    <>
      <SceneReady />
      <CamRig mode={ui.mode} cfg={cfg} cam={cam} groundY={cellY} />
      <ambientLight intensity={0.72} />
      <hemisphereLight args={['#cfe0f5', '#0e151d', 0.75]} />
      <directionalLight position={[22, 34, 24]} intensity={1.45} color="#f4f8ff" />
      <directionalLight position={[-24, 16, -20]} intensity={0.5} color="#8fb2da" />
      {id === 'wait' && <WaitView ui={ui} />}
      {id === 'board' && <BoardView ui={ui} />}
      {id === 'island' && <IslandView ui={ui} />}
      {id === 'retrofit' && <RetrofitView ui={ui} simRef={simRef} />}
      {id === 'entrance' && <EntranceView ui={ui} simRef={simRef} />}
      {id === 'vertical' && <VerticalView ui={ui} />}
      {id === 'gates' && <GatesView ui={ui} />}
      {id === 'corridor' && <CorridorView ui={ui} />}
      {id === 'tunnel' && <TunnelView ui={ui} simRef={simRef} />}
      {id === 'carinside' && <CarInsideView ui={ui} simRef={simRef} />}
      <DefenseLayer simRef={simRef} />
      <CellGrid simRef={simRef} cellY={cellY} cellIn={cellIn} phase={ui.phase || 0} flash={ui.flash || 0} />
      {onPick && <PickLayer simRef={simRef} onPick={onPick} cellY={cellY} />}
      {refs && <Leader pick={pick} cellY={cellY} dotRef={refs.dot} svgRef={refs.svg} anchorRef={refs.anchor} />}
      {pick && <mesh position={[pick.x, (cellY ? cellY(pick.x, pick.z) : 0) + 0.08, pick.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.34, 0.46, 24]} />
        <meshBasicMaterial color="#ffd166" side={THREE.DoubleSide} toneMapped={false} transparent opacity={0.95} />
      </mesh>}
      {riskPins.map(p => <group key={p.id} position={[p.x, (cellY ? cellY(p.x, p.z) : 0), p.z]}>
        <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.06, 0.06, 1.8, 8]} /><meshBasicMaterial color="#f9b64b" toneMapped={false} /></mesh>
        <mesh position={[0, 1.9, 0]}><octahedronGeometry args={[0.3]} /><meshBasicMaterial color={p.severity >= 3 ? '#ff675b' : '#f9b64b'} toneMapped={false} /></mesh>
      </group>)}
      <Crowd simRef={simRef} />
      <RiskRing simRef={simRef} cellY={cellY} />
    </>
  );
}
