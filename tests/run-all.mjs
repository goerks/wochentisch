// Startet alle Tests: Unit-Tests (Europe/Zurich und America/New_York) und E2E (Playwright, Chrome).
// Aufruf: node tests/run-all.mjs [--unit | --e2e | --qa] [weitere Dateien/Muster für E2E]
// --qa: zusätzlich die QA-Suite des Testers (tests/qa/, ca. 20 min); ohne Option nicht enthalten.
// --journey: nur der Gesamt-Durchlauf tests/journey/journey.mjs (iPhone/iPad × Montag/Freitag, ca. 7 min, braucht python3 + OpenCV + pdftoppm).
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const qa = args.includes('--qa');
const journey = args.includes('--journey');
const only = args.find((a) => a === '--unit' || a === '--e2e');
const extra = args.filter((a) => !a.startsWith('--'));
const results = [];

function run(label, cmdArgs, env = {}) {
  console.log(`\n=== ${label} ===`);
  const r = spawnSync(process.execPath, cmdArgs, { cwd: ROOT, stdio: 'inherit', env: { ...process.env, ...env } });
  results.push([label, r.status === 0]);
  return r.status === 0;
}

if (journey) {
  run('Journey (tests/journey)', ['tests/journey/journey.mjs'], { TZ: 'Europe/Zurich' });
} else {
  if (only !== '--e2e') {
    run('Unit-Tests (TZ=Europe/Zurich)', ['--test', 'tests/unit/**/*.test.mjs'], { TZ: 'Europe/Zurich' });
    run('Unit-Tests dates/ics/planweek (TZ=America/New_York)', ['--test', 'tests/unit/dates.test.mjs', 'tests/unit/ics.test.mjs', 'tests/unit/planweek.test.mjs'], { TZ: 'America/New_York' });
  }
  if (only !== '--unit') {
    run('E2E (Playwright, Chrome)', ['--test', '--test-concurrency=1', '--test-timeout=600000', ...(extra.length ? extra : ['tests/e2e/**/*.e2e.mjs'])], { TZ: 'Europe/Zurich' });
  }
}
if (qa) {
  for (const f of ['flows-a', 'flows-b', 'flows-c', 'explorativ']) run(`QA ${f} (tests/qa)`, [`tests/qa/${f}.mjs`], { TZ: 'Europe/Zurich' });
}

console.log('\n=== Zusammenfassung ===');
for (const [l, ok] of results) console.log(`${ok ? 'OK    ' : 'FEHLER'}  ${l}`);
process.exit(results.every(([, ok]) => ok) ? 0 : 1);
