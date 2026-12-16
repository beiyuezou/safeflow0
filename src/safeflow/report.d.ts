import type { CrimeWindow } from "./proposal.js";
import type { SceneDef } from "./scenes/index.js";

export interface Bilingual { zh: string; en: string }
export type Flow = "peak" | "off";
export type ParamValue = string | number | boolean;
export interface ReportMetric {
  key: string; label: Bilingual; unit: Bilingual; value: number | null; grade: string; critical: boolean; basis: Bilingual;
}
export interface StationReport {
  version: number;
  simulated: true;
  sampling: "live" | "worst-of-cycle";
  scene: string;
  name: Bilingual;
  flow: Flow;
  params: Record<string, ParamValue>;
  grade: string;
  score: number;
  capped: boolean;
  cappedBy: string[];
  assumedItems: number;
  peakDensity: number | null;
  hotspot: { x: number | null; z: number | null; count: number | null; risk: number | null } | null;
  metrics: ReportMetric[];
  window: CrimeWindow | null;
}
export interface SceneEntry {
  id: string;
  name: Bilingual;
  summary: Bilingual;
  hasProposal: boolean;
  params: Array<{ key: string; label: Bilingual; type: "toggle" | "choice"; default: ParamValue; options: Array<{ value: ParamValue; label: Bilingual }> }>;
}
export const REPORT_VERSION: number;
export function defaultParams(def: SceneDef): Record<string, ParamValue>;
export function sceneList(): SceneEntry[];
export function liveReport(def: SceneDef, flow: Flow, params: Record<string, ParamValue>, stats: unknown): StationReport;
export function stationReport(sceneId: string, options?: { flow?: Flow; params?: Record<string, ParamValue> }): StationReport | null;
