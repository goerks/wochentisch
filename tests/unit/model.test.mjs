import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { APP_ID, SCHEMA, migrate, normalize, parseImport, payload, sampleState, serializeExport, emptyState } from '../../js/model.js';
import { checkInvariants } from './_invariants.mjs';

const fixture = (n) => fs.readFileSync(new URL(`../fixtures/${n}`, import.meta.url), 'utf8');

test('sampleState: 36 Gerichte, Nr. 0–35 wie §5.1, Beispielwoche', () => {
  const s = sampleState();
  assert.equal(s.app, APP_ID);
  assert.equal(s.dishes.length, 36);
  assert.deepEqual(s.dishes.map((d) => d.card), [...Array(36).keys()]);
  const no = (n) => s.dishes.find((d) => d.name === n).card;
  assert.deepEqual(
    [no('Spaghetti Bolognese'), no('Pizza'), no('Ofenpoulet'), no('Tomatensuppe'), no('Lasagne'), no('Reis'), no('Salzkartoffeln'), no('Brot'), no('Gemischter Salat'), no('Ofengemüse'), no('Gurkensalat'), no('Brot & Käse'), no('Resteessen'), no('Polenta')],
    [0, 3, 7, 10, 12, 16, 17, 21, 22, 23, 25, 28, 32, 20],
  );
  assert.equal(s.templates.length, 1);
  assert.equal(s.templates[0].name, 'Beispielwoche');
  const all = Object.values(s.templates[0].slots).flat();
  assert.equal(all.length, 26);
  assert.equal(new Set(all).size, 23);
  assert.equal(Object.keys(s.templates[0].slots).length, 14);
  assert.deepEqual(s.weeks, {});
  checkInvariants(s);
});

test('normalize: gültiger Zustand bleibt gleich, cleaned 0', () => {
  const s = sampleState();
  s.weeks['2026-12-07'] = { slots: { '0M': [s.dishes[0].id] } };
  const { state, cleaned } = normalize(JSON.parse(JSON.stringify(s)));
  assert.equal(cleaned, 0);
  assert.deepEqual(state, s);
});

test('normalize: jede Regel aus 4.2 mit Zählung', () => {
  const raw = {
    dishes: [
      { id: 'a', name: '  Suppe ', cat: 'haupt', card: 1 },
      { id: 'b', name: '', cat: 'haupt', card: 2 }, // verworfen (1)
      'kaputt', // verworfen (2)
      { id: 'a', name: 'Doppel-ID', cat: 'xyz', card: 1 }, // neue ID, cat → haupt, Nummer doppelt (3)
      { id: '<img src=x>', name: 'Böse ID', card: 300 }, // neue ID, card ungültig (4)
      { id: 'c', name: 'Ohne', card: null },
      { id: 'd', name: 'Komma', card: 4.5 }, // (5)
    ],
    weeks: {
      '2026-12-07': { slots: { '0M': ['a', 'zzz'], '9X': ['a'], '1A': ['<img src=x>'] } },
      '2026-13-99': { slots: { '0M': ['a'] } }, // (6)
      '2026-12-08': { slots: { '0M': ['a'] } }, // Dienstag (7)
      '2026-12-14': { slots: {} }, // leer, nicht gezählt
    },
    templates: [{ id: 't', name: 'A', slots: { '0M': ['a'] } }, { id: 't', name: 'B', slots: {} }, { name: ' ' } /* (8) */],
    blanks: [36, 36, 1, -1, 37], // 36 doppelt (9), 1 vergeben (10), -1 (11)
    retired: [37, 40], // 37 schon in blanks (12)
    settings: { lunch: '25:00', dinner: '18:00', duration: 45.7, calName: 'x'.repeat(41) }, // (13,14,15)
    fremd: 1,
  };
  const { state, cleaned } = normalize(raw);
  assert.equal(cleaned, 15);
  assert.equal(state.dishes.length, 5);
  assert.equal(state.dishes[0].name, 'Suppe');
  assert.equal(state.dishes[1].cat, 'haupt');
  assert.notEqual(state.dishes[1].id, 'a');
  assert.equal(state.dishes[1].card, null);
  assert.match(state.dishes[2].id, /^[A-Za-z0-9_-]+$/);
  assert.equal(state.dishes[2].card, null);
  assert.deepEqual(Object.keys(state.weeks), ['2026-12-07']);
  assert.deepEqual(state.weeks['2026-12-07'].slots['0M'], ['a']);
  assert.deepEqual(state.weeks['2026-12-07'].slots['1A'], [state.dishes[2].id]);
  assert.equal(state.templates.length, 2);
  assert.notEqual(state.templates[0].id, state.templates[1].id);
  assert.deepEqual(state.blanks, [36, 37]);
  assert.deepEqual(state.retired, [40]);
  assert.deepEqual(state.settings, { lunch: '12:00', dinner: '18:00', duration: 45, calName: 'Wochentisch' });
  assert.equal(state.fremd, undefined);
  checkInvariants(state);
});

