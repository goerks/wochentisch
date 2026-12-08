// F13 Teil A (NFR-34, T-16): Doppeltipp auf bestätigende und auslösende Schaltflächen löst genau einmal aus.
// Touch-Doppeltipp = zwei Tipps an derselben Stelle im Abstand von 90 ms bzw. 150 ms; Doppelklick der Maus (V2).
// Systematisch: Für jede Schaltfläche in den Dialogen wird das Ergebnis eines Doppeltipps mit dem eines einfachen
// Tipps verglichen (Daten, offene Dialoge, Bereich).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { V, ALL, setup, teardown, openApp, btn, dialog, nav, stored, seedState, fieldNames, weekAction, fixture } from './helpers.mjs';

before(setup);
after(teardown);

const S13 = [['template', 'Beispielwoche', '2026-12-07'], ['blanks', 6]];
const raw = (page) => page.evaluate(() => localStorage.getItem('wochentisch:data'));

/** Zwei Tipps an der Stelle des ersten (auch wenn dort inzwischen etwas anderes liegt). */
async function doubleTap(page, locator, gap) {
  await locator.scrollIntoViewIfNeeded();
  const b = await locator.boundingBox();
  const x = b.x + b.width / 2;
  const y = b.y + b.height / 2;
  if (gap === 'dblclick') return page.mouse.dblclick(x, y);
  await page.touchscreen.tap(x, y);
  await page.waitForTimeout(gap);
  await page.touchscreen.tap(x, y);
}
const openDialogs = (page) => page.locator('dialog[open]').evaluateAll((els) => els.map((d) => d.querySelector('h2')?.textContent.trim()));
const settle = (page) => page.waitForTimeout(400);

/** Zustand nach Namen (IDs sind je Lauf zufällig). */
async function snapshot(page) {
  const s = await stored(page);
  const name = (id) => s?.dishes.find((d) => d.id === id)?.name;
  return {
    dishes: s?.dishes.map((d) => [d.name, d.cat, d.card]),
    meals: s && Object.fromEntries(Object.entries(s.meals).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([m, ids]) => [m, ids.map(name)]))])),
    templates: s?.templates.map((t) => [t.name, t.meals.map((l) => l.map(name))]),
    blanks: s?.blanks,
    settings: s?.settings,
    dialogs: await openDialogs(page),
    view: await page.locator('body').getAttribute('data-view'),
  };
}

const MODES = [
  [V.V1, 90],
  [V.V1, 150],
  [V.V2, 'dblclick'],
  [V.V2, 90],
  [V.V3, 90],
  [V.V3, 150],
];

