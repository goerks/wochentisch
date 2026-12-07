import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { APP_ID, SCHEMA, MIGRATIONS, migrate, normalize, upgrade, parseImport, payload, sampleState, serializeExport, emptyState } from '../../js/model.js';
import { checkInvariants } from './_invariants.mjs';

const fixture = (n) => fs.readFileSync(new URL(`../fixtures/${n}`, import.meta.url), 'utf8');

test('sampleState: 36 Gerichte, Nr. 0–35 wie §5.1, Beispielwoche', () => {
  const s = sampleState();
  assert.equal(s.app, APP_ID);
  assert.equal(s.schema, 2);
  assert.equal(s.dishes.length, 36);
  assert.deepEqual(s.dishes.map((d) => d.card), [...Array(36).keys()]);
  const no = (n) => s.dishes.find((d) => d.name === n).card;
  assert.deepEqual(
    [no('Spaghetti Bolognese'), no('Pizza'), no('Ofenpoulet'), no('Tomatensuppe'), no('Lasagne'), no('Reis'), no('Salzkartoffeln'), no('Brot'), no('Gemischter Salat'), no('Ofengemüse'), no('Gurkensalat'), no('Brot & Käse'), no('Resteessen'), no('Polenta')],
    [0, 3, 7, 10, 12, 16, 17, 21, 22, 23, 25, 28, 32, 20],
  );
  assert.equal(s.templates.length, 1);
  assert.equal(s.templates[0].name, 'Beispielwoche');
  const all = s.templates[0].meals.flat();
  assert.equal(all.length, 26);
  assert.equal(new Set(all).size, 23);
  assert.equal(s.templates[0].meals.filter((l) => l.length).length, 14);
  assert.deepEqual(s.templates[0].meals[0].map((id) => s.dishes.find((d) => d.id === id).name), ['Spaghetti Bolognese', 'Gemischter Salat']);
  assert.deepEqual(s.meals, {});
  assert.deepEqual(s.settings.weekStart, { day: 0, meal: 'M' });
  checkInvariants(s);
});

test('normalize: gültiger Zustand bleibt gleich, cleaned 0', () => {
  const s = sampleState();
  s.meals['2026-12-08'] = { A: [s.dishes[0].id] };
  s.settings.weekStart = { day: 4, meal: 'A' };
  const { state, cleaned } = normalize(JSON.parse(JSON.stringify(s)));
  assert.equal(cleaned, 0);
  assert.deepEqual(state, s);
});