test('normalize: Name auf 80 Codepoints, Surrogatpaare bleiben ganz', () => {
  const { state } = normalize({ dishes: [{ id: 'a', name: '😀'.repeat(100) }] });
  assert.equal(Array.from(state.dishes[0].name).length, 80);
  assert.ok(!state.dishes[0].name.includes('�'));
});

test('normalize: __proto__-Schlüssel richten keinen Schaden an', () => {
  const raw = JSON.parse('{"dishes":[{"id":"a","name":"X"}],"weeks":{"__proto__":{"slots":{"0M":["a"]}}},"settings":{"__proto__":{"evil":1}}}');
  const { state } = normalize(raw);
  assert.equal({}.evil, undefined);
  assert.deepEqual(state.weeks, {});
});

test('parseImport: unreadable, foreign, newer, ok (S-01)', () => {
  assert.deepEqual(parseImport('{"dishes": ['), { ok: false, code: 'unreadable' });
  assert.deepEqual(parseImport('[1,2]'), { ok: false, code: 'unreadable' });
  assert.deepEqual(parseImport('{"hallo":1}'), { ok: false, code: 'foreign' });
  assert.deepEqual(parseImport('{"app":"andere","dishes":[]}'), { ok: false, code: 'foreign' });
  assert.deepEqual(parseImport('{"app":"wochentisch","schema":"x","dishes":[]}'), { ok: false, code: 'foreign' });
  assert.deepEqual(parseImport('{"app":"wochentisch","schema":99,"dishes":[]}'), { ok: false, code: 'newer' });
  assert.deepEqual(parseImport('x'.repeat(5 * 1024 * 1024 + 1)), { ok: false, code: 'unreadable' });
  const r = parseImport(JSON.stringify(sampleState()));
  assert.equal(r.ok, true);
  assert.deepEqual(r.summary, { dishes: 36, weeks: 0, templates: 1 });
});

test('F8-Fixtures', () => {
  assert.equal(parseImport(fixture('import-kaputt.json')).code, 'unreadable');
  assert.equal(parseImport(fixture('import-fremd.json')).code, 'foreign');
  assert.equal(parseImport(fixture('import-zukunft.json')).code, 'newer');
  const r = parseImport(fixture('import-teilweise.json'));
  assert.equal(r.ok, true);
  assert.equal(r.cleaned, 4);
  checkInvariants(r.state);
});

test('Export → Import Rundreise (Nutzdaten gleich)', () => {
  const s = sampleState();
  s.weeks['2026-12-07'] = { slots: { '4A': [s.dishes[3].id], '0M': [s.dishes[0].id, s.dishes[22].id] } };
  s.blanks = [36, 37];
  s.retired = [40];
  s.settings.lunch = '11:45';
  const { filename, text } = serializeExport(s, { now: new Date(2026, 11, 9, 10), appVersion: '1.0.0' });
  assert.equal(filename, 'wochentisch-daten-2026-12-09.json');
  const data = JSON.parse(text);
  for (const k of ['app', 'schema', 'appVersion', 'exportedAt', 'dishes', 'weeks', 'templates', 'blanks', 'retired', 'settings']) assert.ok(k in data, k);
  const r = parseImport(text);
  assert.equal(r.cleaned, 0);
  assert.equal(JSON.stringify(payload(r.state)), JSON.stringify(payload(s)));
});

test('migrate: Kette 0→1→2 und Lücke', () => {
  const M = { 1: (r) => ({ ...r, a: 1 }), 2: (r) => ({ ...r, b: 2 }) };
  assert.deepEqual(migrate({ schema: 1 }, M, 3), { schema: 3, a: 1, b: 2 });
  assert.throws(() => migrate({ schema: 1 }, { 2: (r) => r }, 3));
  assert.deepEqual(migrate({ schema: SCHEMA, x: 1 }), { schema: SCHEMA, x: 1 });
});

test('emptyState hat alle Felder', () => {
  assert.deepEqual(Object.keys(emptyState()), ['app', 'schema', 'dishes', 'weeks', 'templates', 'blanks', 'retired', 'settings']);
});
