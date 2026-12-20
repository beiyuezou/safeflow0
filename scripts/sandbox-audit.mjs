// Runs INSIDE the Luxor sandbox (bundled by scripts/luxor-audit.mjs): assesses all ten
// SafeFlow scenes headlessly, with no protective measures and with the default measures.
import { SCENES, stationReport } from '../src/safeflow/headless.js';

const plain = (o) => Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v)));
const rows = SCENES.map((def) => {
  const base = stationReport(def.id, { flow: 'peak', params: plain(def.worst) });
  const now = stationReport(def.id, { flow: 'peak' });
  console.log(`${def.id.padEnd(10)} baseline ${base.grade} ${String(base.score).padStart(3)}  ->  default ${now.grade} ${String(now.score).padStart(3)}`);
  return { scene: def.id, name: now.name, baseline: { grade: base.grade, score: base.score }, current: { grade: now.grade, score: now.score } };
});
console.log('SAFEFLOW_AUDIT_JSON ' + JSON.stringify(rows));
