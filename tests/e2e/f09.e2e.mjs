// F9 Offline-Nutzung nach erstem Laden (V1, V2 als Stichprobe)
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { V, setup, teardown, openApp, btn, closeWelcome, addDishes, nav, chooseFile, fixture, weekContent, weekAction } from './helpers.mjs';

before(setup);
after(teardown);

for (const vp of [V.V1, V.V2]) {
  test(`F9 ${vp.name}`, async () => {
    const app = await openApp(vp, { sw: 'allow' });
    const { page, ctx } = app;
    const failed = [];
    page.on('requestfailed', (r) => failed.push(r.url()));
    await app.goto();
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    const caches = await page.evaluate(() => caches.keys());
    assert.deepEqual(caches, ['wochentisch-1.0.0-dev']);

    await ctx.setOffline(true);
    await page.reload();
    await page.waitForSelector('body[data-view="woche"]');
    assert.equal(await page.getByRole('group').filter({ has: page.getByRole('button', { name: /^Hinzufügen: / }) }).count(), 14);
    await closeWelcome(page);
    await addDishes(page, 'Montag Mittag', ['Spaghetti Bolognese', 'Gemischter Salat']);
    await addDishes(page, 'Freitag Abend', ['Pizza']);

    // Foto-Import mit Worker und js-aruco2 aus dem Cache
    await nav(page, 'Scannen');
    await page.getByRole('dialog', { name: 'Anleitung Scannen' }).getByRole('button', { name: 'Anleitung schliessen', exact: true }).click();
    await chooseFile(page, 'Aus Fotos wählen', fixture('scan-schraeg.jpg'));
    await page.waitForSelector('body[data-scan-state="review"]', { timeout: 20000 });
    await btn(page, 'Zurück zur Fotoauswahl').click();

    // Druckvorschau und iCal
    await nav(page, 'Drucken');
    await page.getByRole('dialog', { name: 'Anleitung Drucken' }).getByRole('button', { name: 'Alles klar', exact: true }).click();
    await page.getByRole('radio', { name: 'Wochenraster' }).click();
    await page.getByRole('region', { name: 'Vorschau' }).locator('.mkbox').first().waitFor();
    await nav(page, 'Woche');
    const [dl] = await Promise.all([page.waitForEvent('download'), weekAction(page, 'In Kalender exportieren')]);
    assert.equal(dl.suggestedFilename(), 'wochentisch-KW50-2026.ics');
    assert.deepEqual(failed.filter((u) => !u.startsWith('blob:')), [], 'fehlgeschlagene Requests');

    await ctx.setOffline(false);
    await page.reload();
    await page.waitForSelector('body[data-view="woche"]');
    assert.deepEqual(await weekContent(page), { 'Montag Mittag': ['Spaghetti Bolognese', 'Gemischter Salat'], 'Freitag Abend': ['Pizza'] });
    await app.finish();
  });
}
