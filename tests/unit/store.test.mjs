import test from 'node:test';
import assert from 'node:assert/strict';
import * as St from '../../js/store.js';
import { sampleState, emptyState } from '../../js/model.js';
import { checkInvariants } from './_invariants.mjs';

const W = '2026-12-07';
const id = (s, n) => s.dishes.find((d) => d.name === n).id;

test('createDish: nächste Nummer, Duplikat, leer, Länge (US-04, S-06)', () => {
  const s = sampleState();
  const r = St.createDish(s, { name: '  Kürbisrisotto ', cat: 'haupt' });
  assert.equal(r.dish.name, 'Kürbisrisotto');
  assert.equal(r.dish.card, 36);
  checkInvariants(s);
  const dup = St.createDish(s, { name: 'spaghetti BOLOGNESE' });
  assert.equal(dup.error, 'duplicate');
  assert.equal(dup.existing.name, 'Spaghetti Bolognese');
  assert.equal(St.createDish(s, { name: '   ' }).error, 'empty');
  const long = St.createDish(s, { name: 'ä'.repeat(79) + '😀😀' });
  assert.equal(Array.from(long.dish.name).length, 80);
  assert.equal(St.createDish(s, { name: 'Ohne Nummer', card: null }).dish.card, null);
  assert.equal(St.createDish(s, { name: 'Besetzt', card: 0 }).error, 'card-taken');
  assert.equal(s.dishes.length, 39);
  checkInvariants(s);
});

test('nextFreeCard mit retired (E-03)', () => {
  const s = sampleState();
  St.deleteDish(s, id(s, 'Pizza')); // 3 → retired
  assert.deepEqual(s.retired, [3]);
  assert.equal(St.nextFreeCard(s), 36);
  checkInvariants(s);
  // alle übrigen Nummern belegen
  for (let i = 36; i <= 239; i++) St.createDish(s, { name: 'G' + i });
  assert.equal(St.nextFreeCard(s), 3);
  const r = St.createDish(s, { name: 'Wiederverwendet' });
  assert.equal(r.dish.card, 3);
  assert.deepEqual(s.retired, []);
  const none = St.createDish(s, { name: 'Zu viel' });
  assert.equal(none.dish.card, null);
  assert.equal(St.nextFreeCard(s), null);
  checkInvariants(s);
});

test('älteste stillgelegte Nummer zuerst', () => {
  const s = emptyState();
  for (let i = 0; i < 240; i++) St.createDish(s, { name: 'G' + i });
  St.deleteDish(s, s.dishes.find((d) => d.card === 9).id);
  St.deleteDish(s, s.dishes.find((d) => d.card === 4).id);
  assert.deepEqual(s.retired, [9, 4]);
  assert.equal(St.nextFreeCard(s), 9);
  assert.deepEqual(St.reserveBlanks(s, 3), [9, 4]);
  assert.deepEqual(s.blanks, [4, 9]);
  checkInvariants(s);
});

test('reserveBlanks F4 (36–41), releaseBlank → retired, nameBlank', () => {
  const s = sampleState();
  assert.deepEqual(St.previewBlanks(s, 6), [36, 37, 38, 39, 40, 41]);
  assert.deepEqual(s.blanks, []);
  assert.deepEqual(St.reserveBlanks(s, 6), [36, 37, 38, 39, 40, 41]);
  checkInvariants(s);
  assert.equal(St.createDish(s, { name: 'Neu' }).dish.card, 42);
  assert.equal(St.releaseBlank(s, 41), true);
  assert.deepEqual(s.retired, [41]);
  const r = St.nameBlank(s, 36, { name: 'Kürbissuppe', cat: 'haupt' });
  assert.equal(r.dish.card, 36);
  assert.deepEqual(s.blanks, [37, 38, 39, 40]);
  assert.equal(St.nameBlank(s, 99, { name: 'x' }).error, 'not-blank');
  checkInvariants(s);
});

test('assignCard: bisherige Nummer → retired (F5: Lasagne 12 → 200)', () => {
  const s = sampleState();
  assert.equal(St.assignCard(s, id(s, 'Lasagne'), 200), true);
  assert.equal(St.dishById(s, id(s, 'Lasagne')).card, 200);
  assert.deepEqual(s.retired, [12]);
  assert.equal(St.assignCard(s, 'gibtsnicht', 201), false);
  checkInvariants(s);
});

