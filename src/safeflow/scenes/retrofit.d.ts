export interface SceneStats {
  cmp: Record<string, number>;
  top: { x: number; z: number; count: number; risk: number };
}

export default class RetrofitSim {
  constructor(flow: string, params: Record<string, unknown>);
  stats: SceneStats;
  step(delta: number): void;
  signal(): { approaching: boolean; stopped: boolean; lift: number };
}
