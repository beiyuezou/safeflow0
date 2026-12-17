import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { prepareSubmission } from '../community/model';
import { translate } from '../safeflow/i18n.js';
const valid = () => ({scene_id:'wait', x:3, z:2, location:'Demo station, north stair', observed_at:new Date().toISOString(),risk_type:'blind',severity:3,consent:true});
describe('Community report rules', () => {
 it('stores spatial position, observation time and perceived severity separately as pending', () => { const input=valid(); const {consent: _consent,...fields}=input; expect(prepareSubmission(input)).toEqual({...fields,status:'pending'}); });
 it('requires explicit public-sharing consent', () => { expect(() => prepareSubmission({...valid(), consent:false})).toThrow(); });
 it('rejects future observation times', () => { expect(() => prepareSubmission({...valid(), observed_at:'2099-01-01T00:00:00.000Z'})).toThrow(); });
 it('rejects unknown scenes', () => { expect(() => prepareSubmission({...valid(),scene_id:'real-station'})).toThrow(); });
 it('rejects out-of-range severity and coordinates', () => { for(const patch of [{severity:5},{x:Infinity},{z:201}]) expect(() => prepareSubmission({...valid(),...patch})).toThrow(); });
 it('limits landmark text', () => { expect(() => prepareSubmission({...valid(), location:'a'.repeat(121)})).toThrow(); });
 it('translates all new screen strings', () => {
  for(const file of ['community/model.ts','community/RiskPanel.tsx','macro/MacroShell.tsx']) {
   const src=readFileSync(resolve(__dirname,'..',file),'utf8');
   for(const match of src.matchAll(/'([^'\n]*[\u3400-\u9fff][^'\n]*)'/g)) if (match[1] !== '中文') expect(translate(match[1],undefined,'en')).not.toMatch(/[\u3400-\u9fff]/);
  }
 });
});