test('usage F3: «1 Feld», «1 Vorlage»; deleteDish entfernt überall (US-15)', () => {
  const s = sampleState();
  const sp = id(s, 'Spaghetti Bolognese');
  St.addToSlot(s, W, '0M', sp);
  assert.deepEqual(St.usage(s, sp), { fields: 1, templates: 1 });
  St.addToSlot(s, W, '0M', sp);
  St.addToSlot(s, W, '1A', sp);
  assert.deepEqual(St.usage(s, sp), { fields: 2, templates: 1 });
  assert.deepEqual(St.usage(s, id(s, 'Polenta')), { fields: 0, templates: 0 });
  St.deleteDish(s, sp);
  assert.equal(St.isWeekEmpty(s, W), true);
  assert.deepEqual(s.weeks, {});
  assert.ok(!Object.values(s.templates[0].slots).flat().includes(sp));
  assert.deepEqual(s.templates[0].slots['0M'], [id(s, 'Gemischter Salat')]);
  assert.deepEqual(s.retired, [0]);
  checkInvariants(s);
});

test('rename, Kategorie, Suche, Sortierung', () => {
  const s = sampleState();
  const p = id(s, 'Pizza');
  assert.deepEqual(St.renameDish(s, p, 'Pizza Margherita'), { ok: true });
  assert.equal(St.renameDish(s, p, 'reis').error, 'duplicate');
  assert.equal(St.renameDish(s, p, 'pizza margherita').ok, true); // eigener Name erlaubt
  St.setDishCategory(s, p, 'spezial');
  assert.equal(St.dishById(s, p).cat, 'spezial');
  assert.equal(St.dishById(s, p).card, 3);
  assert.deepEqual(St.searchDishes(s, 'spag').map((d) => d.name), ['Spaghetti Bolognese']);
  assert.deepEqual(St.searchDishes(s, 'SAL').map((d) => d.name), ['Salzkartoffeln', 'Gemischter Salat', 'Gurkensalat']);
  assert.deepEqual(St.searchDishes(s, 'alp').map((d) => d.name), []); // Umlaute exakt
  assert.deepEqual(St.searchDishes(s, 'älp').map((d) => d.name), ['Älplermagronen']);
  const haupt = St.sortedDishes(s).filter((d) => d.cat === 'haupt').map((d) => d.name);
  assert.equal(haupt[0], 'Älplermagronen'); // «Ä» bei «A»
  assert.equal(St.searchDishes(s, '', 'kalt').length, 4);
  checkInvariants(s);
});

test('Wochen: add/remove/move, getSlots ohne Seiteneffekt (S-07)', () => {
  const s = sampleState();
  assert.equal(St.getSlots(s, W)['0M'], undefined);
  assert.deepEqual(s.weeks, {});
  const [a, b, c] = ['Spaghetti Bolognese', 'Gemischter Salat', 'Pizza'].map((n) => id(s, n));
  St.addToSlot(s, W, '0M', a);
  St.addToSlot(s, W, '0M', b);
  St.addToSlot(s, W, '0M', a); // Duplikat erlaubt (US-03 AK4)
  St.moveInSlot(s, W, '0M', 1, 0);
  assert.deepEqual(St.getSlots(s, W)['0M'], [b, a, a]);
  St.moveBetweenSlots(s, W, '0M', 2, '4A', 0);
  assert.deepEqual(St.getSlots(s, W)['4A'], [a]);
  St.addToSlot(s, W, '4A', c);
  St.moveBetweenSlots(s, W, '4A', 1, '4A', 0);
  assert.deepEqual(St.getSlots(s, W)['4A'], [c, a]);
  assert.equal(St.removeFromSlot(s, W, '0M', 0), b);
  assert.equal(St.removeFromSlot(s, W, '0M', 5), null);
  checkInvariants(s);
  St.clearWeek(s, W);
  assert.equal(St.isWeekEmpty(s, W), true);
  assert.equal(St.addToSlot(s, W, '0M', 'gibtsnicht'), false);
  checkInvariants(s);
});

