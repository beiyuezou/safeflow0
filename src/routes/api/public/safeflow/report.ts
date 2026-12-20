import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { sceneList } from "../../../../safeflow/headless.js";
import { toolReport } from "../../../../partners/tool";

// Public, read-only: returns simulated SafeFlow assessments only (no stored or personal data).
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Cache-Control": "public, max-age=60",
};
const query = z.object({
  scene: z.string().max(20).optional(),
  flow: z.enum(["peak", "off"]).default("peak"),
});

export const Route = createFileRoute("/api/public/safeflow/report")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers }),
      GET: async ({ request }) => {
        const search = new URL(request.url).searchParams;
        const parsed = query.safeParse({ scene: search.get("scene") ?? undefined, flow: search.get("flow") ?? undefined });
        if (!parsed.success) return Response.json({ ok: false, error: "invalid_query" }, { status: 400, headers });
        if (!parsed.data.scene) {
          return Response.json({ ok: true, simulated: true, scenes: sceneList().map((s) => ({ id: s.id, name: s.name, params: s.params.map((p) => ({ key: p.key, label: p.label, options: p.options.map((o) => o.value) })) })) }, { headers });
        }
        const raw: Record<string, string> = {};
        for (const [key, value] of search) if (key !== "scene" && key !== "flow" && key.length <= 20 && value.length <= 20) raw[key] = value;
        const result = toolReport(parsed.data.scene, parsed.data.flow, raw);
        return Response.json(result, { status: result.ok ? 200 : 400, headers });
      },
    },
  },
});
