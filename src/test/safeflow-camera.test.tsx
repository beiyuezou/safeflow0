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