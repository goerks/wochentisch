import test from 'node:test';
import assert from 'node:assert/strict';
import * as St from '../../js/store.js';
import { sampleState, emptyState, normalize } from '../../js/model.js';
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
  St.addToMeal(s, W, 'M', sp);
  assert.deepEqual(St.usage(s, sp), { fields: 1, templates: 1 });
  St.addToMeal(s, W, 'M', sp);
  St.addToMeal(s, '2026-12-08', 'A', sp);
  assert.deepEqual(St.usage(s, sp), { fields: 2, templates: 1 });
  assert.deepEqual(St.usage(s, id(s, 'Polenta')), { fields: 0, templates: 0 });
  St.deleteDish(s, sp);
  assert.equal(St.isPeriodEmpty(s, W), true);
  assert.deepEqual(s.meals, {});
  assert.ok(!s.templates[0].meals.flat().includes(sp));
  assert.deepEqual(s.templates[0].meals[0], [id(s, 'Gemischter Salat')]);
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
  // design.md § 12.3: Anfang → Wortanfang → enthalten, ohne diakritische Zeichen («alp» findet «Älplermagronen»)
  assert.deepEqual(St.searchDishes(s, 'SAL').map((d) => d.name), ['Salzkartoffeln', 'Gemischter Salat', 'Gurkensalat']);
  assert.deepEqual(St.searchDishes(s, 'alp').map((d) => d.name), ['Älplermagronen']);
  assert.deepEqual(St.searchDishes(s, 'aelp').map((d) => d.name), ['Älplermagronen']);
  assert.deepEqual(St.searchDishes(s, 'gemuse').map((d) => d.name), ['Gemüsecurry', 'Gemüsewähe', 'Ofengemüse']);
  assert.deepEqual(St.searchDishes(s, 'roesti').map((d) => d.name), []);
  assert.deepEqual(St.matchDish('Rösti', 'roesti'), { start: 0, end: 5, rank: 0 });
  assert.deepEqual(St.matchDish('Gemischter Salat', 'sal'), { start: 11, end: 14, rank: 1 });
  assert.deepEqual(St.searchDishes(s, 'älp').map((d) => d.name), ['Älplermagronen']);
  const haupt = St.sortedDishes(s).filter((d) => d.cat === 'haupt').map((d) => d.name);
  assert.equal(haupt[0], 'Älplermagronen'); // «Ä» bei «A»
  assert.equal(St.searchDishes(s, '', 'kalt').length, 4);
  checkInvariants(s);
});

test('Mahlzeiten: add/remove/move, getMeal ohne Seiteneffekt (S-07)', () => {
  const s = sampleState();
  assert.equal(St.getMeal(s, W, 'M').length, 0);
  assert.deepEqual(s.meals, {});
  const [a, b, c] = ['Spaghetti Bolognese', 'Gemischter Salat', 'Pizza'].map((n) => id(s, n));
  St.addToMeal(s, W, 'M', a);
  St.addToMeal(s, W, 'M', b);
  St.addToMeal(s, W, 'M', a); // Duplikat erlaubt (US-03 AK4)
  St.moveInMeal(s, W, 'M', 1, 0);
  assert.deepEqual(St.getMeal(s, W, 'M'), [b, a, a]);
  St.moveBetweenMeals(s, { date: W, meal: 'M' }, 2, { date: '2026-12-11', meal: 'A' }, 0);
  assert.deepEqual(St.getMeal(s, '2026-12-11', 'A'), [a]);
  St.addToMeal(s, '2026-12-11', 'A', c);
  St.moveBetweenMeals(s, { date: '2026-12-11', meal: 'A' }, 1, { date: '2026-12-11', meal: 'A' }, 0);
  assert.deepEqual(St.getMeal(s, '2026-12-11', 'A'), [c, a]);
  assert.equal(St.removeFromMeal(s, W, 'M', 0), b);
  assert.equal(St.removeFromMeal(s, W, 'M', 5), null);
  checkInvariants(s);
  St.clearPeriod(s, W);
  assert.equal(St.isPeriodEmpty(s, W), true);
  assert.deepEqual(s.meals, {});
  assert.equal(St.addToMeal(s, W, 'M', 'gibtsnicht'), false);
  checkInvariants(s);
});

