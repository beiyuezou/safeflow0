import { createServerFn } from "@tanstack/react-start";
import { checkAgentProfile } from "./agentverse.server";

// Public by design (the simulator has no accounts): it only ever looks up the single address
// pinned in src/partners/config.ts, so a caller cannot point it at another host.
export const checkSafeFlowAgent = createServerFn({ method: "GET" }).handler(() => checkAgentProfile());
