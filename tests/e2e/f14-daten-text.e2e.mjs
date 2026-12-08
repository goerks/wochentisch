// F14 Text-Export und Text-Import (anforderungen.md 1.2: US-42 … US-44, US-30 AK5/AK6) mit Varianten F14b–F14f.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { V, ALL, setup, teardown, openApp, btn, dialog, nav, stored, seedState, baseUrl, heading1, fieldNames, weekAction, fixture, chooseFile } from './helpers.mjs';

before(setup);
after(teardown);

const payloadOf = (s) => ({ dishes: s.dishes, meals: s.meals, templates: s.templates, blanks: s.blanks, retired: s.retired, settings: s.settings, schema: s.schema });
const raw = (page) => page.evaluate(() => localStorage.getItem('wochentisch:data'));
const TN = fs.readFileSync(fixture('text-nur-gerichte-konflikt.json'), 'utf8');

const DEVICE_A = [
  ['setting', 'weekStart', { day: 4, meal: 'A' }],
  ['template', 'Beispielwoche', '2026-12-04'],
  ['dish', 'Kürbis «Spezial» & Co.', 'spezial'],
  ['add', '2026-12-09', 'A', 'Kürbis «Spezial» & Co.'],
  ['blanks', 2],
  ['setting', 'lunch', '11:45'],
];
const DEVICE_B = [['add', '2026-12-07', 'M', 'Pizza'], ['setting', 'lunch', '12:15']];
const DEVICE_C = [
  ['dish', 'Hörnli mit Ghackets', 'haupt'],
  ['blanks', 4],
  ['setting', 'weekStart', { day: 4, meal: 'A' }],
  ['add', '2026-12-07', 'M', 'Lasagne'],
  ['add', '2026-12-07', 'M', 'Pizza'],
  ['add', '2026-12-09', 'A', 'Hörnli mit Ghackets'],
  ['add', '2026-12-11', 'M', 'Reis'],
  ['setting', 'lunch', '11:45'],
];

async function openPaste(page, text) {
  await nav(page, 'Mehr');
  await btn(page, 'Text einfügen').click();
  const d = dialog(page, 'Text einfügen');
  await d.getByRole('textbox', { name: 'Text der Sicherung' }).fill(text);
  await d.getByRole('button', { name: 'Prüfen' }).click();
  return d;
}

/** Schritte 9/10: Bestätigung «Gerichte abgleichen?» für TN auf Gerät C prüfen. */
async function checkMergeDialog(page) {
  const c = dialog(page, 'Gerichte abgleichen?');
  await c.waitFor();
  const t = (await c.innerText()).replace(/\s+/g, ' ');
  assert.ok(t.includes('3 neu, 4 geändert, 33 unverändert, Planung bleibt erhalten.'), t);
  assert.ok(t.includes('Vorlagen und Einstellungen bleiben ebenfalls unverändert.'), t);
  assert.ok(!t.includes('werden ersetzt'), t);
  const items = await c.getByRole('list', { name: 'Konflikte' }).getByRole('listitem').allTextContents();
  assert.deepEqual(items, [
    'Nr. 3: Pizza bekommt Nr. 41, Nr. 3 wird Pizza Margherita.',
    'Nr. 36: Hörnli mit Ghackets bekommt Nr. 42, Nr. 36 wird Kürbis «Spezial» & Co.',
    'Lasagne: Nr. 12 wird Nr. 40 (Kärtchen neu drucken).',
    'Nr. 40: Reservierung aufgehoben, Nr. 40 wird Lasagne.',
  ]);
  assert.equal(await dialog(page, 'Daten importieren?').count(), 0);
  return c;
}

