// F14 (Iteration 2, Auftraggeber B-07): Daten als Text kopieren und wieder einfügen;
// ausserdem: ein selbst angelegtes Gericht bekommt eine Kärtchen-Nummer, ist druckbar und wird beim Scan erkannt.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { V, setup, teardown, openApp, btn, dialog, nav, stored, seedState, baseUrl } from './helpers.mjs';

before(setup);
after(teardown);

const payloadOf = (s) => ({ dishes: s.dishes, meals: s.meals, templates: s.templates, blanks: s.blanks, retired: s.retired, settings: s.settings, schema: s.schema });

for (const vp of [V.V1, V.V2]) {
  test(`F14 Text-Export → Text-Import ergibt identische Daten (${vp.key})`, async () => {
    const app = await openApp(vp);
    const { page, ctx } = app;
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: baseUrl() });
    await app.goto();
    await seedState(page, [
      ['setting', 'weekStart', { day: 4, meal: 'A' }],
      ['template', 'Beispielwoche', '2026-12-04'],
      ['dish', 'Kürbis «Spezial» & Co.', 'spezial'],
      ['add', '2026-12-09', 'A', 'Kürbis «Spezial» & Co.'],
      ['blanks', 2],
    ]);
    const before = await stored(page);

    // Als Text kopieren (Zwischenablage + sichtbares Feld)
    await nav(page, 'Mehr');
    await btn(page, 'Als Text kopieren').click();
    const d = dialog(page, 'Als Text kopieren');
    const field = d.getByRole('textbox', { name: 'Daten als Text' });
    const shown = await field.inputValue();
    assert.ok(shown.startsWith('{\n "app": "wochentisch",\n "schema": 2,'), shown.slice(0, 60));
    await d.getByRole('button', { name: 'Kopieren' }).click();
    await d.getByText('Text kopiert.').waitFor();
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    assert.equal(clip, shown);
    // Auswahl «Nur Gerichte»
    await d.getByRole('radio', { name: 'Nur Gerichte' }).click();
    const dishesOnly = JSON.parse(await field.inputValue());
    assert.equal(dishesOnly.meals, undefined);
    assert.equal(dishesOnly.dishes.length, before.dishes.length);
    await d.getByRole('button', { name: 'Fertig' }).click();

    // Alle Daten löschen, dann Text einfügen
    await btn(page, 'Alle Daten löschen').click();
    await dialog(page, 'Alle Daten löschen?').getByRole('button', { name: 'Weiter' }).click();
    await dialog(page, 'Wirklich alles löschen?').getByRole('button', { name: 'Endgültig löschen' }).click();
    await page.waitForSelector('body[data-view="woche"]');
    if (await btn(page, 'Willkommen schliessen').count()) await btn(page, 'Willkommen schliessen').click(); // nach «Alle Daten löschen» wie beim ersten Start
    assert.ok(!((await stored(page))?.dishes || []).some((x) => x.name.startsWith('Kürbis')), 'Daten gelöscht');
    await nav(page, 'Mehr');
    await btn(page, 'Text einfügen').click();
    const p = dialog(page, 'Text einfügen');
    // ungültiger Text: Meldung, nichts geändert
    await p.getByRole('textbox', { name: 'Text der Sicherung' }).fill('Hallo, das ist kein Export');
    await p.getByRole('button', { name: 'Prüfen' }).click();
    await p.getByRole('alert').getByText('keine Wochentisch-Sicherung').waitFor();
    await p.getByRole('textbox', { name: 'Text der Sicherung' }).fill(clip);
    await p.getByRole('button', { name: 'Prüfen' }).click();
    const c = dialog(page, 'Daten importieren?');
    await c.getByRole('button', { name: 'Zuerst sichern' }).waitFor(); // Sicherung wird angeboten
    await c.getByRole('button', { name: 'Importieren' }).click();
    await page.waitForSelector('body[data-view="woche"]');
    await page.getByRole('status').getByText('Daten importiert').waitFor();
    assert.deepEqual(payloadOf(await stored(page)), payloadOf(before), 'Roundtrip identisch');
    assert.equal(await page.locator('h1').first().textContent().then((t) => t.replace(/\s+/g, ' ').trim()), 'KW 50 · 4.–11. Dez. 2026');
    await app.finish();
  });
}

