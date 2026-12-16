import type { Assessment } from "./standard.js";

export interface CycleResult {
  cmp: Record<string, number>;
  peak?: number;
  snap: Array<{ x: number; z: number; exposed: boolean; blind: boolean }> | null;
  layout: Record<string, unknown> | null;
}
export interface CrimeWindow {
  blocked: boolean;
  barrier: string | null;
  attack: number | null;
  response: number;
  window: number;
  blind: number;
  hidden: number;
}
export interface Rated extends CycleResult { params: Record<string, unknown>; window: CrimeWindow; audit: Assessment }
export interface Effect { k: string; label: string; unit: string; base: number; cur: number; pct: number | null }
export interface Proposal {
  flow: string;
  base: Rated;
  now: Rated;
  kpis: Array<Effect & { baseNote: string; curNote: string }>;
  diagnosis: Array<{ k: string; label: string; grade: string; value: number; unit: string; critical: boolean; text: string }>;
  measures: Array<{ id: string; name: string; tier: string; cost: number; adopted: boolean; status: string; effects: Effect[]; side: Array<{ k: string; base: number; cur: number }>; scoreAlone: number }>;
  stages: Array<{ id: string; name: string; params: Record<string, unknown>; audit: Assessment; cmp: Record<string, number>; window: CrimeWindow; step: number; gain: number; cost: number; current: boolean }>;
  windowModel: { pushAction: number; bufferDepth: number; approachSpeed: number };
  windowRows: Array<CrimeWindow & { id: string; name: string; note: string; current: boolean }>;
  recommended: string;
  residual: Array<{ k: string; label: string; grade: string; value: number; covered: boolean; text: string }>;
  unmodeled: string[];
  gain: number;
  vetoBase: boolean;
  vetoNow: boolean;
  unchanged: boolean;
  cycle: number;
  runs: number;
}
export const COST_LEVELS: string[];
export const WINDOW_MODEL: { pushAction: number; bufferDepth: number; approachSpeed: number };
export const PLANS: Record<string, unknown>;
export function crimeWindow(params: Record<string, unknown>, cmp: Record<string, number>): CrimeWindow;
export function improvement(base: number, cur: number, higherIsBetter?: boolean): number | null;
export function worstCycle(def: unknown, flow: string, params: Record<string, unknown>, opts?: { dt?: number; seconds?: number; snapKey?: string }): CycleResult;
export function buildProposal(def: unknown, flow: string, params: Record<string, unknown>): Proposal | null;