async function checkMergeResult(page, beforeState) {
  const s = await stored(page);
  const by = (n) => s.dishes.find((d) => d.name === n);
  assert.equal(s.dishes.length, 40);
  assert.deepEqual(
    ['Pizza Margherita', 'Pizza', 'Hörnli mit Ghackets', 'Reis', 'Lasagne', 'Hirsotto', 'Kürbis «Spezial» & Co.'].map((n) => [by(n).card, by(n).cat]),
    [[3, 'haupt'], [41, 'haupt'], [42, 'haupt'], [16, 'haupt'], [40, 'haupt'], [12, 'beilage'], [36, 'spezial']],
  );
  assert.equal(new Set(s.dishes.map((d) => d.card)).size, 40, 'keine doppelte Nummer');
  assert.equal(new Set(s.dishes.map((d) => d.name.toLowerCase())).size, 40, 'kein doppelter Name');
  assert.deepEqual(s.blanks, [37, 38, 39]);
  assert.equal(JSON.stringify([s.meals, s.templates, s.settings]), JSON.stringify([beforeState.meals, beforeState.templates, beforeState.settings]), 'Planung, Vorlagen, Einstellungen byte-gleich');
}

for (const vp of ALL) {
  test(`F14 Schritte 1–12 (${vp.key})`, async () => {
    // Gerät A
    const A = await openApp(vp);
    await A.ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: baseUrl() });
    await A.goto();
    await seedState(A.page, DEVICE_A);
    const aBefore = await raw(A.page);
    await nav(A.page, 'Mehr');
    await btn(A.page, 'Als Text kopieren').click();
    const d = dialog(A.page, 'Als Text kopieren');
    const field = d.getByRole('textbox', { name: 'Daten als Text' });
    const full = await field.inputValue();
    const j = JSON.parse(full);
    assert.ok(full.startsWith('{') && full.includes('"app": "wochentisch"') && full.includes('"schema": 2'));
    assert.equal(j.dishes.length, 37);
    assert.deepEqual(j.blanks, [37, 38]);
    assert.deepEqual([j.settings.weekStart, j.settings.lunch], [{ day: 4, meal: 'A' }, '11:45']);
    assert.ok(!/Mozilla|userAgent/.test(full));
    await d.getByText('Der Text enthält alle Gerichte').waitFor();
    await d.getByRole('button', { name: 'Kopieren' }).click();
    await d.getByRole('status').getByText('Text kopiert. Du kannst ihn jetzt einfügen, z. B. in einen Chat.').waitFor();
    assert.equal(await A.page.evaluate(() => navigator.clipboard.readText()), full);
    // 2 Nur Gerichte
    await d.getByRole('radio', { name: 'Nur Gerichte' }).click();
    const k = JSON.parse(await field.inputValue());
    assert.deepEqual([k.scope, k.dishes.length, 'meals' in k, 'templates' in k, 'settings' in k], ['dishes', 37, false, false, false]);
    const hint = await d.innerText();
    assert.ok(hint.includes('ohne Planung') && hint.includes('Planung bleibt erhalten'));
    await d.getByRole('button', { name: 'Kopieren' }).click();
    await d.getByRole('button', { name: 'Fertig' }).click();
    await d.waitFor({ state: 'detached' });
    assert.equal(await A.page.evaluate(() => document.activeElement.textContent.trim()), 'Als Text kopieren');
    assert.equal(await raw(A.page), aBefore, 'Kopieren ändert nichts');
    const aPayload = payloadOf(await stored(A.page));
    await A.finish();

    // Gerät B
    const B = await openApp(vp);
    const page = B.page;
    await B.goto();
    await seedState(page, DEVICE_B);
    const bBefore = await raw(page);
    // 3 leer
    let p = await openPaste(page, '');
    await p.getByRole('alert').getByText('Bitte zuerst einen Text einfügen.').waitFor();
    assert.equal(await p.getByRole('textbox', { name: 'Text der Sicherung' }).getAttribute('aria-invalid'), 'true');
    // 4 kaputt, fremd, Zukunft
    const foreign = ['Hallo, das ist kein Export', '{"hallo":1}', '{"dishes":[]}', '[1,2,3]', '{"app":"rezepte","schema":2,"dishes":[{"name":"Pizza","cat":"haupt","card":3}]}', 'Hier sind meine Daten:\n' + full, full.slice(0, -20)];
    for (const t of foreign) {
      await p.getByRole('textbox', { name: 'Text der Sicherung' }).fill(t);
      await p.getByRole('button', { name: 'Prüfen' }).click();
      await p.getByRole('alert').getByText('Dieser Text ist keine Wochentisch-Sicherung. Es wurde nichts geändert.').waitFor();
      assert.equal(await p.getByRole('textbox', { name: 'Text der Sicherung' }).inputValue(), t);
    }
    await p.getByRole('textbox', { name: 'Text der Sicherung' }).fill(full.replace('"schema": 2', '"schema": 99'));
    await p.getByRole('button', { name: 'Prüfen' }).click();
    await p.getByRole('alert').getByText('neueren Version').waitFor();
    assert.equal(await raw(page), bBefore);
    await p.getByRole('button', { name: 'Abbrechen' }).click();
    // 5 importieren mit Leerzeilen
    p = await openPaste(page, '\n\n' + full + '\n\n');
    const c = dialog(page, 'Daten importieren?');
    const ct = (await c.innerText()).replace(/\s+/g, ' ');
    assert.ok(ct.includes('37 Gerichte') && ct.includes('Alle Daten auf diesem Gerät werden ersetzt.'), ct);
    const [dl] = await Promise.all([page.waitForEvent('download'), c.getByRole('button', { name: 'Zuerst sichern' }).click()]);
    assert.equal(dl.suggestedFilename(), 'wochentisch-daten-2026-12-09.json');
    assert.equal(JSON.stringify(payloadOf(JSON.parse(fs.readFileSync(await dl.path(), 'utf8')))), JSON.stringify(payloadOf(JSON.parse(bBefore))));
    await c.getByRole('button', { name: 'Importieren' }).click();
    await page.waitForSelector('body[data-view="woche"]');
    await page.getByRole('status').getByText('Daten importiert').waitFor();
    // 6
    assert.equal(JSON.stringify(payloadOf(await stored(page))), JSON.stringify(aPayload));
    assert.equal(await heading1(page), 'KW 50 · 4.–11. Dez. 2026');
    assert.ok((await fieldNames(page, 'Mittwoch Abend')).includes('Kürbis «Spezial» & Co.'));
    // 7 Rückgängig
    await btn(page, 'Rückgängig').click();
    await page.getByRole('status').getByText('Rückgängig gemacht').waitFor();
    assert.equal(await raw(page), bBefore, 'byte-gleich wie vor dem Import');
    // 8 erneut, neu laden, «Import rückgängig»
    p = await openPaste(page, full);
    await dialog(page, 'Daten importieren?').getByRole('button', { name: 'Importieren' }).click();
    await page.waitForSelector('body[data-view="woche"]');
    await page.reload();
    await page.waitForSelector('body[data-view]');
    await weekAction(page, 'Import rückgängig');
    await page.getByRole('status').getByText('Rückgängig gemacht').waitFor();
    assert.equal(await raw(page), bBefore);
    await B.finish();

    // Gerät C
    const C = await openApp(vp);
    const pc = C.page;
    await C.ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: baseUrl() });
    await C.goto();
    await seedState(pc, DEVICE_C);
    const cBefore = await raw(pc);
    const cState = await stored(pc);
    // 9
    await openPaste(pc, TN);
    const mc = await checkMergeDialog(pc);
    await mc.getByRole('button', { name: 'Abgleichen' }).click();
    await pc.getByRole('status').getByText('Gerichte abgeglichen: 3 neu, 4 geändert').waitFor();
    assert.equal(await btn(pc, 'Rückgängig').count(), 1);
    assert.equal(await pc.locator('body').getAttribute('data-view'), 'mehr', 'bleibt im Bereich');
    // 10
    await checkMergeResult(pc, cState);
    await nav(pc, 'Woche');
    assert.equal(await heading1(pc), 'KW 50 · 4.–11. Dez. 2026');
    assert.deepEqual(await fieldNames(pc, 'Montag Mittag'), ['Lasagne', 'Pizza']);
    assert.deepEqual(await fieldNames(pc, 'Mittwoch Abend'), ['Hörnli mit Ghackets']);
    assert.deepEqual(await fieldNames(pc, 'Freitag Mittag'), ['Reis']);
    await nav(pc, 'Drucken');
    await pc.getByRole('radio', { name: 'Kärtchen' }).click();
    const pv = pc.getByRole('region', { name: 'Vorschau' });
    for (const [no, name] of [[41, 'Pizza'], [42, 'Hörnli mit Ghackets'], [3, 'Pizza Margherita']]) assert.ok((await pv.locator(`.card[data-card="${no}"]`).textContent()).includes(name), name);
    // 11 Rückgängig (über «Wochenaktionen», die Meldung ist inzwischen verdeckt bzw. abgelaufen)
    await nav(pc, 'Woche');
    await weekAction(pc, 'Import rückgängig');
    assert.equal(await raw(pc), cBefore, 'byte-gleich wie vor dem Abgleich');
    // 12 eigene Liste einfügen → nichts zu tun
    await nav(pc, 'Mehr');
    await btn(pc, 'Als Text kopieren').click();
    const dc = dialog(pc, 'Als Text kopieren');
    await dc.getByRole('radio', { name: 'Nur Gerichte' }).click();
    const own = await dc.getByRole('textbox', { name: 'Daten als Text' }).inputValue();
    await dc.getByRole('button', { name: 'Fertig' }).click();
    await openPaste(pc, own);
    const none = dialog(pc, 'Gerichte abgleichen?');
    await none.getByText('Keine Änderungen nötig: alle 37 Gerichte sind schon gleich.').waitFor();
    assert.equal(await none.getByRole('button', { name: 'Abgleichen' }).count(), 0);
    await none.getByRole('button', { name: 'Fertig' }).click();
    assert.equal(await raw(pc), cBefore);
    await C.finish();
  });
}

