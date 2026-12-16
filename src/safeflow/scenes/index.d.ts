export interface SceneParam {
  k: string;
  t: string;
  label: string;
  opts?: Array<[string | number, string]>;
  def?: unknown;
}
export interface SceneSim {
  stats: { cmp: Record<string, number>; peak?: number; nums: Array<{ label: string; value: string | number; unit?: string; warn?: boolean }> };
  grid: { ox: number; oz: number; nx: number; nz: number };
  step(delta: number): void;
  info?(x: number, z: number): Array<{ label: string; value: string | number; unit?: string }>;
}
export interface SceneDef {
  id: string;
  name: string;
  sub: string;
  params: SceneParam[];
  cmp: Array<{ k: string; label: string; unit: string; d: number }>;
  worst: Record<string, unknown>;
  build(flow: string, params: Record<string, unknown>): SceneSim;
}
export const SCENES: SceneDef[];