test('setPeriodItems replace/append, copyPeriod (F10)', () => {
  const s = sampleState();
  const N = '2026-12-14';
  St.applyTemplate(s, s.templates[0].id, W, 'replace');
  assert.equal(St.filledCount(St.getPeriodItems(s, W)), 14);
  St.addToMeal(s, N, 'M', id(s, 'Pizza'));
  St.copyPeriod(s, W, N, 'append');
  assert.deepEqual(St.getMeal(s, N, 'M').map((x) => St.dishById(s, x).name), ['Pizza', 'Spaghetti Bolognese', 'Gemischter Salat']);
  St.copyPeriod(s, W, N, 'replace');
  assert.deepEqual(St.getPeriodItems(s, N), St.getPeriodItems(s, W));
  St.setPeriodItems(s, N, [], 'replace');
  assert.equal(St.isPeriodEmpty(s, N), true);
  assert.equal(s.meals[N], undefined);
  checkInvariants(s);
});

test('Wochenbeginn Freitag Abend: Fenster, Leeren trifft nur die 14 Mahlzeiten', () => {
  const s = sampleState();
  s.settings.weekStart = { day: 4, meal: 'A' };
  const F = '2026-12-11';
  St.addToMeal(s, F, 'M', id(s, 'Reis')); // gehört zur Vorwoche
  St.applyTemplate(s, s.templates[0].id, F, 'replace');
  assert.deepEqual(St.getMeal(s, F, 'A').map((x) => St.dishById(s, x).name), ['Spaghetti Bolognese', 'Gemischter Salat']);
  assert.deepEqual(St.getMeal(s, '2026-12-18', 'M').map((x) => St.dishById(s, x).name), ['Resteessen']);
  St.clearPeriod(s, F);
  assert.deepEqual(St.getMeal(s, F, 'M').map((x) => St.dishById(s, x).name), ['Reis']);
  assert.equal(St.isPeriodEmpty(s, F), true);
  assert.equal(St.isPeriodEmpty(s, '2026-12-04'), false);
  checkInvariants(s);
});

test('Vorlagen: speichern, überschreiben, umbenennen, löschen, anwenden nach Löschen (US-09–11)', () => {
  const s = sampleState();
  const sp = id(s, 'Spaghetti Bolognese');
  St.addToMeal(s, W, 'M', sp);
  assert.equal(St.saveTemplate(s, 'X', []).error, 'empty');
  assert.equal(St.saveTemplate(s, ' ', St.getPeriodItems(s, W)).error, 'name');
  const t = St.saveTemplate(s, 'Testwoche A', St.getPeriodItems(s, W)).template;
  assert.equal(t.meals.length, 14);
  assert.equal(St.saveTemplate(s, 'testwoche a', St.getPeriodItems(s, W)).error, 'exists');
  St.addToMeal(s, '2026-12-08', 'M', sp);
  St.saveTemplate(s, 'Testwoche A', St.getPeriodItems(s, W), { overwrite: true });
  assert.equal(St.filledCount(St.templateById(s, t.id).meals), 2);
  assert.equal(St.renameTemplate(s, t.id, 'Beispielwoche').error, 'exists');
  assert.equal(St.renameTemplate(s, t.id, 'Testwoche B').template.name, 'Testwoche B');
  St.deleteDish(s, sp);
  assert.equal(St.filledCount(St.templateById(s, t.id).meals), 0);
  St.applyTemplate(s, t.id, W, 'replace');
  assert.equal(St.isPeriodEmpty(s, W), true);
  assert.equal(St.deleteTemplate(s, t.id), true);
  assert.deepEqual(s.templates.map((x) => x.name), ['Beispielwoche']);
  checkInvariants(s);
});

