import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
// The copyable simulator intentionally ships JavaScript views without declarations.
// @ts-expect-error No declaration for this internal JavaScript view.
import { CamRig } from '../safeflow/views/CamRig.jsx';

const frame = vi.hoisted(() => ({ run: (_: unknown, _dt: number) => {} }));
const scene = { camera: new PerspectiveCamera(), gl: { domElement: document.createElement('canvas') } };
vi.mock('@react-three/fiber', () => ({
  useFrame: (fn: typeof frame.run) => { frame.run = fn; },
  useThree: () => scene,
}));
vi.mock('../safeflow/models.jsx', () => ({ Box: () => null }));
afterEach(cleanup);

describe('First-person WASD relative to the camera', () => {
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2, 0.73]) {
    for (const [key, axis, sign] of [
      ['w', 'forward', 1], ['s', 'forward', -1],
      ['a', 'right', -1], ['d', 'right', 1],
    ] as const) {
      it(`${key} moves ${sign > 0 ? 'along' : 'opposite'} ${axis} at yaw ${yaw}`, () => {
        const cam = { theta: 0, phi: 0.72, r: 40 };
        render(<CamRig mode="first" cam={cam} cfg={{
          target: [0, 1, 0], fp: { sx: 0, sz: 0, y: 1.62, x0: -100, x1: 100, z0: -100, z1: 100 },
        }} />);
        act(() => frame.run(null, 0));
        cam.theta = yaw - Math.PI;
        act(() => frame.run(null, 0));
        const before = scene.camera.position.clone();
        const forward = scene.camera.getWorldDirection(new Vector3()).setY(0).normalize();
        const right = forward.clone().cross(scene.camera.up).normalize();
        act(() => {
          window.dispatchEvent(new KeyboardEvent('keydown', { key }));
          frame.run(null, 0.25);
          window.dispatchEvent(new KeyboardEvent('keyup', { key }));
        });
        const movement = scene.camera.position.clone().sub(before);
        expect(movement.dot(axis === 'forward' ? forward : right)).toBeCloseTo(sign);
        expect(movement.dot(axis === 'forward' ? right : forward)).toBeCloseTo(0);
        const stopped = scene.camera.position.clone();
        act(() => frame.run(null, 0.25));
        expect(scene.camera.position.distanceTo(stopped)).toBe(0);
      });
    }
  }
});
describe('First-person start point and ground height', () => {
  const box = { y: 1.62, x0: -50, x1: 50, z0: -50, z1: 50 };
  const walk = (key: string, seconds: number) => act(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key }));
    frame.run(null, seconds);
    window.dispatchEvent(new KeyboardEvent('keyup', { key }));
  });

  it('moves to the new scene start point and walking range when the scene changes', () => {
    const cam = { theta: 0, phi: 0.72, r: 40 };
    const first = { target: [0, 1, 0], fp: { ...box, sx: -30, sz: 3 } };
    const second = { target: [0, 1, 0], fp: { ...box, sx: -7, sz: 0, x0: -8, x1: 8, z0: -1, z1: 1 } };
    const view = render(<CamRig mode="first" cam={cam} cfg={first} />);
    act(() => frame.run(null, 0));
    expect(scene.camera.position.toArray()).toEqual([-30, 1.62, 3]);
    view.rerender(<CamRig mode="first" cam={cam} cfg={second} />);
    act(() => frame.run(null, 0));
    expect(scene.camera.position.toArray()).toEqual([-7, 1.62, 0]);
    // Faces the scene centre (+X from the start point) and stays inside the new range.
    walk('w', 10);
    expect(scene.camera.position.x).toBeCloseTo(8);
    expect(Math.abs(scene.camera.position.z)).toBeLessThanOrEqual(1);
  });

  it('faces the scene centre again when the shared camera object is replaced', () => {
    const cfg = { target: [0, 1, 0], fp: { ...box, sx: -10, sz: 0 } };
    const view = render(<CamRig mode="first" cam={{ theta: 0, phi: 0.72, r: 40 }} cfg={cfg} />);
    act(() => frame.run(null, 0));
    view.rerender(<CamRig mode="first" cam={{ theta: 1.3, phi: 0.72, r: 40 }} cfg={cfg} />);
    act(() => frame.run(null, 0));
    const dir = scene.camera.getWorldDirection(new Vector3()).setY(0).normalize();
    expect(dir.x).toBeCloseTo(1);
    expect(dir.z).toBeCloseTo(0);
  });

  it('keeps eye height above the ground on slopes', () => {
    const cfg = { target: [10, 0, 0], fp: { ...box, sx: 0, sz: 0 } };
    const groundY = (x: number) => Math.max(0, x) * 0.5;
    render(<CamRig mode="first" cam={{ theta: 0, phi: 0.72, r: 40 }} cfg={cfg} groundY={groundY} />);
    act(() => frame.run(null, 0));
    expect(scene.camera.position.y).toBeCloseTo(1.62);
    walk('w', 1);
    act(() => frame.run(null, 1));
    expect(scene.camera.position.x).toBeCloseTo(4);
    expect(scene.camera.position.y).toBeCloseTo(4 * 0.5 + 1.62);
  });
});