for (const [vp, gap] of MODES) {
  test(`F13 Teil A Schritte 1–8 (${vp.key}, ${gap === 'dblclick' ? 'Doppelklick' : gap + ' ms'})`, async () => {
    const app = await openApp(vp);
    const { page } = app;
    await app.goto();
    await seedState(page, S13);
    const mm = page.getByRole('group', { name: 'Montag Mittag', exact: true });
    // 1
    await doubleTap(page, mm.getByRole('button', { name: 'Spaghetti Bolognese entfernen' }), gap);
    await settle(page);
    assert.deepEqual(await fieldNames(page, 'Montag Mittag'), ['Gemischter Salat']);
    await btn(page, 'Rückgängig').click();
    assert.deepEqual(await fieldNames(page, 'Montag Mittag'), ['Spaghetti Bolognese', 'Gemischter Salat']);
    await mm.getByRole('button', { name: 'Spaghetti Bolognese entfernen' }).click();
    await page.waitForTimeout(700);
    await mm.getByRole('button', { name: 'Gemischter Salat entfernen' }).click();
    assert.deepEqual(await fieldNames(page, 'Montag Mittag'), []);
    await seedState(page, S13);
    // 2
    await nav(page, 'Gerichte');
    await btn(page, 'Neues Gericht').click();
    await dialog(page, 'Neues Gericht').getByRole('textbox', { name: 'Name' }).fill('Doppelgericht');
    await doubleTap(page, dialog(page, 'Neues Gericht').getByRole('button', { name: 'Speichern' }).last(), gap);
    await settle(page);
    assert.equal((await stored(page)).dishes.filter((d) => d.name === 'Doppelgericht').length, 1);
    assert.deepEqual(await openDialogs(page), []);
    await seedState(page, S13);
    // 3
    await nav(page, 'Woche');
    let before = await raw(page);
    await weekAction(page, 'Vorlage anwenden');
    await doubleTap(page, dialog(page, 'Vorlage anwenden').getByRole('button', { name: /Beispielwoche/ }), gap);
    await settle(page);
    await dialog(page, 'Vorlage anwenden').getByText('KW 50 ist nicht leer.').waitFor();
    assert.deepEqual(await fieldNames(page, 'Montag Mittag'), ['Spaghetti Bolognese', 'Gemischter Salat']);
    await dialog(page, 'Vorlage anwenden').getByRole('button', { name: 'Abbrechen' }).click();
    assert.equal(await raw(page), before);
    // 4
    await nav(page, 'Mehr');
    await doubleTap(page, btn(page, 'Alle Daten löschen'), gap);
    await settle(page);
    assert.deepEqual(await openDialogs(page), ['Alle Daten löschen?']);
    await dialog(page, 'Alle Daten löschen?').getByRole('button', { name: 'Abbrechen' }).click();
    assert.equal(await raw(page), before);
    // 5
    await nav(page, 'Gerichte');
    await doubleTap(page, btn(page, 'Nr. 36 freigeben'), gap);
    await settle(page);
    assert.deepEqual((await stored(page)).blanks, [37, 38, 39, 40, 41]);
    assert.deepEqual(await openDialogs(page), []);
    assert.ok(await btn(page, 'Rückgängig').isVisible());
    await seedState(page, S13);
    // 6
    await nav(page, 'Woche');
    await btn(page, 'Wochenaktionen').click();
    await doubleTap(page, dialog(page, 'Wochenaktionen').getByRole('button', { name: 'Woche leeren', exact: true }), gap);
    await settle(page);
    assert.deepEqual(await openDialogs(page), ['Alle 14 Felder der KW 50 leeren?']);
    await doubleTap(page, dialog(page, 'Alle 14 Felder der KW 50 leeren?').getByRole('button', { name: 'Leeren' }), gap);
    await settle(page);
    assert.deepEqual(await openDialogs(page), []);
    assert.equal(Object.keys((await stored(page)).meals).length, 0);
    await btn(page, 'Rückgängig').click();
    assert.deepEqual(await fieldNames(page, 'Montag Mittag'), ['Spaghetti Bolognese', 'Gemischter Salat']);
    // 7 Gegenprobe: Mehrfachauslösung zulässig
    await btn(page, 'Hinzufügen: Dienstag Mittag').click();
    const pk = dialog(page, 'Dienstag Mittag');
    await pk.getByRole('searchbox', { name: 'Gericht suchen' }).fill('Pizza');
    await doubleTap(page, pk.getByRole('button', { name: 'Pizza', exact: true }), gap);
    await settle(page);
    await pk.getByRole('button', { name: 'Fertig' }).click();
    // Iteration 3 (design.md § 12.3, V-09q): ein Doppeltipp auf dieselbe Zeile fügt das Gericht nur einmal hinzu;
    // getrennte Tipps (> 400 ms) fügen weiterhin mehrfach hinzu (US-03 AK4).
    let tue = await fieldNames(page, 'Dienstag Mittag');
    assert.equal(tue.filter((n) => n === 'Pizza').length, 1, 'Doppeltipp: Pizza einmal');
    await btn(page, 'Hinzufügen: Dienstag Mittag').click();
    await pk.getByRole('searchbox', { name: 'Gericht suchen' }).fill('Pizza');
    await pk.getByRole('button', { name: 'Pizza', exact: true }).click();
    await page.waitForTimeout(500);
    await pk.getByRole('searchbox', { name: 'Gericht suchen' }).fill('Pizza');
    await pk.getByRole('button', { name: 'Pizza', exact: true }).click();
    await pk.getByRole('button', { name: 'Fertig' }).click();
    tue = await fieldNames(page, 'Dienstag Mittag');
    assert.equal(tue.filter((n) => n === 'Pizza').length, 3, 'getrennte Tipps zählen');
    await nav(page, 'Drucken');
    await page.getByRole('radio', { name: 'Kärtchen' }).click();
    const reis = page.getByRole('spinbutton', { name: /Reis/ });
    const n0 = Number(await reis.inputValue());
    await doubleTap(page, btn(page, 'Reis mehr'), gap);
    await settle(page);
    assert.equal(Number(await page.getByRole('spinbutton', { name: /Reis/ }).inputValue()), n0 + 2, 'Stepper zählt jeden Tipp');
    // 8 Text-Import: vollständig und «Nur Gerichte»
    await seedState(page, S13);
    before = await raw(page);
    const full = JSON.stringify({ app: 'wochentisch', ...(await stored(page)), dishes: (await stored(page)).dishes.slice(0, 10) });
    await nav(page, 'Mehr');
    await btn(page, 'Text einfügen').click();
    await dialog(page, 'Text einfügen').getByRole('textbox', { name: 'Text der Sicherung' }).fill(full);
    await dialog(page, 'Text einfügen').getByRole('button', { name: 'Prüfen' }).click();
    await doubleTap(page, dialog(page, 'Daten importieren?').getByRole('button', { name: 'Importieren' }), gap);
    await settle(page);
    assert.equal((await stored(page)).dishes.length, 10);
    await btn(page, 'Rückgängig').click();
    assert.equal(await raw(page), before, 'ein Rückgängig stellt den Stand vor dem Import her');
    await nav(page, 'Mehr');
    await btn(page, 'Text einfügen').click();
    await dialog(page, 'Text einfügen').getByRole('textbox', { name: 'Text der Sicherung' }).fill(fs.readFileSync(fixture('text-nur-gerichte-konflikt.json'), 'utf8'));
    await dialog(page, 'Text einfügen').getByRole('button', { name: 'Prüfen' }).click();
    await doubleTap(page, dialog(page, 'Gerichte abgleichen?').getByRole('button', { name: 'Abgleichen' }), gap);
    await settle(page);
    assert.deepEqual(await openDialogs(page), []);
    await btn(page, 'Rückgängig').click();
    assert.equal(await raw(page), before);
    await app.finish();
  });
}

