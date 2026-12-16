import type { Grid } from "./engine.js";

export interface Point {
  x: number;
  z: number;
}
export interface Pillar extends Point {
  r: number;
}
export interface BlindMap {
  mask: Uint8Array;
  cells: Point[];
  total: number;
  pct: number;
}

export const WALK_SPEED: number;
export const PUSH_REACH: number;
export function sosPoints(x0: number, x1: number, spacing: number, z?: number): Point[];
export function nearestDist(x: number, z: number, points: Point[]): number;
export function reachSeconds(distance: number): number;
export function isBlind(x: number, z: number, cams: Point[], cols: Pillar[]): boolean;
export function blindMap(
  grid: Grid,
  cams: Point[],
  cols: Pillar[],
  inside?: (x: number, z: number) => boolean,
): BlindMap;
export function barrierName(screen: unknown): string | null;
export function pushExposed(edgeDist: number, screen: string): boolean;
export function defenseExtra(input: { exposed: boolean; blind: boolean; sosDist: number }): number;
