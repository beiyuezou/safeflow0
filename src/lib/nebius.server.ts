import { sceneList } from "../safeflow/headless.js";
import { NEBIUS } from "../partners/config";
import { toolReport } from "../partners/tool";

export type ReviewInput = { scene: string; flow: "peak" | "off"; params: Record<string, string>; lang: "en" | "zh" };
export type ReviewResult =
  | { ok: true; text: string; model: string; ms: number; promptTokens: number; completionTokens: number; totalTokens: number; costUsd: number }
  | { ok: false; reason: "missing_key" | "invalid_scene" | "failed" };

export function buildMessages(input: ReviewInput) {
  const report = toolReport(input.scene, input.flow, input.params);
  if (!report.ok) return null;
  const options = sceneList().find((s) => s.id === input.scene)?.params.map((p) => ({ key: p.key, label: p.label.en, options: p.options.map((o) => o.label.en) }));
  const system = [
    "You review metro station layouts for spatial safety (CPTED, crowding, help reach).",
    "The figures you receive are SIMULATED comparison values from SafeFlow, not measurements of a real station.",
    "Use only the numbers given. Never invent figures, and never claim a reduction in crime or a guaranteed prevention.",
    `Answer in ${input.lang === "zh" ? "Simplified Chinese" : "English"}, plain text, at most 110 words, as exactly three short lines:`,
    "1) the weakest point in the current configuration, 2) the single most effective next measure among the listed settings, 3) the risk that remains.",
  ].join(" ");
  const user = JSON.stringify({ scene: report.name.en, flow: report.flow, current: report.current, noProtectionBaseline: report.baseline, adjustableSettings: options });
  return [{ role: "system", content: system }, { role: "user", content: user }];
}

export async function reviewScene(input: ReviewInput, apiKey: string | undefined, fetchImpl: typeof fetch = fetch): Promise<ReviewResult> {
  if (!apiKey) return { ok: false, reason: "missing_key" };
  const messages = buildMessages(input);
  if (!messages) return { ok: false, reason: "invalid_scene" };
  const started = Date.now();
  try {
    const res = await fetchImpl(`${NEBIUS.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: NEBIUS.model, messages, temperature: 0.3, max_tokens: NEBIUS.maxTokens }),
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) { console.error("Nebius request failed", res.status, (await res.text()).slice(0, 300)); return { ok: false, reason: "failed" }; }
    const json = (await res.json()) as { model?: string; choices?: Array<{ message?: { content?: string } }>; usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number } };
    const ms = Date.now() - started;
    const text = json.choices?.[0]?.message?.content?.trim();
    if (!text) return { ok: false, reason: "failed" };
    const promptTokens = json.usage?.prompt_tokens ?? 0, completionTokens = json.usage?.completion_tokens ?? 0;
    return {
      ok: true, text, model: json.model ?? NEBIUS.model, ms, promptTokens, completionTokens,
      totalTokens: json.usage?.total_tokens ?? promptTokens + completionTokens,
      costUsd: (promptTokens * NEBIUS.inputUsdPerMillion + completionTokens * NEBIUS.outputUsdPerMillion) / 1e6,
    };
  } catch (error) {
    console.error("Nebius request error", error instanceof Error ? error.message : error);
    return { ok: false, reason: "failed" };
  }
}