test('Einstellungen validieren (US-28)', () => {
  const s = sampleState();
  assert.deepEqual(St.updateSettings(s, { lunch: '11:45', dinner: '19:00', duration: '60', calName: 'Familie; Essen' }), {});
  assert.deepEqual(s.settings, { lunch: '11:45', dinner: '19:00', duration: 60, calName: 'Familie; Essen', weekStart: { day: 0, meal: 'M' } });
  assert.deepEqual(St.updateSettings(s, { weekStart: { day: 4, meal: 'A' } }), {});
  assert.deepEqual(St.validateSettings({ weekStart: { day: 8, meal: 'A' } }).errors, { weekStart: 'weekStart' });
  assert.deepEqual(St.updateSettings(s, { dinner: '25:00' }), { dinner: 'time' });
  assert.equal(s.settings.dinner, '19:00');
  assert.deepEqual(St.validateSettings({ duration: 4 }).errors, { duration: 'duration' });
  assert.deepEqual(St.validateSettings({ duration: 45.5 }).errors, { duration: 'duration' });
  assert.deepEqual(St.validateSettings({ calName: '' }), { ok: true, value: { calName: 'Wochentisch' } }); // US-28 AK2 (Anforderungen 1.3)
  assert.deepEqual(St.validateSettings({ calName: 'x'.repeat(41) }).errors, { calName: 'calName' });
});

test('Kapazität NFR-27: 240 Gerichte, 520 Wochen, 50 Vorlagen < 5 MB', () => {
  const s = emptyState();
  for (let i = 0; i < 240; i++) St.createDish(s, { name: 'Gericht mit etwas längerem Namen ' + i, cat: 'haupt' });
  const ids = s.dishes.map((d) => d.id);
  const full = Array.from({ length: 14 }, (_, i) => [0, 1, 2, 3].map((k) => ids[(i * 4 + k) % 240]));
  let start = '2017-01-02';
  for (let w = 0; w < 520; w++) {
    St.setPeriodItems(s, start, full, 'replace');
    const [y, mo, da] = start.split('-').map(Number);
    start = new Date(Date.UTC(y, mo - 1, da + 7)).toISOString().slice(0, 10);
  }
  for (let t = 0; t < 50; t++) St.saveTemplate(s, 'Vorlage ' + t, full);
  assert.equal(Object.keys(s.meals).length, 520 * 7);
  const size = JSON.stringify(s).length * 2; // UTF-16
  assert.ok(size < 5 * 1024 * 1024, 'zu gross: ' + size);
  checkInvariants(s);
});

test('R-06 Schreibstellen editMeal/setMeal: Indizes der Anzeige, copy on write über geerbte Liste', async () => {
  const St = await import('../../js/store.js');
  const { sampleState } = await import('../../js/model.js');
  const s = sampleState();
  s.meals = {};
  const [a, b, c] = s.dishes.map((d) => d.id);
  St.setInheritedResolver((st, date, meal) => (date === '2026-12-08' && meal === 'M' ? Object.freeze([a, b, c]) : null));
  try {
    assert.deepEqual(St.effectiveMeal(s, '2026-12-08', 'M'), [a, b, c]);
    assert.equal(St.removeFromMeal(s, '2026-12-08', 'M', 1), b);
    assert.deepEqual(s.meals['2026-12-08'].M, [a, c], 'Überschreibung = effektive Liste ohne Eintrag 1');
    assert.equal(St.moveInMeal(s, '2026-12-08', 'M', 0, 1), true);
    assert.deepEqual(St.effectiveMeal(s, '2026-12-08', 'M'), [c, a]);
    // Verschieben aus einer geerbten Liste in ein anderes Feld
    delete s.meals['2026-12-08'];
    assert.equal(St.moveBetweenMeals(s, { date: '2026-12-08', meal: 'M' }, 2, { date: '2026-12-09', meal: 'A' }, 0), true);
    assert.deepEqual(s.meals['2026-12-08'].M, [a, b]);
    assert.deepEqual(s.meals['2026-12-09'].A, [c]);
    assert.equal(St.removeFromMeal(s, '2026-12-10', 'M', 0), null, 'ungültiger Index legt nichts an');
    assert.equal(s.meals['2026-12-10'], undefined);
    // forEachStoredList sieht Mahlzeiten und Vorlagen
    const kinds = new Set();
    St.forEachStoredList(s, (l, w) => kinds.add(w.kind));
    assert.deepEqual([...kinds].sort(), ['meal', 'template']);
    assert.equal(St.usage(s, c).fields, 1);
  } finally {
    St.setInheritedResolver(null);
  }
  // heute: setMeal([]) entfernt den Schlüssel (später: [] = bewusst leer)
  St.setMeal(s, '2026-12-09', 'A', []);
  assert.equal(s.meals['2026-12-09'], undefined);
  St.setMeal(s, '2026-12-09', 'A', [a]);
  assert.deepEqual(s.meals['2026-12-09'], { A: [a] });
});

