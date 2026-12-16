import type { ComponentType } from "react";
import type { SafeFlowTwinProps } from "./index.js";

declare const SafeFlowApp: ComponentType<SafeFlowTwinProps & { embedded?: boolean }>;
export default SafeFlowApp;
