// F8 Daten sichern und auf anderem Gerät importieren
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ALL, setup, teardown, openApp, btn, dialog, seedState, nav, chooseFile, fixture, stored, weekContent, OUT } from './helpers.mjs';

before(setup);
after(teardown);

const DEVICE_A = [
  ['add', '2026-12-07', 'M', 'Gemischter Salat'],
  ['add', '2026-12-07', 'M', 'Spaghetti Bolognese'],
  ['dish', 'Kürbisrisotto', 'haupt'],
  ['add', '2026-12-09', 'A', 'Kürbisrisotto'],
  ['add', '2026-12-11', 'A', 'Pizza'],
  ['saveTemplate', 'Testwoche A', '2026-12-07'],
  ['add', '2026-12-14', 'M', 'Gemischter Salat'],
  ['add', '2026-12-14', 'M', 'Spaghetti Bolognese'],
  ['add', '2026-12-16', 'A', 'Kürbisrisotto'],
  ['add', '2026-12-18', 'A', 'Pizza'],
  ['setting', 'lunch', '11:45'],
];

async function importFile(page, file) {
  await chooseFile(page, 'Daten importieren', file);
}

for (const vp of ALL) {
  test(`F8 ${vp.name}`, async () => {
    const A = await openApp(vp);
    await A.goto();
    await seedState(A.page, DEVICE_A);
    await nav(A.page, 'Mehr');
    const [dl] = await Promise.all([A.page.waitForEvent('download'), btn(A.page, 'Daten exportieren').click()]);
    assert.equal(dl.suggestedFilename(), 'wochentisch-daten-2026-12-09.json');
    fs.mkdirSync(OUT, { recursive: true });
    const exported = path.join(OUT, `f08-${vp.key}-${dl.suggestedFilename()}`);
    await dl.saveAs(exported);
    const data = JSON.parse(fs.readFileSync(exported, 'utf8'));
    for (const k of ['schema', 'dishes', 'meals', 'templates', 'blanks', 'settings']) assert.ok(k in data, k);
    await A.page.getByText('Zuletzt exportiert: 9. Dez. 2026').waitFor();
    const stateA = await stored(A.page);

    const B = await openApp(vp);
    const { page } = B;
    await B.goto();
    await seedState(page, [['add', '2026-12-07', 'M', 'Pizza']]);
    const beforeB = JSON.stringify(await stored(page));
    await nav(page, 'Mehr');

    await importFile(page, fixture('import-kaputt.json'));
    await page.getByRole('alert').getByText('Die Datei konnte nicht gelesen werden. Es wurde nichts geändert.').waitFor();
    await importFile(page, fixture('import-fremd.json'));
    await page.getByRole('alert').getByText('Die Datei konnte nicht gelesen werden. Es wurde nichts geändert.').waitFor();
    await importFile(page, fixture('import-zukunft.json'));
    await page.getByRole('alert').getByText(/Bitte App aktualisieren/).waitFor();
    assert.equal(JSON.stringify(await stored(page)), beforeB);

    // 4 Import der Sicherung
    await importFile(page, exported);
    const d = dialog(page, 'Daten importieren?');
    await d.getByText('37 Gerichte, 2 Wochen, 2 Vorlagen. Alle Daten auf diesem Gerät werden ersetzt.').waitFor();
    await d.getByRole('button', { name: 'Zuerst sichern' }).waitFor();
    await d.getByRole('button', { name: 'Importieren' }).click();
    await page.waitForSelector('body[data-view="woche"]');
    await page.getByRole('status').getByText('Daten importiert').waitFor();
    assert.deepEqual((await weekContent(page))['Montag Mittag'], ['Gemischter Salat', 'Spaghetti Bolognese']);
    const stateB = await stored(page);
    assert.equal(JSON.stringify(stateB), JSON.stringify(stateA), 'Nutzdaten gleich');
    assert.equal(stateB.settings.lunch, '11:45');
    assert.deepEqual(stateB.templates.map((t) => t.name), ['Beispielwoche', 'Testwoche A']);

    // 5 teilweise beschädigt
    await nav(page, 'Mehr');
    await importFile(page, fixture('import-teilweise.json'));
    await dialog(page, 'Daten importieren?').getByRole('button', { name: 'Importieren' }).click();
    await page.getByRole('status').getByText('Daten importiert – 4 Einträge bereinigt.').waitFor();
    const s = await stored(page);
    const cards = s.dishes.map((x) => x.card).filter((c) => c !== null);
    assert.equal(new Set(cards).size, cards.length);
    await A.finish();
    await B.finish();
  });
}

test('NFR-25: Speichern nicht möglich → Meldung, App bleibt bedienbar', async () => {
  const app = await openApp(ALL[1]);
  const { page } = app;
  await app.ctx.addInitScript(() => {
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === 'wochentisch:data') throw Object.assign(new Error('voll'), { name: 'QuotaExceededError' });
      return orig.call(this, k, v);
    };
  });
  await app.goto();
  await page.getByRole('button', { name: 'Willkommen schliessen' }).click();
  await btn(page, 'Hinzufügen: Montag Mittag').click();
  const d = dialog(page, 'Montag Mittag');
  await d.getByRole('button', { name: 'Pizza', exact: true }).click();
  await d.getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('alert').getByText('Speichern nicht möglich – bitte Daten exportieren.').waitFor();
  assert.deepEqual((await weekContent(page))['Montag Mittag'], ['Pizza']);
  await app.finish();
});

test('US-32 AK3: beschädigte Daten → Beispieldaten und Meldung', async () => {
  const app = await openApp(ALL[0], { init: { 'wochentisch:data': '{kaputt' } });
  const { page } = app;
  await app.goto();
  await page.getByText('Gespeicherte Daten waren beschädigt. Die App startet mit den Beispieldaten.').waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem('wochentisch:corrupt')), '{kaputt');
  await app.finish();
});
