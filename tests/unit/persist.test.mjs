import test from 'node:test';
import assert from 'node:assert/strict';
import { KEYS, loadState, saveState, loadUi, saveUi, resetAll } from '../../js/persist.js';
import { sampleState } from '../../js/model.js';
import { FakeStorage } from './_invariants.mjs';

test('fresh: kein Eintrag → Beispieldaten', () => {
  const r = loadState(new FakeStorage());
  assert.equal(r.status, 'fresh');
  assert.equal(r.state.dishes.length, 36);
});

test('ok: gespeicherte Daten werden geladen', () => {
  const st = new FakeStorage();
  const s = sampleState();
  s.settings.lunch = '11:00';
  assert.deepEqual(saveState(st, s), { ok: true });
  const r = loadState(st);
  assert.equal(r.status, 'ok');
  assert.deepEqual(r.state, s);
});

test('corrupt: Rohdaten gesichert, Beispieldaten, kein Absturz (S-02)', () => {
  const st = new FakeStorage({ [KEYS.data]: '{kaputt' });
  const r = loadState(st);
  assert.equal(r.status, 'corrupt');
  assert.equal(st.getItem(KEYS.corrupt), '{kaputt');
  assert.equal(st.getItem(KEYS.data), '{kaputt');
  assert.equal(r.state.dishes.length, 36);
  assert.equal(loadState(new FakeStorage({ [KEYS.data]: '"text"' })).status, 'corrupt');
});

test('newer: nichts wird geschrieben', () => {
  const raw = JSON.stringify({ app: 'wochentisch', schema: 3, dishes: [] });
  const st = new FakeStorage({ [KEYS.data]: raw });
  const r = loadState(st);
  assert.equal(r.status, 'newer');
  assert.equal(r.raw, raw);
  assert.equal(st.writes, 0);
});

test('Quota-Fehler → reason quota; anderer Fehler → unavailable (S-08)', () => {
  const st = new FakeStorage();
  st.failSet = Object.assign(new Error('voll'), { name: 'QuotaExceededError' });
  assert.deepEqual(saveState(st, sampleState()), { ok: false, reason: 'quota' });
  st.failSet = Object.assign(new Error('x'), { code: 22 });
  assert.deepEqual(saveState(st, sampleState()), { ok: false, reason: 'quota' });
  st.failSet = new Error('SecurityError');
  assert.deepEqual(saveState(st, sampleState()), { ok: false, reason: 'unavailable' });
});

test('getItem wirft → unavailable mit Beispieldaten', () => {
  const st = new FakeStorage();
  st.failGet = true;
  const r = loadState(st);
  assert.equal(r.status, 'unavailable');
  assert.equal(r.state.dishes.length, 36);
});

test('Schema 1 wird beim Laden migriert', () => {
  const raw = { app: 'wochentisch', schema: 1, dishes: [{ id: 'a', name: 'A', card: 0 }], weeks: { '2026-12-07': { slots: { '1A': ['a'] } } }, templates: [] };
  const r = loadState(new FakeStorage({ [KEYS.data]: JSON.stringify(raw) }));
  assert.equal(r.status, 'ok');
  assert.deepEqual(r.state.meals, { '2026-12-08': { A: ['a'] } });
});

test('cleaned wird gemeldet', () => {
  const s = sampleState();
  const raw = { ...s, meals: { '2026-13-99': { M: [] } } };
  const r = loadState(new FakeStorage({ [KEYS.data]: JSON.stringify(raw) }));
  assert.equal(r.status, 'ok');
  assert.equal(r.cleaned, 1);
});

test('UI-Daten und resetAll', () => {
  const st = new FakeStorage({ andere: 'bleibt' });
  saveUi(st, { welcomeDone: true });
  assert.deepEqual(loadUi(st), { welcomeDone: true });
  st.setItem(KEYS.data, '{}');
  st.setItem(KEYS.corrupt, 'x');
  resetAll(st);
  assert.deepEqual(st.keys(), ['andere']);
  assert.deepEqual(loadUi(new FakeStorage({ [KEYS.ui]: 'kaputt' })), {});
});

// ---------- R-05: Migration mit Sicherung ----------
import fs from 'node:fs';
import { backupKey, persistAfterLoad } from '../../js/persist.js';
import { parseImport } from '../../js/model.js';
import { checkInvariants } from './_invariants.mjs';

const SCHEMA1 = fs.readFileSync(new URL('../fixtures/schema-1.json', import.meta.url), 'utf8');

test('R-05 eingefrorene Schema-1-Datei: erwarteter Zustand nach Migration', () => {
  const r = loadState(new FakeStorage({ [KEYS.data]: SCHEMA1 }));
  assert.equal(r.status, 'ok');
  assert.equal(r.migratedFrom, 1);
  assert.equal(r.cleaned, 0);
  const s = r.state;
  checkInvariants(s);
  assert.equal(s.schema, 2);
  assert.deepEqual(s.meals, {
    '2026-11-30': { M: ['d-spag', 'd-salat'] },
    '2026-12-04': { A: ['d-pizza'] },
    '2026-12-06': { A: ['d-suppe'] },
    '2026-12-08': { M: ['d-reis'] },
    '2026-12-09': { A: ['d-spag'] },
  });
  assert.equal(s.templates.length, 1);
  assert.deepEqual(s.templates[0].meals[0], ['d-spag']);
  assert.deepEqual(s.templates[0].meals[1], ['d-salat']);
  assert.deepEqual(s.templates[0].meals[13], ['d-pizza', 'd-reis']);
  assert.equal(s.templates[0].meals.filter((l) => l.length).length, 3);
  assert.deepEqual(s.blanks, [40, 41]);
  assert.deepEqual(s.retired, [7]);
  assert.deepEqual(s.settings, { lunch: '12:15', dinner: '19:00', duration: 60, calName: 'Familie', weekStart: { day: 0, meal: 'M' } });
  assert.equal(s.dishes.find((d) => d.id === 'd-suppe').card, null);
});

