// Runs the SafeFlow ten-scene audit inside a Luxor Sandbox (a fresh Linux VM) with the
// Luxor SDK, then saves the outcome to src/partners/luxor-run.json, which the app shows.
//
//   LUXOR_API_KEY=lx_... bun scripts/luxor-audit.mjs
//
// The key is read from the environment only; never commit it.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { LuxorSandbox, stdoutText, stderrText } from '@luxorai/sandbox';

if (!process.env.LUXOR_API_KEY && !process.env.LUXOR_AUTH_TOKEN) {
  console.error('Set LUXOR_API_KEY (starts with lx_) before running.');
  process.exit(1);
}
const bundle = '/tmp/safeflow-audit.bundle.mjs';
execFileSync('bun', ['build', 'scripts/sandbox-audit.mjs', '--target=node', '--outfile', bundle], { stdio: 'inherit' });

const guestPath = '/home/tenki/safeflow-audit.mjs';
const command = `node ${guestPath}`;
const setup = 'command -v node >/dev/null 2>&1 || { curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - >/dev/null 2>&1 && sudo apt-get install -y nodejs >/dev/null 2>&1; }';

const startedAt = new Date().toISOString();
const t0 = Date.now();
const client = new LuxorSandbox();
const session = await client.create({ name: 'safeflow-audit', cpuCores: 2, memoryMb: 2048, maxDurationMs: 10 * 60 * 1000 });
try {
  const bootMs = Date.now() - t0;
  await session.writeFile(guestPath, readFileSync(bundle, 'utf8'));
  const result = await session.exec('bash', { args: ['-lc', `${setup}; echo "guest: $(uname -sr) · node $(node -v)"; ${command}`] });
  const out = stdoutText(result);
  if (result.exitCode !== 0) throw new Error(`Sandbox command exited ${result.exitCode}: ${stderrText(result).slice(-600)}`);
  const lines = out.trim().split('\n');
  const json = lines.find((l) => l.startsWith('SAFEFLOW_AUDIT_JSON '));
  if (!json) throw new Error('The sandbox run printed no audit result.');
  const run = {
    status: 'done',
    provider: 'Luxor Sandbox',
    sdk: '@luxorai/sandbox',
    sessionId: session.id,
    startedAt,
    bootMs,
    durationMs: Date.now() - t0,
    command,
    exitCode: result.exitCode,
    log: lines.filter((l) => !l.startsWith('SAFEFLOW_AUDIT_JSON ')),
    results: JSON.parse(json.slice('SAFEFLOW_AUDIT_JSON '.length)),
  };
  writeFileSync('src/partners/luxor-run.json', JSON.stringify(run, null, 2) + '\n');
  console.log(out);
  console.log(`Saved src/partners/luxor-run.json (session ${session.id}, ${run.durationMs} ms).`);
} finally {
  await session.close();
}
