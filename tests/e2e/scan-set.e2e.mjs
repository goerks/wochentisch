// Erkennungs-Fixture-Satz NFR-07–09: ≥ 98 % erkannt, 0 falsche Nummern, 0 falsche Felder, Reihenfolge korrekt.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { V, setup, teardown, openApp, FIXTURES } from './helpers.mjs';

before(setup);
after(teardown);

test('Fixture-Satz NFR-07/08/09 (24 Bilder) und Graustufen (NFR-22)', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  const names = fs
    .readdirSync(path.join(FIXTURES, 'set'))
    .filter((f) => f.endsWith('.jpg'))
    .map((f) => 'set/' + f.slice(0, -4))
    .concat(['scan-grau', 'scan-schraeg', 'scan-hochkant-exif']);
  let expected = 0;
  let found = 0;
  const wrong = [];
  const times = [];
  for (const n of names) {
    const truth = JSON.parse(fs.readFileSync(path.join(FIXTURES, n + '.truth.json'), 'utf8')).expect;
    const r = await page.evaluate(async (n) => {
      const { scanFile } = await import('/js/ui/scan-client.js');
      const L = await import('/js/scan-logic.js');
      const blob = await (await fetch('/tests/fixtures/' + n + '.jpg')).blob();
      const t0 = Date.now();
      const res = await scanFile(blob);
      res.display?.close?.();
      const a = L.analyze(L.mergeDetections(res.levels), res);
      return { ok: a.ok, slots: a.slots || {}, ms: Date.now() - t0 };
    }, n);
    times.push(r.ms);
    assert.ok(r.ok, n + ': Raster nicht erkannt');
    for (const [slot, ids] of Object.entries(truth)) {
      expected += ids.length;
      const got = r.slots[slot] || [];
      // Reihenfolge: erkannte Teilfolge muss der erwarteten Reihenfolge folgen
      const sub = ids.filter((id) => got.includes(id));
      assert.deepEqual(got.filter((id) => ids.includes(id)), sub, `${n} ${slot}: Reihenfolge`);
      found += sub.length;
    }
    for (const [slot, ids] of Object.entries(r.slots)) for (const id of ids) if (!(truth[slot] || []).includes(id)) wrong.push(`${n}: Nr. ${id} in ${slot}`);
  }
  const rate = found / expected;
  console.log(`Fixture-Satz: ${found}/${expected} Kärtchen (${(rate * 100).toFixed(1)} %)`);
  assert.deepEqual(wrong, [], 'falsche Nummern oder Felder');
  assert.ok(rate >= 0.98, 'Erkennungsrate ' + rate);
  assert.ok(expected >= 300);
  await app.finish();
});