test('US-44 mergeDishes: Beispiel F14 Schritt 9/10 (Abgleich nur über den Namen, Text gewinnt)', () => {
  const s = sampleState();
  St.createDish(s, { name: 'Hörnli mit Ghackets', cat: 'haupt' });
  St.reserveBlanks(s, 4);
  St.addToMeal(s, '2026-12-07', 'M', id(s, 'Lasagne'));
  St.addToMeal(s, '2026-12-07', 'M', id(s, 'Pizza'));
  St.addToMeal(s, '2026-12-09', 'A', id(s, 'Hörnli mit Ghackets'));
  St.updateSettings(s, { weekStart: { day: 4, meal: 'A' }, lunch: '11:45' });
  const keep = JSON.stringify({ meals: s.meals, templates: s.templates, settings: s.settings });
  const a = sampleState();
  St.createDish(a, { name: 'Kürbis «Spezial» & Co.', cat: 'spezial' });
  const tn = a.dishes.map((d) => ({ name: d.name, cat: d.cat, card: d.card }));
  tn.find((d) => d.name === 'Pizza').name = 'Pizza Margherita';
  tn.find((d) => d.name === 'Reis').cat = 'haupt';
  tn.find((d) => d.name === 'Lasagne').card = 40;
  tn.push({ name: 'Hirsotto', cat: 'beilage', card: 12 });
  const r = St.mergeDishes(s, tn);
  assert.deepEqual([r.added, r.changed, r.unchanged], [3, 4, 33]);
  assert.deepEqual(r.conflicts.map((c) => c.kind), ['displaced', 'displaced', 'renumber', 'reserved']);
  const by = (n) => s.dishes.find((d) => d.name === n);
  assert.deepEqual([by('Pizza Margherita').card, by('Pizza').card, by('Hörnli mit Ghackets').card, by('Lasagne').card, by('Hirsotto').card, by('Kürbis «Spezial» & Co.').card], [3, 41, 42, 40, 12, 36]);
  assert.equal(by('Reis').cat, 'haupt');
  assert.equal(s.dishes.length, 40);
  assert.deepEqual(s.blanks, [37, 38, 39]);
  assert.equal(JSON.stringify({ meals: s.meals, templates: s.templates, settings: s.settings }), keep, 'Planung, Vorlagen, Einstellungen byte-gleich');
  checkInvariants(s);
  // zweiter Abgleich mit demselben Ergebnis: nichts zu tun
  const again = St.mergeDishes(structuredClone(s), s.dishes.map((d) => ({ name: d.name, cat: d.cat, card: d.card })));
  assert.deepEqual([again.added, again.changed, again.unchanged], [0, 0, 40]);
});