test('normalize: jede Regel mit Zählung (Schema 2)', () => {
  const raw = {
    schema: 2,
    dishes: [
      { id: 'a', name: '  Suppe ', cat: 'haupt', card: 1 },
      { id: 'b', name: '', cat: 'haupt', card: 2 }, // (1)
      'kaputt', // (2)
      { id: 'a', name: 'Doppel-ID', cat: 'xyz', card: 1 }, // Nummer doppelt (3)
      { id: '<img src=x>', name: 'Böse ID', card: 300 }, // (4)
      { id: 'c', name: 'Ohne', card: null },
      { id: 'd', name: 'Komma', card: 4.5 }, // (5)
    ],
    meals: {
      '2026-12-07': { M: ['a', 'zzz'], X: ['a'], A: ['<img src=x>'] },
      '2026-13-99': { M: ['a'] }, // (6)
      '2026-12-08': 'kaputt', // (7)
      '2026-12-09': { M: [] }, // leer, nicht gezählt
    },
    templates: [{ id: 't', name: 'A', meals: [['a'], [], ['zzz']] }, { id: 't', name: 'B' }, { name: ' ' } /* (8) */],
    blanks: [36, 36, 1, -1, 37], // (9) (10) (11)
    retired: [37, 40], // (12)
    settings: { lunch: '25:00', dinner: '18:00', duration: 45.7, calName: 'x'.repeat(41), weekStart: { day: 9, meal: 'M' } }, // (13–16)
    fremd: 1,
  };
  const { state, cleaned } = normalize(raw);
  assert.equal(cleaned, 19); // + «zzz» in Mahlzeit und Vorlage, Schlüssel «X» (T-20)
  assert.equal(state.dishes.length, 5);
  assert.equal(state.dishes[0].name, 'Suppe');
  assert.equal(state.dishes[1].cat, 'haupt');
  assert.notEqual(state.dishes[1].id, 'a');
  assert.equal(state.dishes[1].card, null);
  assert.match(state.dishes[2].id, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(Object.keys(state.meals), ['2026-12-07']);
  assert.deepEqual(state.meals['2026-12-07'], { M: ['a'], A: [state.dishes[2].id] });
  assert.equal(state.templates.length, 2);
  assert.equal(state.templates[0].meals.length, 14);
  assert.deepEqual(state.templates[0].meals[2], []);
  assert.notEqual(state.templates[0].id, state.templates[1].id);
  assert.deepEqual(state.blanks, [36, 37]);
  assert.deepEqual(state.retired, [40]);
  assert.deepEqual(state.settings, { lunch: '12:00', dinner: '18:00', duration: 45, calName: 'Wochentisch', weekStart: { day: 0, meal: 'M' } });
  assert.equal(state.fremd, undefined);
  checkInvariants(state);
});

test('Migration 1 → 2: Wochen → Mahlzeiten pro Datum, Vorlagen → Positionen', () => {
  const raw = {
    app: 'wochentisch', schema: 1,
    dishes: [{ id: 'a', name: 'A', cat: 'haupt', card: 0 }, { id: 'b', name: 'B', cat: 'haupt', card: 1 }],
    weeks: { '2026-12-07': { slots: { '0M': ['a', 'b'], '6A': ['b'], '4X': ['a'] } }, '2026-12-08': { slots: { '0M': ['a'] } }, '2026-13-99': { slots: {} } },
    templates: [{ id: 't', name: 'T', slots: { '0M': ['a'], '1A': ['b'] } }],
    settings: { lunch: '11:45' },
  };
  const counter = { dropped: 0 };
  const m = migrate(raw, MIGRATIONS, SCHEMA, counter);
  assert.equal(m.schema, 2);
  assert.deepEqual(m.meals, { '2026-12-07': { M: ['a', 'b'] }, '2026-12-13': { A: ['b'] } });
  assert.equal(counter.dropped, 3); // zwei ungültige Wochen + Feld «4X» (T-20)
  assert.equal(m._dropped, undefined);
  assert.deepEqual(m.templates[0].meals[0], ['a']);
  assert.deepEqual(m.templates[0].meals[3], ['b']);
  const { state, cleaned } = normalize(m);
  assert.equal(cleaned, 0, 'normalize zählt die Migration nicht doppelt');
  assert.equal(upgrade(raw, 1).cleaned, 3);
  assert.equal(state.settings.lunch, '11:45');
  assert.deepEqual(state.settings.weekStart, { day: 0, meal: 'M' });
  checkInvariants(state);
  assert.equal(typeof MIGRATIONS[1], 'function');
});

test('normalize: Name auf 80 Codepoints, Surrogatpaare bleiben ganz', () => {
  const { state } = normalize({ dishes: [{ id: 'a', name: '😀'.repeat(100) }] });
  assert.equal(Array.from(state.dishes[0].name).length, 80);
  assert.ok(!state.dishes[0].name.includes('�'));
});

test('normalize: __proto__-Schlüssel richten keinen Schaden an', () => {
  const raw = JSON.parse('{"dishes":[{"id":"a","name":"X"}],"meals":{"__proto__":{"M":["a"]}},"settings":{"__proto__":{"evil":1}}}');
  const { state } = normalize(raw);
  assert.equal({}.evil, undefined);
  assert.deepEqual(state.meals, {});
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

test('F8-Fixtures (Schema 1, werden migriert)', () => {
  assert.equal(parseImport(fixture('import-kaputt.json')).code, 'unreadable');
  assert.equal(parseImport(fixture('import-fremd.json')).code, 'foreign');
  assert.equal(parseImport(fixture('import-zukunft.json')).code, 'newer');
  const r = parseImport(fixture('import-teilweise.json'));
  assert.equal(r.ok, true);
  assert.equal(r.cleaned, 4);
  assert.equal(r.summary.weeks, 1);
  checkInvariants(r.state);
  const cards = r.state.dishes.map((d) => d.card).filter((c) => c !== null);
  assert.equal(new Set(cards).size, cards.length);
});

test('Export → Import Rundreise (Nutzdaten gleich), Zusammenfassung zählt Planwochen', () => {
  const s = sampleState();
  s.meals['2026-12-11'] = { A: [s.dishes[3].id] };
  s.meals['2026-12-07'] = { M: [s.dishes[0].id, s.dishes[22].id] };
  s.meals['2026-12-14'] = { M: [s.dishes[1].id] };
  s.blanks = [36, 37];
  s.retired = [40];
  s.settings.lunch = '11:45';
  const { filename, text } = serializeExport(s, { now: new Date(2026, 11, 9, 10), appVersion: '1.0.0' });
  assert.equal(filename, 'wochentisch-daten-2026-12-09.json');
  const data = JSON.parse(text);
  for (const k of ['app', 'schema', 'appVersion', 'exportedAt', 'dishes', 'meals', 'templates', 'blanks', 'retired', 'settings']) assert.ok(k in data, k);
  const r = parseImport(text);
  assert.equal(r.cleaned, 0);
  assert.equal(r.summary.weeks, 2);
  assert.equal(JSON.stringify(payload(r.state)), JSON.stringify(payload(s)));
});

test('migrate: Kette und Lücke', () => {
  const M = { 1: (r) => ({ ...r, a: 1 }), 2: (r) => ({ ...r, b: 2 }) };
  assert.deepEqual(migrate({ schema: 1 }, M, 3), { schema: 3, a: 1, b: 2 });
  assert.throws(() => migrate({ schema: 1 }, { 2: (r) => r }, 3));
  assert.deepEqual(migrate({ schema: SCHEMA, x: 1 }), { schema: SCHEMA, x: 1 });
});

test('emptyState hat alle Felder', () => {
  assert.deepEqual(Object.keys(emptyState()), ['app', 'schema', 'dishes', 'meals', 'templates', 'blanks', 'retired', 'settings']);
});

test('B-07 Text-Export → Text-Import ergibt identische Daten (alle und nur Gerichte)', async () => {
  const { serializeText } = await import('../../js/model.js');
  const St = await import('../../js/store.js');
  const s = sampleState();
  St.updateSettings(s, { weekStart: { day: 4, meal: 'A' }, lunch: '12:15' });
  St.applyTemplate(s, s.templates[0].id, '2026-12-04', 'replace');
  St.createDish(s, { name: 'Kürbis «Spezial» & Co.', cat: 'spezial' });
  St.reserveBlanks(s, 3);
  const text = serializeText(s, { now: new Date('2026-12-09T10:00:00Z'), appVersion: '1.0.0' });
  assert.ok(text.startsWith('{\n "app": "wochentisch",\n "schema": 2,'), 'Einrückung 1, App-Kennung und Schema zuerst');
  const r = parseImport(text);
  assert.equal(r.ok, true);
  assert.equal(r.cleaned, 0);
  assert.deepEqual(payload(r.state), payload(s), 'Roundtrip identisch');
  checkInvariants(r.state);
  const d = serializeText(s, { scope: 'dishes' });
  const j = JSON.parse(d);
  assert.equal(j.scope, 'dishes');
  assert.equal(j.meals, undefined);
  assert.equal(j.templates, undefined);
  assert.deepEqual(j.dishes, s.dishes);
  const rd = parseImport(d);
  assert.equal(rd.ok, true);
  assert.deepEqual(rd.state.dishes, s.dishes);
  assert.deepEqual(rd.state.blanks, s.blanks);
});