test('setWeekSlots replace/append, copyWeek (F10)', () => {
  const s = sampleState();
  const N = '2026-12-14';
  St.applyTemplate(s, s.templates[0].id, W, 'replace');
  assert.equal(St.filledFieldCount(St.getSlots(s, W)), 14);
  St.addToSlot(s, N, '0M', id(s, 'Pizza'));
  St.copyWeek(s, W, N, 'append');
  assert.deepEqual(St.getSlots(s, N)['0M'].map((x) => St.dishById(s, x).name), ['Pizza', 'Spaghetti Bolognese', 'Gemischter Salat']);
  St.copyWeek(s, W, N, 'replace');
  assert.deepEqual(St.getSlots(s, N), St.getSlots(s, W));
  St.setWeekSlots(s, N, {}, 'replace');
  assert.equal(St.isWeekEmpty(s, N), true);
  assert.equal(s.weeks[N], undefined);
  checkInvariants(s);
});

test('Vorlagen: speichern, überschreiben, umbenennen, löschen, anwenden nach Löschen (US-09–11)', () => {
  const s = sampleState();
  const sp = id(s, 'Spaghetti Bolognese');
  St.addToSlot(s, W, '0M', sp);
  assert.equal(St.saveTemplate(s, 'X', {}).error, 'empty');
  assert.equal(St.saveTemplate(s, ' ', St.getSlots(s, W)).error, 'name');
  const t = St.saveTemplate(s, 'Testwoche A', St.getSlots(s, W)).template;
  assert.equal(St.saveTemplate(s, 'testwoche a', St.getSlots(s, W)).error, 'exists');
  St.addToSlot(s, W, '1M', sp);
  St.saveTemplate(s, 'Testwoche A', St.getSlots(s, W), { overwrite: true });
  assert.equal(St.filledFieldCount(St.templateById(s, t.id).slots), 2);
  assert.equal(St.renameTemplate(s, t.id, 'Beispielwoche').error, 'exists');
  assert.equal(St.renameTemplate(s, t.id, 'Testwoche B').template.name, 'Testwoche B');
  St.deleteDish(s, sp);
  assert.equal(St.filledFieldCount(St.templateById(s, t.id).slots), 0);
  St.applyTemplate(s, t.id, W, 'replace');
  assert.equal(St.isWeekEmpty(s, W), true);
  assert.equal(St.deleteTemplate(s, t.id), true);
  assert.deepEqual(s.templates.map((x) => x.name), ['Beispielwoche']);
  checkInvariants(s);
});

test('Einstellungen validieren (US-28)', () => {
  const s = sampleState();
  assert.deepEqual(St.updateSettings(s, { lunch: '11:45', dinner: '19:00', duration: '60', calName: 'Familie; Essen' }), {});
  assert.deepEqual(s.settings, { lunch: '11:45', dinner: '19:00', duration: 60, calName: 'Familie; Essen' });
  assert.deepEqual(St.updateSettings(s, { dinner: '25:00' }), { dinner: 'time' });
  assert.equal(s.settings.dinner, '19:00');
  assert.deepEqual(St.validateSettings({ duration: 4 }).errors, { duration: 'duration' });
  assert.deepEqual(St.validateSettings({ duration: 45.5 }).errors, { duration: 'duration' });
  assert.deepEqual(St.validateSettings({ calName: '' }).errors, { calName: 'calName' });
  assert.deepEqual(St.validateSettings({ calName: 'x'.repeat(41) }).errors, { calName: 'calName' });
});

test('Kapazität NFR-27: 240 Gerichte, 520 Wochen, 50 Vorlagen < 5 MB', () => {
  const s = emptyState();
  for (let i = 0; i < 240; i++) St.createDish(s, { name: 'Gericht mit etwas längerem Namen ' + i, cat: 'haupt' });
  const ids = s.dishes.map((d) => d.id);
  const full = {};
  for (let d = 0; d < 7; d++) for (const m of 'MA') full[d + m] = [0, 1, 2, 3].map((k) => ids[(d * 8 + k) % 240]);
  let iso = '2017-01-02';
  const { addWeeks } = { addWeeks: (x, n) => { const [y, mo, da] = x.split('-').map(Number); const t = new Date(Date.UTC(y, mo - 1, da + 7 * n)); return t.toISOString().slice(0, 10); } };
  for (let w = 0; w < 520; w++) {
    St.setWeekSlots(s, iso, full, 'replace');
    iso = addWeeks(iso, 1);
  }
  for (let t = 0; t < 50; t++) St.saveTemplate(s, 'Vorlage ' + t, full);
  const size = JSON.stringify(s).length * 2; // UTF-16
  assert.ok(size < 5 * 1024 * 1024, 'zu gross: ' + size);
  checkInvariants(s);
});