test('F14b Zwischenablage verweigert: Hinweis und markierter Text', async () => {
  const app = await openApp(V.V1);
  const { page } = app;
  await app.goto();
  await seedState(page, []);
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new DOMException('nein', 'NotAllowedError')) }, configurable: true });
  });
  await nav(page, 'Mehr');
  await btn(page, 'Als Text kopieren').click();
  const d = dialog(page, 'Als Text kopieren');
  await d.getByRole('button', { name: 'Kopieren' }).click();
  await d.getByText('Kopieren nicht möglich').waitFor();
  const sel = await page.evaluate(() => {
    const t = document.activeElement;
    return t.tagName === 'TEXTAREA' && t.selectionStart === 0 && t.selectionEnd === t.value.length && t.value.length > 1000;
  });
  assert.ok(sel, 'Textfeld fokussiert und ganz markiert');
  await app.finish();
});

test('F14c Eigenes Gericht: Kärtchen-Nummer, Druck und Erkennung im Scan', async () => {
  const app = await openApp(V.V2);
  const { page, ctx } = app;
  await app.goto();
  await seedState(page, []);
  // 1 anlegen → nächste freie Nummer (36 Beispielgerichte belegen 0–35)
  await nav(page, 'Gerichte');
  await btn(page, 'Neues Gericht').click();
  const nd = dialog(page, 'Neues Gericht');
  await nd.getByText('Kärtchen-Nummer: bekommt Nr. 36').waitFor();
  await nd.getByRole('textbox', { name: 'Name' }).fill('Kürbisrisotto');
  await nd.getByRole('radio', { name: 'Hauptgericht' }).check();
  await nd.getByRole('button', { name: 'Speichern' }).last().click();
  await nd.waitFor({ state: 'detached' });
  const dish = (await stored(page)).dishes.find((x) => x.name === 'Kürbisrisotto');
  assert.equal(dish.card, 36);

  // 2 druckbar: Kärtchen auf dem Bogen mit Name und Nummer
  await nav(page, 'Drucken');
  await page.getByRole('radio', { name: 'Kärtchen' }).click();
  const card = page.getByRole('region', { name: 'Vorschau' }).locator('.card[data-card="36"]');
  await card.waitFor();
  assert.ok((await card.textContent()).includes('Kürbisrisotto') && (await card.textContent()).includes('Nr. 36'));
  await btn(page, 'Drucken').click();
  await page.waitForFunction(() => window.__printCount === 1);

  // 3 synthetisches Foto: echtes Raster + dieses Kärtchen (aus print.js) in «Mittwoch Mittag», von oben
  const scene = await ctx.newPage();
  await scene.setViewportSize({ width: 1240, height: 900 });
  await scene.goto(baseUrl() + '/css/print.css'); // gleiche Origin, damit die Module geladen werden können
  await scene.evaluate(async () => {
    for (const src of ['/vendor/js-aruco2/cv.js', '/vendor/js-aruco2/aruco.js']) {
      const el = document.createElement('script');
      el.src = src;
      await new Promise((r) => {
        el.onload = r;
        document.head.append(el);
      });
    }
    const P = await import('/js/print.js');
    const L = await import('/js/layout.js');
    document.documentElement.innerHTML = '<head><link rel="stylesheet" href="/css/print.css"></head><body style="margin:0;background:#8a7a66"><div id="scene" style="padding:40px;display:inline-block"></div></body>';
    await new Promise((r) => document.querySelector('link').addEventListener('load', r));
    const host = document.getElementById('scene');
    host.innerHTML = P.rasterPage();
    const pos = L.cardSlotPosition(2, 'M', 0);
    host.querySelector('.pg').insertAdjacentHTML('beforeend', P.cardHtml({ card: 36, name: 'Kürbisrisotto', cat: 'haupt' }, pos.x, pos.y));
  });
  const png = await scene.locator('#scene').screenshot({ scale: 'device' });
  await scene.close();

  await nav(page, 'Scannen');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), btn(page, 'Aus Fotos wählen').click()]);
  await chooser.setFiles({ name: 'foto.png', mimeType: 'image/png', buffer: png });
  await page.waitForSelector('body[data-scan-state="review"]', { timeout: 20000 });
  assert.ok((await page.locator('.summary').textContent()).includes('1 Kärtchen erkannt, davon 0 neu zu benennen'));
  await page.getByRole('cell', { name: 'Mittwoch 9. Dez. Mittag', exact: true }).getByText('Kürbisrisotto').waitFor();
  await btn(page, 'Übernehmen').click();
  await page.waitForSelector('body[data-view="woche"]');
  const s = await stored(page);
  assert.deepEqual(s.meals['2026-12-09'].M, [dish.id]);
  await app.finish();
});
