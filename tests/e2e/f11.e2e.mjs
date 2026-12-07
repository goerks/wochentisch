// F11 Erstinstallation, Datenschutz und Zurücksetzen
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { ALL, setup, teardown, openApp, btn, dialog, closeWelcome, nav, baseUrl, stored, screenshot } from './helpers.mjs';

before(setup);
after(teardown);

for (const vp of ALL) {
  test(`F11a/b ${vp.name}`, async () => {
    // a: Safari-Browser (iOS-UA) → Installationshinweis
    const a = await openApp(vp, { installHint: true });
    let page = a.page;
    await a.goto();
    await closeWelcome(page);
    const hint = page.getByRole('region', { name: 'Installationshinweis' });
    await hint.waitFor();
    assert.ok((await hint.textContent()).includes('Zum Home-Bildschirm'));
    // B-11: iPad mit «Macintosh»-User-Agent wird als iPad erkannt (Teilen-Knopf oben)
    assert.ok((await hint.textContent()).includes(vp.key === 'V1' ? 'unten auf Teilen' : 'oben auf Teilen'), await hint.textContent());
    await screenshot(page, `f11-${vp.key}-installation`);
    await btn(page, 'Installationshinweis schliessen').click();
    await page.reload();
    await page.waitForSelector('body[data-view="woche"]');
    assert.equal(await page.getByRole('region', { name: 'Installationshinweis' }).count(), 0);

    // 3 Datenschutz
    await nav(page, 'Mehr');
    await page.getByRole('link', { name: 'Datenschutz' }).click();
    await page.getByRole('heading', { name: 'Datenschutz', level: 1 }).waitFor();
    const text = await page.locator('#main').textContent();
    for (const s of ['nur auf diesem Gerät', 'Fotos werden nicht gespeichert', 'kein Tracking', 'Daten exportieren']) assert.ok(text.includes(s), s);
    await page.getByRole('link', { name: 'Lizenz (MIT)' }).waitFor();
    await page.getByRole('link', { name: 'js-aruco2 (MIT)' }).waitFor();

    // 4 Hirsotto anlegen, alles löschen
    await nav(page, 'Gerichte');
    await btn(page, 'Neues Gericht').click();
    const n = dialog(page, 'Neues Gericht');
    await n.getByRole('textbox', { name: 'Name' }).fill('Hirsotto');
    await n.getByRole('radio', { name: 'Beilage' }).check();
    await n.getByRole('button', { name: 'Speichern' }).first().click();
    await btn(page, 'Hirsotto').waitFor();
    await nav(page, 'Mehr');
    await btn(page, 'Alle Daten löschen').click();
    const r1 = dialog(page, 'Alle Daten löschen?');
    await r1.getByRole('button', { name: 'Zuerst exportieren' }).waitFor();
    await r1.getByRole('button', { name: 'Weiter' }).click();
    const r2 = dialog(page, 'Wirklich alles löschen?');
    await r2.getByRole('button', { name: 'Endgültig löschen' }).click();
    await page.waitForSelector('body[data-view="woche"]');
    await page.getByRole('heading', { name: 'Willkommen bei Wochentisch' }).waitFor();
    assert.equal(await stored(page), null);
    await closeWelcome(page);
    await nav(page, 'Gerichte');
    await page.getByText('36 Gerichte · 0 leere Kärtchen').waitFor();
    assert.equal(await btn(page, 'Hirsotto').count(), 0);

    // 5 Manifest
    const man = await page.evaluate(async () => {
      const href = document.querySelector('link[rel=manifest]').href;
      const m = await (await fetch(href)).json();
      const ok = [];
      for (const i of m.icons) ok.push([i.sizes, (await fetch(new URL(i.src, href))).ok]);
      return { m, ok };
    });
    assert.equal(man.m.name, 'Wochentisch');
    assert.equal(man.m.display, 'standalone');
    assert.ok(man.ok.some(([s, ok]) => s === '192x192' && ok));
    assert.ok(man.ok.some(([s, ok]) => s === '512x512' && ok));
    assert.ok(man.ok.every(([, ok]) => ok));
    await a.finish();

    // b: Web-App (standalone) → kein Hinweis
    const b = await openApp(vp, { installHint: true, standalone: true });
    page = b.page;
    await b.goto();
    await closeWelcome(page);
    await page.waitForTimeout(200);
    assert.equal(await page.getByRole('region', { name: 'Installationshinweis' }).count(), 0);
    await nav(page, 'Mehr');
    assert.equal(await btn(page, 'Zum Home-Bildschirm').count(), 0);
    void baseUrl;
    await b.finish();
  });
}
