export interface Basis { type: "规范" | "文献" | "假设"; text: string; refs: string[] }
export interface CheckItem {
  k: string; dim: string; label: string; unit: string; cuts: number[]; d?: number; critical?: boolean; basis: Basis;
}
export interface Dimension { id: string; name: string; weight: number; theory: string; refs: string[] }
export interface RatedItem extends CheckItem { value: number; level: number; grade: string }
export interface Assessment {
  score: number; grade: string; rawGrade: string; veto: RatedItem[]; items: RatedItem[]; assumed: number;
  dims: Array<Dimension & { items: RatedItem[]; score: number; grade: string }>;
  missing: Dimension[];
}
export const VERSION: string;
export const GRADES: string[];
export const GRADE_CUTS: number[];
export const REFS: Record<string, string>;
export const DIMENSIONS: Dimension[];
export const FRUIN_QUEUE: number[];
export const FRUIN_WALK: number[];
export const CHECKLIST: Record<string, CheckItem[]>;
export function levelOf(value: number, cuts: number[], higherIsBetter?: boolean): number | null;
export function gradeOf(score: number): string;
export function capGrade(grade: string, vetoed: boolean): string;
export function assess(sceneId: string, stats: { cmp: Record<string, number>; peak?: number } | null | undefined): Assessment;
