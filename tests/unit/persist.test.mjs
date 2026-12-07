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