for (const vp of ALL) test(`F14b Zwischenablage verweigert (${vp.key})`, async () => {
  const app = await openApp(vp);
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

for (const vp of [V.V1, V.V3]) test(`F14c Eigenes Gericht: Nummer, Druck, Scan (${vp.key})`, async () => {
  const app = await openApp(vp);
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
  void photoWithCard;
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
  assert.ok((await page.locator('.summary').textContent()).includes('1 Kärtchen erkannt') && !(await page.locator('.summary').textContent()).includes('davon 0'));
  await page.getByRole('cell', { name: 'Mittwoch 9. Dez. Mittag', exact: true }).getByText('Kürbisrisotto').waitFor();
  await btn(page, 'Übernehmen').click();
  await page.waitForSelector('body[data-view="woche"]');
  const s = await stored(page);
  assert.deepEqual(s.meals['2026-12-09'].M, [dish.id]);
  await app.finish();
});

/** Synthetisches Foto: echtes Raster (Wochenbeginn ws) und ein Kärtchen in Spalte col, Mahlzeit meal. → PNG */
async function photoWithCard(ctx, ws, col, meal, item) {
  const scene = await ctx.newPage();
  await scene.setViewportSize({ width: 1240, height: 900 });
  await scene.goto(baseUrl() + '/css/print.css');
  await scene.evaluate(async ({ ws, col, meal, item }) => {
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
    host.innerHTML = P.rasterPage(ws);
    const pos = L.cardSlotPosition(col, meal, 0);
    host.querySelector('.pg').insertAdjacentHTML('beforeend', P.cardHtml(item, pos.x, pos.y));
  }, { ws, col, meal, item });
  const png = await scene.locator('#scene').screenshot({ scale: 'device' });
  await scene.close();
  return png;
}

test('F14c nach Schritt 10: «Hörnli mit Ghackets» mit neuer Nr. 42 wird gedruckt und gescannt (V2)', async () => {
  const app = await openApp(V.V2);
  const { page, ctx } = app;
  await app.goto();
  await seedState(page, DEVICE_C);
  await openPaste(page, TN);
  await dialog(page, 'Gerichte abgleichen?').getByRole('button', { name: 'Abgleichen' }).click();
  const id = (await stored(page)).dishes.find((d) => d.name === 'Hörnli mit Ghackets').id;
  // Wochenbeginn Freitag Abend: Mittwoch ist Spalte 5
  const png = await photoWithCard(ctx, { day: 4, meal: 'A' }, 5, 'M', { card: 42, name: 'Hörnli mit Ghackets', cat: 'haupt' });
  await nav(page, 'Scannen');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), btn(page, 'Aus Fotos wählen').click()]);
  await chooser.setFiles({ name: 'foto.png', mimeType: 'image/png', buffer: png });
  await page.waitForSelector('body[data-scan-state="review"]', { timeout: 20000 });
  await page.getByRole('cell', { name: 'Mittwoch 9. Dez. Mittag', exact: true }).getByText('Hörnli mit Ghackets').waitFor();
  if (await page.getByRole('radio', { name: 'Ergänzen' }).count()) await page.getByRole('radio', { name: 'Ergänzen' }).click();
  await btn(page, 'Übernehmen').click();
  await page.waitForSelector('body[data-view="woche"]');
  assert.deepEqual((await stored(page)).meals['2026-12-09'].M, [id]);
  await app.finish();
});

