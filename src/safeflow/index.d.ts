import type { ComponentType, CSSProperties } from "react";
import type { Lang } from "./i18n.js";
import type { Flow, ParamValue, StationReport } from "./report.js";

export type SafeFlowView = "orbit" | "top" | "close" | "first";
export interface SafeFlowTwinProps {
  /** Scene id from sceneList(); the host can change it at any time. */
  scene?: string;
  flow?: Flow;
  /** Overrides for the scene's parameters, e.g. { screen: "none" }. Unknown keys are ignored. */
  params?: Record<string, ParamValue>;
  lang?: Lang;
  view?: SafeFlowView;
  showBrand?: boolean;
  /** Show the scene rail and drawer so people can switch scenes themselves. */
  showScenes?: boolean;
  /** Called whenever the live assessment changes (at most about three times a second). */
  onReport?: (report: StationReport) => void;
  onSceneChange?: (scene: string) => void;
  /** Optional host-owned community markers; never used in simulation scores. */
  riskPins?: Array<{ id: string; x: number; z: number; severity: number }>;
  /** Called on a valid ground click instead of the simulation detail picker when provided. */
  onSpacePick?: (point: { scene: string; x: number; z: number }) => void;
  className?: string;
  style?: CSSProperties;
}
export const SafeFlowTwin: ComponentType<SafeFlowTwinProps>;
export const SafeFlowApp: ComponentType<SafeFlowTwinProps & { embedded?: boolean }>;
export { LANGS, getLang, setLang, useLang } from "./i18n.js";
export type { Lang } from "./i18n.js";
export * from "./headless.js";