// ---------- systematisch: jede Schaltfläche der Dialoge, Doppeltipp = einfacher Tipp ----------

const SCENARIOS = [
  ['Wochenaktionen', async (p) => btn(p, 'Wochenaktionen').click(), (p) => dialog(p, 'Wochenaktionen')],
  ['Woche leeren', async (p) => weekAction(p, 'Woche leeren'), (p) => dialog(p, 'Alle 14 Felder der KW 50 leeren?')],
  ['Vorlage anwenden', async (p) => {
    await weekAction(p, 'Vorlage anwenden');
    await dialog(p, 'Vorlage anwenden').getByRole('button', { name: /Beispielwoche/ }).click();
    await p.waitForTimeout(600);
  }, (p) => dialog(p, 'Vorlage anwenden')],
  ['Woche kopieren', async (p) => {
    await weekAction(p, 'Woche kopieren');
    await dialog(p, 'Woche kopieren').getByRole('radio', { name: 'Nächste Woche' }).click();
    await p.waitForTimeout(600);
  }, (p) => dialog(p, 'Woche kopieren')],
  ['Alle Daten löschen 1', async (p) => {
    await nav(p, 'Mehr');
    await btn(p, 'Alle Daten löschen').click();
  }, (p) => dialog(p, 'Alle Daten löschen?')],
  ['Gericht löschen', async (p) => {
    await nav(p, 'Gerichte');
    await btn(p, 'Pizza').click();
    await dialog(p, 'Gericht bearbeiten').getByRole('button', { name: 'Gericht löschen' }).click();
  }, (p) => p.locator('dialog[open]').last()],
];
const SKIP = /sichern|exportieren|Kalender|Anleitung|Vorlagen verwalten|Teilen/i;

test('NFR-34 systematisch: Doppeltipp auf jede Dialog-Schaltfläche wirkt wie ein Tipp (V1, 90 ms)', async () => {
  const app = await openApp(V.V1);
  const { page } = app;
  await app.goto();
  const run = async (open, scope, name, tap) => {
    await seedState(page, S13);
    await nav(page, 'Woche');
    await open(page);
    const b = scope(page).getByRole('button', { name, exact: true }).first();
    if (tap) await doubleTap(page, b, 90);
    else {
      await b.scrollIntoViewIfNeeded();
      const box = await b.boundingBox();
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    }
    await page.waitForTimeout(500);
    const snap = await snapshot(page);
    while ((await page.locator('dialog[open]').count()) > 0) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(100);
    }
    return snap;
  };
  let checked = 0;
  for (const [label, open, scope] of SCENARIOS) {
    await seedState(page, S13);
    await nav(page, 'Woche');
    await open(page);
    const names = (await scope(page).getByRole('button').evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => e.getAttribute('aria-label') || e.textContent.trim()))).filter((n) => n && !SKIP.test(n));
    while ((await page.locator('dialog[open]').count()) > 0) await page.keyboard.press('Escape');
    for (const n of [...new Set(names)]) {
      const one = await run(open, scope, n, false);
      const two = await run(open, scope, n, true);
      assert.deepEqual(two, one, `${label} → «${n}»: Doppeltipp ≠ einfacher Tipp`);
      checked++;
    }
  }
  assert.ok(checked >= 15, 'geprüfte Schaltflächen: ' + checked);
  await app.finish();
});
