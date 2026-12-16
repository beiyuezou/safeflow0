export interface SceneDef {
  id: string;
  name: string;
  params: Array<{ k: string; def?: unknown }>;
  worst: Record<string, unknown>;
  build(flow: string, params: Record<string, unknown>): {
    stats: { cmp: Record<string, number>; peak?: number };
    step(delta: number): void;
  };
}
export const SCENES: SceneDef[];
