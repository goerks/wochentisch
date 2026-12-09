// F6 Foto-Import Fehlerfälle
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { ALL, setup, teardown, openApp, btn, seedState, nav, chooseFile, fixture, weekContent, stored, screenshot } from './helpers.mjs';

before(setup);
after(teardown);

async function expectError(page, texts) {
  await page.waitForSelector('body[data-scan-state="error"]', { timeout: 15000 });
  const alert = page.getByRole('alert');
  const t = await alert.textContent();
  for (const x of texts) assert.ok(t.includes(x), `«${x}» in «${t}»`);
  await btn(page, 'Neues Foto').waitFor();
  await btn(page, 'Abbrechen').waitFor();
  await btn(page, 'Tipps fürs Foto').waitFor();
}

for (const vp of ALL) {
  test(`F6 ${vp.name}`, async () => {
    const app = await openApp(vp);
    const { page } = app;
    await app.goto();
    await seedState(page, [['add', '2026-12-07', 'M', 'Pizza']]);
    const before = JSON.stringify(await stored(page));
    await nav(page, 'Scannen');

    // Iteration 5 (robuster Scan): erst unter 2 Eckmarkern ein Fehler mit Ecken-Skizze
    await chooseFile(page, 'Aus Fotos wählen', fixture('scan-ecke-fehlt.jpg'));
    await expectError(page, ['Ecken oben links, oben rechts und unten rechts nicht gefunden', 'Ecken nicht abdecken']);
    await page.getByRole('img', { name: 'Ecken: 1 von 4 gefunden' }).waitFor();
    await screenshot(page, `f06-${vp.key}-ecke`);

    // 2 Eckmarker (untere nicht gedruckt): Prüfansicht mit Hinweis, Felder richtig
    await chooseFile(page, 'Neues Foto', fixture('scan-zwei-ecken.jpg'));
    await page.waitForSelector('body[data-scan-state="review"]', { timeout: 20000 });
    await page.getByText('Nicht alle Ecken erkannt – bitte Zuordnung prüfen.').waitFor();
    assert.ok((await page.locator('#main').innerText()).includes('2 von 4 Ecken gefunden'));
    await screenshot(page, `f06-${vp.key}-zwei-ecken`);

    await chooseFile(page, 'Neues Foto', fixture('scan-ohne-raster.jpg'));
    await expectError(page, ['Kein Wochenraster gefunden', 'Es wurden Kärtchen erkannt, aber kein Raster.']);

    await chooseFile(page, 'Neues Foto', fixture('scan-leer.jpg'));
    await expectError(page, ['Keine Kärtchen im Raster erkannt.']);

    await chooseFile(page, 'Neues Foto', fixture('kein-bild.txt'));
    await expectError(page, ['Diese Datei ist kein Bild']);

    // Tipps fürs Foto → Anleitung Scannen, Fokus zurück
    await btn(page, 'Tipps fürs Foto').click();
    await page.getByRole('dialog', { name: 'Anleitung Scannen' }).getByRole('button', { name: 'Anleitung schliessen', exact: true }).click();
    assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Tipps fürs Foto');

    await btn(page, 'Abbrechen').click();
    await page.waitForSelector('body[data-scan-state="idle"]');
    await nav(page, 'Woche');
    assert.deepEqual(await weekContent(page), { 'Montag Mittag': ['Pizza'] });
    assert.equal(JSON.stringify(await stored(page)), before, 'localStorage unverändert');
    await app.finish();
  });
}
