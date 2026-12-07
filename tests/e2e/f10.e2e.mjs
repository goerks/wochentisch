// F10 Woche kopieren und leeren
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { ALL, setup, teardown, openApp, btn, dialog, seedState, weekAction, weekContent, heading1 } from './helpers.mjs';

before(setup);
after(teardown);

for (const vp of ALL) {
  test(`F10 ${vp.name}`, async () => {
    const app = await openApp(vp);
    const { page } = app;
    await app.goto();
    await seedState(page, [['template', 'Beispielwoche', '2026-12-07'], ['add', '2026-12-14', 'M', 'Pizza']]);
    const kw50 = await weekContent(page);

    // 1 kopieren, nächste Woche, Ergänzen
    await weekAction(page, 'Woche kopieren');
    const d = dialog(page, 'Woche kopieren');
    await d.getByRole('radio', { name: 'Nächste Woche' }).click();
    await d.getByText('KW 51 hat schon 1 belegtes Feld.').waitFor();
    assert.equal(await d.getByRole('button', { name: 'Kopieren' }).getAttribute('aria-disabled'), 'true');
    await d.getByRole('radio', { name: 'Ergänzen' }).click();
    await d.getByRole('button', { name: 'Kopieren' }).click();
    await page.getByRole('status').getByText('In KW 51 kopiert').waitFor();

    // 2 Zur Woche wechseln
    await btn(page, 'Zur Woche wechseln').click();
    assert.equal(await heading1(page), 'KW 51 · 14.–20. Dez. 2026');
    const step2 = await weekContent(page);
    assert.deepEqual(step2['Montag Mittag'], ['Pizza', 'Spaghetti Bolognese', 'Gemischter Salat']);
    assert.equal(Object.keys(step2).length, 14);

    // 3 Leeren: Abbrechen, dann Leeren
    await weekAction(page, 'Woche leeren');
    let c = dialog(page, 'Alle 14 Felder der KW 51 leeren?');
    await c.getByText('Die Gerichte bleiben in der Gerichteliste.').waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Abbrechen');
    await c.getByRole('button', { name: 'Abbrechen' }).click();
    assert.deepEqual(await weekContent(page), step2);
    await weekAction(page, 'Woche leeren');
    c = dialog(page, 'Alle 14 Felder der KW 51 leeren?');
    await c.getByRole('button', { name: 'Leeren' }).click();
    assert.deepEqual(await weekContent(page), {});
    await page.getByRole('status').getByText('KW 51 geleert').waitFor();

    // 4 Rückgängig
    await btn(page, 'Rückgängig').click();
    assert.deepEqual(await weekContent(page), step2);

    // 5 Leeren → danach deaktiviert
    await weekAction(page, 'Woche leeren');
    await dialog(page, 'Alle 14 Felder der KW 51 leeren?').getByRole('button', { name: 'Leeren' }).click();
    assert.deepEqual(await weekContent(page), {});
    await btn(page, 'Wochenaktionen').click();
    assert.equal(await dialog(page, 'Wochenaktionen').getByRole('button', { name: 'Woche leeren' }).isDisabled(), true);
    await page.keyboard.press('Escape');
    await btn(page, 'Heute').click();
    assert.deepEqual(await weekContent(page), kw50);
    await app.finish();
  });
}
