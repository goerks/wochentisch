// F2 Vorlage speichern und auf nächste Woche anwenden (+ F2b)
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { ALL, setup, teardown, openApp, btn, dialog, addDishes, weekAction, seedState, weekContent, heading1, nav } from './helpers.mjs';

before(setup);
after(teardown);

const F1_END = [
  ['add', '2026-12-07', 'M', 'Gemischter Salat'],
  ['add', '2026-12-07', 'M', 'Spaghetti Bolognese'],
  ['dish', 'Kürbisrisotto', 'haupt'],
  ['add', '2026-12-09', 'A', 'Kürbisrisotto'],
  ['add', '2026-12-11', 'A', 'Pizza'],
];
const TEMPLATE = {
  'Montag Mittag': ['Gemischter Salat', 'Spaghetti Bolognese'],
  'Mittwoch Abend': ['Kürbisrisotto'],
  'Freitag Abend': ['Pizza'],
};

for (const vp of ALL) {
  test(`F2 ${vp.name}`, async () => {
    const app = await openApp(vp);
    const { page } = app;
    await app.goto();
    await seedState(page, F1_END);

    // 1 Als Vorlage speichern
    await weekAction(page, 'Als Vorlage speichern');
    const d = dialog(page, 'Als Vorlage speichern');
    assert.equal(await d.getByRole('textbox', { name: 'Name' }).inputValue(), 'Vorlage KW 50');
    await d.getByRole('textbox', { name: 'Name' }).fill('Testwoche A');
    await d.getByRole('button', { name: 'Speichern' }).click();
    await page.getByRole('status').getByText('Vorlage „Testwoche A“ gespeichert').waitFor();

    // 2–3
    await btn(page, 'Nächste Woche').click();
    assert.equal(await heading1(page), 'KW 51 · 14.–20. Dez. 2026');
    await addDishes(page, 'Dienstag Mittag', ['Tomatensuppe']);

    // 4 Ergänzen
    await weekAction(page, 'Vorlage anwenden');
    let a = dialog(page, 'Vorlage anwenden');
    await a.getByRole('button', { name: /Testwoche A/ }).click();
    await a.getByText('KW 51 ist nicht leer.').waitFor();
    await a.getByRole('button', { name: 'Ergänzen' }).click();
    assert.deepEqual(await weekContent(page), { ...TEMPLATE, 'Dienstag Mittag': ['Tomatensuppe'] });
    await page.getByRole('status').getByText('Vorlage „Testwoche A“ angewendet').waitFor();

    // 5 Rückgängig
    await btn(page, 'Rückgängig').click();
    assert.deepEqual(await weekContent(page), { 'Dienstag Mittag': ['Tomatensuppe'] });

    // 6 Ersetzen
    await weekAction(page, 'Vorlage anwenden');
    a = dialog(page, 'Vorlage anwenden');
    await a.getByRole('button', { name: /Testwoche A/ }).click();
    await a.getByRole('button', { name: 'Ersetzen' }).click();
    assert.deepEqual(await weekContent(page), TEMPLATE);

    // 7 Vorlagen verwalten: umbenennen, Beispielwoche löschen
    await weekAction(page, 'Vorlagen verwalten');
    await page.getByRole('heading', { name: 'Vorlagen', level: 1 }).waitFor();
    await page.getByRole('link', { name: /Testwoche A/ }).click();
    await btn(page, 'Umbenennen').click();
    const r = dialog(page, 'Vorlage umbenennen');
    await r.getByRole('textbox', { name: 'Name' }).fill('Testwoche B');
    await r.getByRole('button', { name: 'Speichern' }).click();
    assert.equal(await heading1(page), 'Testwoche B');
    await page.getByRole('link', { name: 'Vorlagen' }).click();
    await page.getByRole('link', { name: /Beispielwoche/ }).click();
    await btn(page, 'Vorlage löschen').click();
    const c = dialog(page, 'Vorlage „Beispielwoche“ löschen?');
    await c.getByRole('button', { name: 'Löschen' }).click();
    await page.getByRole('heading', { name: 'Vorlagen', level: 1 }).waitFor();
    const names = await page.locator('a.row.tpl b').allTextContents();
    assert.deepEqual(names, ['Testwoche B']);
    await nav(page, 'Woche');
    assert.equal(await heading1(page), 'KW 51 · 14.–20. Dez. 2026');
    assert.deepEqual(await weekContent(page), TEMPLATE);
    await btn(page, 'Heute').click();
    assert.deepEqual(await weekContent(page), TEMPLATE);
    await app.finish();
  });
}

test('F2b Beispielwoche auf leere KW 52 ohne Rückfrage', async () => {
  const app = await openApp(ALL[1]);
  const { page } = app;
  await app.goto();
  await seedState(page, []);
  await btn(page, 'Nächste Woche').click();
  await btn(page, 'Nächste Woche').click();
  assert.equal(await heading1(page), 'KW 52 · 21.–27. Dez. 2026');
  await weekAction(page, 'Vorlage anwenden');
  const a = dialog(page, 'Vorlage anwenden');
  await a.getByRole('button', { name: /Beispielwoche/ }).click();
  await a.waitFor({ state: 'detached' });
  const c = await weekContent(page);
  assert.equal(Object.keys(c).length, 14);
  assert.deepEqual(c['Montag Mittag'], ['Spaghetti Bolognese', 'Gemischter Salat']);
  await app.finish();
});
