import { describe, expect, it, vi } from 'vitest';
import { coerceParams, toolReport } from '../partners/tool';
import { buildMessages, reviewScene } from '../lib/nebius.server';
import { checkAgentProfile } from '../lib/agentverse.server';
import { FETCH_AGENT, NEBIUS } from '../partners/config';

const input = { scene: 'retrofit', flow: 'peak' as const, params: { screen: 'half' }, lang: 'en' as const };
describe('partner simulation tool', () => {
  it('uses only settings offered by the scene and reports invalid values', () => {
    expect(coerceParams('retrofit', { mirror: 'on', sos: 'last', nope: 'x' })).toEqual({ params: { mirror: true, sos: 15 }, ignored: ['nope'], invalid: [] });
    expect(coerceParams('retrofit', { screen: 'magic' })?.invalid).toEqual(['screen']);
  });
  it('returns a simulated same-flow comparison rather than measured data', () => {
    const r = toolReport('retrofit', 'peak', { screen: 'half' });
    expect(r.ok).toBe(true);
    if (!r.ok) throw new Error('expected report');
    expect(r.simulated).toBe(true); expect(r.sampling).toBe('worst-of-cycle');
    expect(r.baseline.grade).toBe('E'); expect(r.baseline.score).toBe(16);
    expect(r.current.grade).toBe('C'); expect(r.current.score).toBe(68);
  });
  it('rejects unknown scenes and unsupported values', () => {
    expect(toolReport('fake', 'peak', {}).ok).toBe(false);
    expect(toolReport('retrofit', 'peak', { screen: 'magic' }).ok).toBe(false);
  });
});
describe('Nebius review', () => {
  it('does not call a paid provider without a key', async () => {
    const fetcher = vi.fn();
    expect(await reviewScene(input, undefined, fetcher)).toEqual({ ok: false, reason: 'missing_key' });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('generates the prompt from simulated values, not caller narrative', () => {
    const m = buildMessages(input);
    expect(m?.[0]?.content).toContain('SIMULATED');
    expect(m?.[1]?.content).toContain('noProtectionBaseline');
  });
  it('reports returned model and real token counts, computes catalogue cost', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ model: NEBIUS.model, choices: [{ message: { content: 'Review' } }], usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 } })));
    const r = await reviewScene(input, 'test-key', fetcher);
    expect(r.ok).toBe(true);
    if (!r.ok) throw new Error('expected review');
    expect(r.totalTokens).toBe(150); expect(r.costUsd).toBeCloseTo(0.000025); expect(r.model).toBe(NEBIUS.model);
    expect(JSON.parse(String(fetcher.mock.calls[0]?.[1]?.body)).max_tokens).toBe(420);
  });
});
describe('Fetch.ai agent registration', () => {
  it('pins one bech32 Agentverse address and a profile link for that same address', () => {
    expect(FETCH_AGENT.address).toMatch(/^agent1q[02-9acdefghjklmnpqrstuvwxyz]{40,120}$/);
    expect(FETCH_AGENT.profileUrl).toContain(FETCH_AGENT.address);
    expect(FETCH_AGENT.asiOneUrl).toBe('');
  });
  it('reports the name Agentverse actually returns for that address', async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ name: 'SafeFlow Subway Safety', short_description: 'Subway safety assistant', readme: 'x'.repeat(851) })));
    const r = await checkAgentProfile(fetcher);
    expect(r.ok).toBe(true);
    if (!r.ok) throw new Error('expected a profile');
    expect(r.name).toBe('SafeFlow Subway Safety');
    expect(r.readmeLength).toBe(851);
    expect(String(fetcher.mock.calls[0]?.[0])).toContain(FETCH_AGENT.address);
  });
  it('says there is no agent when Agentverse answers 404', async () => {
    expect(await checkAgentProfile(vi.fn().mockResolvedValue(new Response('', { status: 404 })))).toEqual({ ok: false, reason: 'no_agent' });
  });
  it('invents nothing when the lookup fails', async () => {
    expect(await checkAgentProfile(vi.fn().mockRejectedValue(new Error('down')))).toEqual({ ok: false, reason: 'error' });
  });
});
