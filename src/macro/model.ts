import { SCENES, stationReport } from '../safeflow/headless.js';
import type { Flow, StationReport } from '../safeflow/report.js';

export const NODES = [
  { id: 'A', scene: 'retrofit', name: '示例站 A', issue: '无防护边缘', x: 230, y: 310 },
  { id: 'B', scene: 'island', name: '示例站 B', issue: '立柱视线盲区', x: 480, y: 180 },
  { id: 'C', scene: 'wait', name: '示例站 C', issue: '求助点可达性', x: 750, y: 340 },
] as const;
export type NodeId = (typeof NODES)[number]['id'];
export function baseline(id: NodeId, flow: Flow = 'peak') {
  const node = NODES.find(n => n.id === id)!;
  const def = SCENES.find(s => s.id === node.scene)!;
  return stationReport(node.scene, { flow, params: Object.fromEntries(Object.entries(def.worst).filter((entry): entry is [string, string | number | boolean] => ['string', 'number', 'boolean'].includes(typeof entry[1]))) })!;
}
// Re-sample the selected configuration using the same basis as the overview baseline.
export function comparison(id: NodeId, live: StationReport | null) {
  const node = NODES.find(n => n.id === id)!;
  if (!live || live.scene !== node.scene || !live.simulated) return null;
  return stationReport(node.scene, { flow: live.flow, params: live.params });
}