test('US-44 mergeDishes: doppelte Namen/Nummern im Text bereinigt, Gerichte ohne id und ohne Nr.', () => {
  const s = sampleState();
  const r = St.mergeDishes(s, [{ name: 'Neu A', cat: 'haupt', card: null }, { name: 'neu a', cat: 'beilage', card: 50 }, { name: 'Neu B', cat: 'xyz', card: 60 }, { name: 'Neu C', cat: 'haupt', card: 60 }]);
  assert.equal(r.cleaned, 2);
  assert.equal(r.added, 3);
  assert.equal(s.dishes.find((d) => d.name === 'Neu A').card, 36);
  assert.equal(s.dishes.find((d) => d.name === 'Neu B').cat, 'haupt');
  assert.equal(s.dishes.find((d) => d.name === 'Neu B').card, 60);
  assert.notEqual(s.dishes.find((d) => d.name === 'Neu C').card, 60);
  checkInvariants(s);
});

test('V-12 suggestions: gleiches Feld der letzten 4 Wochen zuerst, dann häufig; ohne Gerichte im Feld', () => {
  const s = sampleState();
  St.addToMeal(s, '2026-12-02', 'A', id(s, 'Pizza')); // letzter Mi Abend
  St.addToMeal(s, '2026-11-25', 'A', id(s, 'Lasagne')); // vor 2 Wochen
  for (const d of ['2026-11-30', '2026-12-01', '2026-12-03']) St.addToMeal(s, d, 'M', id(s, 'Reis'));
  St.addToMeal(s, '2026-12-01', 'A', id(s, 'Brot'));
  St.addToMeal(s, '2026-12-09', 'A', id(s, 'Brot')); // schon im Feld
  const r = St.suggestions(s, '2026-12-09', 'A', 6);
  assert.deepEqual(r.map((x) => [x.dish.name, x.weeksAgo || 'oft']), [['Pizza', 1], ['Lasagne', 2], ['Reis', 'oft']]);
  assert.deepEqual(St.suggestions(sampleState(), '2026-12-09', 'A'), [], 'ohne Historie keine Vorschläge');
});

test('US-28 AK1/AK2: «Name in der Datei (optional)» leer → «Wochentisch», über 40 Zeichen → Fehler', async () => {
  const { buildIcs } = await import('../../js/ics.js');
  const s = sampleState();
  assert.deepEqual(St.validateSettings({ calName: '' }), { ok: true, value: { calName: 'Wochentisch' } });
  assert.deepEqual(St.validateSettings({ calName: '   ' }), { ok: true, value: { calName: 'Wochentisch' } });
  assert.equal(St.validateSettings({ calName: 'x'.repeat(41) }).ok, false);
  St.updateSettings(s, { calName: 'Familie' });
  St.updateSettings(s, { calName: '' });
  assert.equal(s.settings.calName, 'Wochentisch');
  const { text } = buildIcs([{ date: '2026-12-07', meal: 'M', names: ['Pizza'] }], { ...s.settings, calName: '' }, new Date('2026-12-09T09:00:00Z'));
  assert.ok(text.includes('X-WR-CALNAME:Wochentisch'));
});

test('Einstellung Einkauf (visuelle-hilfen.md § 3.2): prüfen, speichern, laden; fehlt = Vorgabe', () => {
  assert.deepEqual(St.validateSettings({ shopping: { day: 3, part: 'A' } }), { ok: true, value: { shopping: { day: 3, part: 'A' } } });
  assert.deepEqual(St.validateSettings({ shopping: 'nie' }).errors, { shopping: 'shopping' });
  const s = sampleState();
  St.updateSettings(s, { shopping: 'off' });
  assert.equal(s.settings.shopping, 'off');
  assert.equal(normalize(JSON.parse(JSON.stringify(s))).state.settings.shopping, 'off');
  const n = normalize({ ...JSON.parse(JSON.stringify(sampleState())), settings: { shopping: { day: 9, part: 'N' } } });
  assert.equal(n.state.settings.shopping, undefined);
  assert.ok(n.cleaned >= 1);
  assert.ok(!('shopping' in sampleState().settings), 'Vorgabe: nicht gespeichert');
});
