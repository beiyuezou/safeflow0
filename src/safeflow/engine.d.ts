export interface AgentPosition {
  x: number;
  z: number;
  dir?: number;
}

export interface GridCell {
  ix: number;
  iz: number;
  k: number;
  cx: number;
  cz: number;
}

export interface RiskCell {
  x: number;
  z: number;
  count: number;
  risk: number;
}

export const clamp: (value: number, min: number, max: number) => number;
export const lerp: (from: number, to: number, amount: number) => number;
export function mulberry32(seed: number): () => number;

export class Grid {
  constructor(x0: number, x1: number, z0: number, z1: number);
  ox: number;
  oz: number;
  nx: number;
  nz: number;
  f: Float32Array;
  valid: Uint8Array;
  clear(): void;
  hit(x: number, z: number): number;
  cell(x: number, z: number): GridCell;
  density(x: number, z: number): number;
}

export const DC: string[];
export function densityColor(count: number): string;
export function riskScore(density: number, extra?: number): number;
export function topCell(
  grid: Grid,
  extraFn?: (x: number, z: number, density: number) => number,
): RiskCell;
export function moveTo(
  agent: AgentPosition,
  targetX: number,
  targetZ: number,
  delta: number,
  speed: number,
  epsilon?: number,
): boolean;
export function separate(agents: AgentPosition[], delta: number, minimumDistance?: number): void;
