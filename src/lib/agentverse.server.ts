import { FETCH_AGENT } from '../partners/config';

export type AgentProfile =
  | { ok: true; address: string; name: string; shortDescription: string; readmeLength: number; ms: number }
  | { ok: false; reason: 'missing_address' | 'no_agent' | 'error' };

const PROFILE_BASE = 'https://agentverse.ai/v1/agents';
// Bech32 data part: no 1, b, i or o.
const ADDRESS_RE = /^agent1q[02-9acdefghjklmnpqrstuvwxyz]{40,120}$/;

// Verifies the one agent pinned in src/partners/config.ts through Agentverse's public profile endpoint.
// The address is never taken from the caller, so this cannot be used to probe arbitrary hosts.
export async function checkAgentProfile(fetcher: typeof fetch = fetch, timeoutMs = 12000): Promise<AgentProfile> {
  const address = FETCH_AGENT.address;
  if (!ADDRESS_RE.test(address)) return { ok: false, reason: 'missing_address' };
  const started = performance.now();
  try {
    const res = await fetcher(`${PROFILE_BASE}/${address}/profile`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status === 404) return { ok: false, reason: 'no_agent' };
    if (!res.ok) return { ok: false, reason: 'error' };
    const data = (await res.json()) as { name?: unknown; short_description?: unknown; readme?: unknown };
    return {
      ok: true,
      address,
      name: typeof data.name === 'string' ? data.name : '',
      shortDescription: typeof data.short_description === 'string' ? data.short_description : '',
      readmeLength: typeof data.readme === 'string' ? data.readme.length : 0,
      ms: performance.now() - started,
    };
  } catch {
    return { ok: false, reason: 'error' };
  }
}
