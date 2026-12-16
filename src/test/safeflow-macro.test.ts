import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NODES, baseline, comparison } from '../macro/model';
import { stationReport } from '../safeflow/headless.js';
import { EN } from '../safeflow/i18n-en.js';

describe('independent macro demonstration', () => {
  it('maps all fictional nodes to existing simulated scene baselines', () => {
    for (const node of NODES) {
      const report = baseline(node.id);
      expect(report.scene).toBe(node.scene);
      expect(report.simulated).toBe(true);
      expect(report.sampling).toBe('worst-of-cycle');
    }
  });
  it('re-samples returned protective settings rather than treating instant readings as a cycle result', () => {
    const live = { ...stationReport('retrofit', { params: { screen: 'full' } })!, sampling: 'live' as const, score: -100 };
    const result = comparison('A', live)!;
    expect(result.sampling).toBe('worst-of-cycle');
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.window?.blocked).toBe(true);
    expect(result.params['screen']).toBe('full');
  });
  it('never assigns another scene to the active station', () => {
    expect(comparison('A', stationReport('island'))).toBeNull();
    expect(comparison('A', null)).toBeNull();
  });
  it('compares the same flow after an off-peak return', () => {
    const result = comparison('A', stationReport('retrofit', { flow: 'off' }))!;
    expect(baseline('A', result.flow).flow).toBe(result.flow);
    expect(result.flow).toBe('off');
  });
  it('has English for every new Chinese label', () => {
    const strings: string[] = NODES.flatMap(n => [n.name, n.issue]);
    const code = readFileSync(resolve(__dirname, '../macro/MacroShell.tsx'), 'utf8');
    for (const m of code.matchAll(/t\('([^']+)'\)/g)) strings.push(m[1]!);
    expect(strings.filter(s => !(s in EN))).toEqual([]);
  });
});
