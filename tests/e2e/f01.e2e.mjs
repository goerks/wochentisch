// F1 Erster Start und Woche digital planen
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { ALL, setup, teardown, openApp, btn, field, fieldNames, closeWelcome, addDishes, dialog, heading1, nav, noHorizontalScroll, touchTargets, screenshot } from './helpers.mjs';

before(setup);
after(teardown);

for (const vp of ALL) {
  test(`F1 ${vp.name}`, async () => {
    const app = await openApp(vp);
    const { page } = app;
    const t0 = Date.now();
    await app.goto();
    await page.getByRole('group', { name: 'Montag Mittag', exact: true }).waitFor();
    // NFR-04 (Näherung im Test: Laden bis 14 Felder sichtbar, gemessen im Testprozess)
    assert.ok(Date.now() - t0 < 2000, 'Start bis Felder sichtbar: ' + (Date.now() - t0) + ' ms');

    // 2 Willkommenshinweis
    await page.getByRole('heading', { name: 'Willkommen bei Wochentisch' }).waitFor();
    await screenshot(page, `f01-${vp.key}-willkommen`);
    await closeWelcome(page);

    // 3 Kopfzeile
    assert.equal(await heading1(page), 'KW 50 · 7.–13. Dez. 2026');
    assert.equal(await page.getByRole('group').filter({ has: page.getByRole('button', { name: /^Hinzufügen: / }) }).count(), 14);
    if (vp.key === 'V2') {
      assert.ok(await page.locator('.g-day.today').textContent().then((t) => t.includes('Heute, 9. Dez.')));
    } else {
      await page.getByRole('heading', { name: 'Mittwoch 9. Dez., heute' }).waitFor();
    }
    assert.equal(await btn(page, 'Heute').count(), 0);

    // 4–6 Gerichte hinzufügen, neu anlegen
    await btn(page, 'Hinzufügen: Montag Mittag').click();
    const d1 = dialog(page, 'Montag Mittag');
    await d1.getByRole('searchbox', { name: 'Gericht suchen' }).fill('Spag');
    await d1.getByRole('button', { name: 'Spaghetti Bolognese', exact: true }).click();
    await d1.getByText('Im Feld: Spaghetti Bolognese').waitFor();
    await d1.getByRole('searchbox', { name: 'Gericht suchen' }).fill('Gemischter Salat');
    await d1.getByRole('button', { name: 'Gemischter Salat', exact: true }).click();
    if (vp.key === 'V1') await screenshot(page, 'f01-V1-auswahl');
    await d1.getByRole('button', { name: 'Fertig' }).click();
    await addDishes(page, 'Freitag Abend', ['Pizza']);

    await btn(page, 'Hinzufügen: Mittwoch Abend').click();
    const d3 = dialog(page, 'Mittwoch Abend');
    await d3.getByRole('searchbox', { name: 'Gericht suchen' }).fill('Kürbisrisotto');
    await d3.getByRole('button', { name: '„Kürbisrisotto“ neu anlegen' }).click();
    await d3.getByText('Das Gericht bekommt die Kärtchen-Nummer 36.').waitFor();
    await d3.getByRole('radio', { name: 'Hauptgericht' }).check();
    await d3.getByRole('button', { name: 'Anlegen und hinzufügen' }).click();
    await d3.getByText('Im Feld: Kürbisrisotto').waitFor();
    await d3.getByRole('button', { name: 'Fertig' }).click();
    await d3.waitFor({ state: 'detached' });
    assert.deepEqual(await fieldNames(page, 'Mittwoch Abend'), ['Kürbisrisotto']);

    // 7 Reihenfolge
    if (vp.key === 'V2') {
      const sel = btn(page, 'Gemischter Salat verschieben');
      await sel.click();
      assert.equal(await sel.getAttribute('aria-expanded'), 'true');
      await screenshot(page, 'f01-V2-verschieben');
    }
    await btn(page, 'Gemischter Salat nach oben').click();
    assert.deepEqual(await fieldNames(page, 'Montag Mittag'), ['Gemischter Salat', 'Spaghetti Bolognese']);
    if (vp.key === 'V2') await page.keyboard.press('Escape');

    // 8 Entfernen und Rückgängig
    await btn(page, 'Pizza entfernen').click();
    assert.deepEqual(await fieldNames(page, 'Freitag Abend'), []);
    await page.getByRole('status').getByText('Entfernt').waitFor();
    await btn(page, 'Rückgängig').click();
    assert.deepEqual(await fieldNames(page, 'Freitag Abend'), ['Pizza']);

    // Gerichteliste: Kürbisrisotto mit Nr. 36
    await nav(page, 'Gerichte');
    const row = btn(page, 'Kürbisrisotto');
    assert.match(await row.textContent(), /Nr\. 36/);
    await nav(page, 'Woche');

    // 9 Neu laden
    await page.reload();
    await page.waitForSelector('body[data-view="woche"]');
    assert.equal(await page.getByRole('heading', { name: 'Willkommen bei Wochentisch' }).count(), 0);
    assert.deepEqual(await fieldNames(page, 'Montag Mittag'), ['Gemischter Salat', 'Spaghetti Bolognese']);
    assert.deepEqual(await fieldNames(page, 'Mittwoch Abend'), ['Kürbisrisotto']);
    assert.deepEqual(await fieldNames(page, 'Freitag Abend'), ['Pizza']);
    await screenshot(page, `f01-${vp.key}-woche`);

    // 10 Wochenwechsel
    await btn(page, 'Nächste Woche').click();
    assert.equal(await heading1(page), 'KW 51 · 14.–20. Dez. 2026');
    assert.deepEqual(await fieldNames(page, 'Montag Mittag'), []);
    await btn(page, 'Heute').click();
    assert.equal(await heading1(page), 'KW 50 · 7.–13. Dez. 2026');

    // Layout
    if (vp.key === 'V2') {
      const ok = await page.evaluate(() => [...document.querySelectorAll('section.cell')].every((c) => c.getBoundingClientRect().bottom <= document.getElementById('main').getBoundingClientRect().bottom + 1));
      assert.ok(ok, 'V2: alle 14 Felder ohne Scrollen sichtbar');
    } else {
      await noHorizontalScroll(page);
    }
    await touchTargets(page);
    // NFR-18
    const vpMeta = await page.locator('meta[name=viewport]').getAttribute('content');
    assert.ok(!/maximum-scale|user-scalable/.test(vpMeta));
    await app.finish();
  });
}