test('F14d Grosse Texte (V2)', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  await seedState(page, []);
  const before = await raw(page);
  await nav(page, 'Mehr');
  await btn(page, 'Text einfügen').click();
  const d = dialog(page, 'Text einfügen');
  const box = d.getByRole('textbox', { name: 'Text der Sicherung' });
  await box.evaluate((el) => {
    el.value = '{"app":"wochentisch",' + 'x'.repeat(1024 * 1024);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const t0 = Date.now();
  await d.getByRole('button', { name: 'Prüfen' }).click();
  await d.getByRole('alert').getByText('keine Wochentisch-Sicherung').waitFor();
  assert.ok(Date.now() - t0 < 2000, 'Meldung in < 2 s');
  await box.evaluate((el) => {
    el.value = ' '.repeat(5 * 1024 * 1024 + 10) + '{}';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await d.getByRole('button', { name: 'Prüfen' }).click();
  await d.getByRole('alert').getByText('Der Text ist zu lang (über 5 MB). Es wurde nichts geändert.').waitFor();
  assert.equal(await raw(page), before);
  await app.finish();
});

test('F14e Sonderzeichen und HTML (V2)', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  const evil = '</textarea><img src=x onerror=alert(1)>';
  await seedState(page, [['dish', 'Kürbis 🎃 Risotto', 'haupt'], ['dish', evil, 'spezial'], ['add', '2026-12-08', 'M', evil]]);
  const before = payloadOf(await stored(page));
  await nav(page, 'Mehr');
  await btn(page, 'Als Text kopieren').click();
  const d = dialog(page, 'Als Text kopieren');
  const full = await d.getByRole('textbox', { name: 'Daten als Text' }).inputValue();
  assert.ok(full.includes(JSON.stringify(evil).slice(1, -1)));
  assert.equal(await page.locator('dialog img').count(), 0);
  await d.getByRole('button', { name: 'Fertig' }).click();
  await seedState(page, []);
  await openPaste(page, full);
  await dialog(page, 'Daten importieren?').getByRole('button', { name: 'Importieren' }).click();
  await page.waitForSelector('body[data-view="woche"]');
  assert.equal(JSON.stringify(payloadOf(await stored(page))), JSON.stringify(before));
  assert.equal(await page.locator('img[src="x"]').count(), 0);
  assert.equal(await page.evaluate(() => window.__alerted || 0), 0);
  await app.finish();
});

test('F14f Datei «Nur Gerichte» wird abgeglichen (V2, US-30 AK6)', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  await seedState(page, DEVICE_C);
  const cState = await stored(page);
  await nav(page, 'Mehr');
  await chooseFile(page, 'Daten importieren', fixture('text-nur-gerichte-konflikt.json'));
  const mc = await checkMergeDialog(page);
  await mc.getByRole('button', { name: 'Abgleichen' }).click();
  await page.getByRole('status').getByText('Gerichte abgeglichen: 3 neu, 4 geändert').waitFor();
  await checkMergeResult(page, cState);
  await app.finish();
});