test('R-05 Sicherung der Rohdaten vor dem ersten Speichern, danach genau einmal gespeichert', () => {
  const st = new FakeStorage({ [KEYS.data]: SCHEMA1 });
  const r = loadState(st);
  assert.equal(persistAfterLoad(st, r), true);
  assert.equal(st.getItem(backupKey(1)), SCHEMA1, 'Original byte-gleich gesichert');
  assert.equal(JSON.parse(st.getItem(KEYS.data)).schema, 2);
  const r2 = loadState(st);
  assert.equal(r2.migratedFrom, undefined);
  assert.equal(r2.cleaned, 0);
  assert.equal(persistAfterLoad(st, r2), false, 'nichts mehr zu tun');
  assert.equal(st.getItem(backupKey(1)), SCHEMA1);
  resetAll(st);
  assert.equal(st.getItem(backupKey(1)), null, 'resetAll löscht die Sicherung über das Präfix');
});

test('R-05 Bereinigung beim Laden wird gespeichert, Meldung nur einmal', () => {
  const s = sampleState();
  const raw = JSON.parse(JSON.stringify(s));
  raw.dishes.push({ id: 'x', name: '' });
  const st = new FakeStorage({ [KEYS.data]: JSON.stringify(raw) });
  const r = loadState(st);
  assert.equal(r.cleaned, 1);
  assert.equal(persistAfterLoad(st, r), true);
  assert.equal(loadState(st).cleaned, 0);
});

test('R-05 _dropped aus Eingabedaten wird ignoriert; fremde Felder werden gezählt', () => {
  const s1 = JSON.parse(SCHEMA1);
  assert.equal(parseImport(JSON.stringify({ ...s1, _dropped: 1000000 })).cleaned, 0);
  const s2 = JSON.parse(JSON.stringify({ app: 'wochentisch', ...sampleState() }));
  assert.equal(parseImport(JSON.stringify({ ...s2, _dropped: 1000000 })).cleaned, 0);
  assert.equal(parseImport(JSON.stringify({ ...s2, weeks: { '2026-12-07': {} } })).cleaned, 1, 'weeks in Schema 2');
  assert.equal(parseImport(JSON.stringify({ ...s1, meals: { '2026-12-07': { M: ['d-spag'] } } })).cleaned, 1, 'meals in Schema 1');
  const st = new FakeStorage({ [KEYS.data]: JSON.stringify({ ...s1, _dropped: 5 }) });
  assert.equal(loadState(st).cleaned, 0);
});

test('US-43 AK4/AK6: interne Sicherung vor Import, «Import rückgängig» nach Neuladen nur bei unveränderten Daten', async () => {
  const { backupBeforeImport, markImportDone, importUndoState, canBackup, IMPORT_BACKUP_KEY } = await import('../../js/persist.js');
  const st = new FakeStorage();
  const before = sampleState();
  saveState(st, before);
  assert.equal(canBackup(st, before), true);
  assert.equal(backupBeforeImport(st, before), true);
  const after = sampleState();
  after.settings.lunch = '11:00';
  saveState(st, after);
  assert.equal(markImportDone(st), true);
  assert.deepEqual(importUndoState(st), JSON.parse(JSON.stringify(before)));
  after.settings.lunch = '11:30';
  saveState(st, after);
  assert.equal(importUndoState(st), null, 'nach weiterer Änderung kein Import-Rückgängig');
  resetAll(st);
  assert.equal(st.getItem(IMPORT_BACKUP_KEY), null);
});

test('US-30 AK6 / T-19 / T-20: fremde Texte, Zählung bereinigter Einträge', () => {
  assert.equal(parseImport('{"dishes":[]}').code, 'foreign');
  assert.equal(parseImport('{"app":"rezepte","schema":2,"dishes":[{"name":"Pizza","cat":"haupt","card":3}]}').code, 'foreign');
  assert.equal(parseImport('{"app":"wochentisch","schema":2,"scope":"dishes","dishes":[]}').code, 'foreign');
  const r = parseImport('{"dishes":[{"name":"Pizza","cat":"haupt","card":3}]}');
  assert.equal(r.ok, true);
  const s1 = JSON.parse(SCHEMA1);
  s1.weeks['2026-11-30'].slots['9X'] = ['d-spag'];
  s1.weeks['2026-11-30'].slots['0A'] = ['gibt-es-nicht'];
  s1.weeks['kein-datum'] = { slots: {} };
  assert.equal(parseImport(JSON.stringify(s1)).cleaned, 3);
  const t = parseImport(JSON.stringify({ app: 'wochentisch', schema: 2, scope: 'dishes', dishes: [{ name: 'Hirsotto', cat: 'beilage', card: 12 }] }));
  assert.equal(t.ok, true);
  assert.equal(t.scope, 'dishes');
});
