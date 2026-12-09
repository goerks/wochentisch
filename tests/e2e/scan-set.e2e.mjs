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

// visuelle-hilfen.md § 1.6: getöntes Ende-Feld (#EBEBEB) bei Wochenbeginn Abend, auch Graustufen-Foto und
// Schwarzweiss-Laserdruck (Punktraster). Vergleich vor der Tönung (gleiche Szenen, Raster ohne Tönung): 192/192.
test('Tönung Ende-Feld: 16 Bilder, je 3 Kärtchen im getönten Feld – Erkennung wie ohne Tönung', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  const names = fs.readdirSync(path.join(FIXTURES, 'toenung')).filter((f) => f.endsWith('.jpg')).map((f) => 'toenung/' + f.slice(0, -4));
  assert.equal(names.length, 16);
  let expected = 0;
  let found = 0;
  let endExp = 0;
  let endFound = 0;
  const wrong = [];
  for (const n of names) {
    const truth = JSON.parse(fs.readFileSync(path.join(FIXTURES, n + '.truth.json'), 'utf8')).expect;
    const r = await page.evaluate(async (n) => {
      const { scanFile } = await import('/js/ui/scan-client.js');
      const L = await import('/js/scan-logic.js');
      const blob = await (await fetch('/tests/fixtures/' + n + '.jpg')).blob();
      const res = await scanFile(blob);
      res.display?.close?.();
      const a = L.analyze(L.mergeDetections(res.levels), res);
      return { ok: a.ok, slots: a.slots || {} };
    }, n);
    assert.ok(r.ok, n + ': Raster nicht erkannt');
    for (const [slot, ids] of Object.entries(truth)) {
      const got = r.slots[slot] || [];
      const f = ids.filter((id) => got.includes(id)).length;
      expected += ids.length;
      found += f;
      if (slot === '0M') {
        endExp += ids.length;
        endFound += f;
      }
    }
    for (const [slot, ids] of Object.entries(r.slots)) for (const id of ids) if (!(truth[slot] || []).includes(id)) wrong.push(`${n}: Nr. ${id} in ${slot}`);
  }
  console.log(`Tönung: ${found}/${expected} Kärtchen, Ende-Feld ${endFound}/${endExp}`);
  assert.deepEqual(wrong, []);
  assert.equal(found, expected, 'Erkennungsrate darf gegenüber ohne Tönung (100 %) nicht sinken');
  await app.finish();
});

/** Erkennung eines Fixture-Bilds → { ok, code, slots } */
async function scanFixture(page, n) {
  return page.evaluate(async (n) => {
    const { scanFile } = await import('/js/ui/scan-client.js');
    const L = await import('/js/scan-logic.js');
    const blob = await (await fetch('/tests/fixtures/' + n + '.jpg')).blob();
    const res = await scanFile(blob);
    res.display?.close?.();
    const a = L.analyze(L.mergeDetections(res.levels), res);
    return { ok: a.ok, code: a.code, slots: a.slots || {} };
  }, n);
}

function score(truth, slots) {
  let expected = 0;
  let found = 0;
  const wrong = [];
  for (const [slot, ids] of Object.entries(truth)) {
    expected += ids.length;
    found += ids.filter((id) => (slots[slot] || []).includes(id)).length;
  }
  for (const [slot, ids] of Object.entries(slots)) for (const id of ids) if (!(truth[slot] || []).includes(id)) wrong.push(`Nr. ${id} in ${slot}`);
  return { expected, found, wrong };
}

// Iteration 5 (Druckvariante B, Code 13 mm): simulierter Fotoabstand (iPhone 12 MP, ≈ 26 mm KB), 42 Codes (jedes Feld voll).
test('Fotoabstand: alle 42 Codes bis 60 cm; alte kleine Kärtchen auf dem neuen Raster (Dokumentation)', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  const log = [];
  for (const cm of [30, 40, 50, 60, 70, 80]) {
    const n = 'abstand/d-' + cm;
    const truth = JSON.parse(fs.readFileSync(path.join(FIXTURES, n + '.truth.json'), 'utf8')).expect;
    const r = await scanFixture(page, n);
    const sc = r.ok ? score(truth, r.slots) : { expected: 42, found: 0, wrong: [] };
    log.push(`${cm} cm: ${r.ok ? sc.found + '/' + sc.expected : r.code}`);
    assert.deepEqual(sc.wrong, [], cm + ' cm: falsche Felder');
    if (cm <= 60) {
      assert.ok(r.ok, cm + ' cm: Raster erkannt');
      assert.equal(sc.found, sc.expected, cm + ' cm: alle Codes');
    }
  }
  const truth = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'abstand/alte-kaertchen.truth.json'), 'utf8')).expect;
  const r = await scanFixture(page, 'abstand/alte-kaertchen');
  const sc = score(truth, r.slots);
  log.push(`alte Kärtchen (Code 10 mm) auf neuem Raster: ${sc.found}/${sc.expected}, falsch ${sc.wrong.length}`);
  console.log('Fotoabstand: ' + log.join(' · '));
  assert.deepEqual(sc.wrong, [], 'alte Kärtchen: keine Falschzuordnung');
  await app.finish();
});

// Iteration 5 (Gerätetest: untere Eckmarker abgeschnitten): Homographie aus allen Eckpunkten, ab 2 Eckmarkern
test('Fehlende Eckmarker: 2 bzw. 3 Ecken (auch 25° geneigt, Graustufen) → alle Kärtchen im richtigen Feld, Hinweis', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  const log = [];
  for (const n of ['scan-zwei-ecken', 'scan-unten-ab-25', 'scan-drei-ecken-25', 'scan-zwei-ecken-grau']) {
    const t = JSON.parse(fs.readFileSync(path.join(FIXTURES, n + '.truth.json'), 'utf8'));
    const r = await page.evaluate(async (n) => {
      const { scanFile } = await import('/js/ui/scan-client.js');
      const L = await import('/js/scan-logic.js');
      const blob = await (await fetch('/tests/fixtures/' + n + '.jpg')).blob();
      const res = await scanFile(blob);
      res.display?.close?.();
      const a = L.analyze(L.mergeDetections(res.levels), res);
      return { ok: a.ok, code: a.code, slots: a.slots || {}, missing: a.missing, resid: a.residualMm };
    }, n);
    assert.ok(r.ok, n + ': ' + r.code);
    assert.deepEqual(r.missing, t.missingCorners, n + ': fehlende Ecken gemeldet');
    const sc = score(t.expect, r.slots);
    log.push(`${n}: ${sc.found}/${sc.expected}, Rest ${r.resid.toFixed(2)} mm`);
    assert.deepEqual(sc.wrong, [], n + ': keine Falschzuordnung');
    assert.equal(sc.found, sc.expected, n + ': alle Kärtchen');
  }
  console.log('Fehlende Ecken: ' + log.join(' · '));
  await app.finish();
});
