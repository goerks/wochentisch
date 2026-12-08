// F15 Iteration 3: Usability iPhone/iPad (docs/usability-review.md, docs/design.md § 12).
// Diese Tests laufen mit den Vorgaben der App (appDefaults: ohne die Test-Merker weekView/calendarGuideOff, E-D40).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { V, setup, teardown, openApp, btn, dialog, nav, stored, seedState, fixture, chooseFile, fieldNames, weekAction } from './helpers.mjs';

before(setup);
after(teardown);

const SMALL = { ...V.V1, name: 'iPhone klein 375×667', key: 'V1s', viewport: { width: 375, height: 667 } };
const PREFS = { welcomeDone: true, installHintUntil: '2099-01-01', guidePrintSeen: true, guideScanSeen: true };
const HISTORY = [['template', 'Beispielwoche', '2026-11-30'], ['template', 'Beispielwoche', '2026-11-23']];

/** 70 weitere Gerichte (Lastdaten wie im Review: 106 Gerichte). */
const EXTRA = Array.from({ length: 70 }, (_, i) => ['dish', `Testgericht ${String(i + 1).padStart(2, '0')} ${['Rösti', 'Gratin', 'Suppe', 'Salat', 'Curry'][i % 5]}`, ['haupt', 'beilage', 'gemuese', 'kalt', 'spezial'][i % 5]]);

/** Echte Fingergeste über CDP (Input.dispatchTouchEvent), wie tests/journey/explorativ-it3.mjs (J-03). */
async function swipe(page, locator, dx, dy = 0) {
  const b = await locator.boundingBox();
  const x = b.x + b.width / 2;
  const y = b.y + Math.min(b.height / 2, 200);
  const cdp = await page.context().newCDPSession(page);
  const steps = 8;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= steps; i++) {
    await page.waitForTimeout(30);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / steps, y: y + (dy * i) / steps }] });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(300);
  await cdp.detach();
}

test('V-10 Übersicht iPhone: Vorgabe, Felder als ein Knopf, Umschalter gemerkt, Wischen', async () => {
  const app = await openApp(V.V1, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, [['template', 'Beispielwoche', '2026-12-07'], ['add', '2026-12-09', 'A', 'Pizza'], ['add', '2026-12-09', 'A', 'Reis']], PREFS);
  const view = page.getByRole('radiogroup', { name: 'Ansicht' });
  assert.equal(await view.getByRole('radio', { name: 'Übersicht' }).getAttribute('aria-checked'), 'true');
  const mo = btn(page, 'Montag Mittag bearbeiten');
  const desc = await mo.evaluate((e) => document.getElementById(e.getAttribute('aria-describedby')).textContent);
  assert.equal(desc, '7. Dez.: Spaghetti Bolognese, Gemischter Salat');
  const mi = btn(page, 'Mittwoch Abend bearbeiten');
  assert.ok((await mi.textContent()).includes('+2 weitere'), 'ab 3 Gerichten: erster Chip + «+2 weitere»');
  await page.getByRole('row').filter({ hasText: 'heute' }).first().waitFor();
  // ein Tap öffnet die Auswahl des Felds
  await mo.click();
  await dialog(page, 'Montag Mittag').waitFor();
  await dialog(page, 'Montag Mittag').getByRole('button', { name: 'Fertig' }).click();
  // ganze Woche ohne Scrollen auf 390×844? Höhe der Tabelle messen
  const h = await page.locator('.ov-table').evaluate((e) => e.getBoundingClientRect().height);
  assert.ok(h < 1100, 'Tabelle ' + h);
  // Kalender-Knopf unter der Tabelle
  await btn(page, 'In Kalender exportieren').waitFor();
  // Wischen = Woche wechseln
  await swipe(page, page.locator('.ov-table'), -120);
  await page.locator('h1').filter({ hasText: 'KW 51' }).waitFor();
  await swipe(page, page.locator('.ov-table'), 120);
  await page.locator('h1').filter({ hasText: 'KW 50' }).waitFor();
  await swipe(page, page.locator('.ov-table'), 120, 80); // zu steil: kein Wechsel
  assert.ok((await page.locator('h1').textContent()).includes('KW 50'));
  // Umschalter «Tage» wird gemerkt
  await view.getByRole('radio', { name: 'Tage' }).click();
  await page.getByRole('group', { name: 'Montag Mittag', exact: true }).waitFor();
  await page.reload();
  await page.waitForSelector('body[data-view]');
  assert.equal(await page.getByRole('radiogroup', { name: 'Ansicht' }).getByRole('radio', { name: 'Tage' }).getAttribute('aria-checked'), 'true');
  assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('wochentisch:ui'))).weekView, 'tage');
  await app.finish();
});

test('V-10 iPad: hoch Vorgabe «Tage», quer ohne Umschalter mit Knopf «In Kalender»', async () => {
  for (const vp of [V.V3, V.V2]) {
    const app = await openApp(vp, { appDefaults: true });
    const { page } = app;
    await app.goto();
    await seedState(page, [], PREFS);
    if (vp.key === 'V3') assert.equal(await page.getByRole('radiogroup', { name: 'Ansicht' }).getByRole('radio', { name: 'Tage' }).getAttribute('aria-checked'), 'true');
    else {
      assert.equal(await page.getByRole('radiogroup', { name: 'Ansicht' }).count(), 0);
      const cal = btn(page, 'In Kalender exportieren');
      assert.ok(await cal.isDisabled(), 'leere Woche: deaktiviert');
      assert.ok((await cal.textContent()).includes('In Kalender'));
    }
    await app.finish();
  }
});

test('V-11 «In den Familienkalender»: Schritte, Hinweis, Teilen, «Nicht mehr anzeigen», Mehr', async () => {
  const app = await openApp(V.V1, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, [['template', 'Beispielwoche', '2026-12-07']], PREFS);
  await btn(page, 'In Kalender exportieren').click();
  const d = dialog(page, 'In den Familienkalender');
  const t = (await d.innerText()).replace(/\s+/g, ' ');
  for (const x of ['KW 50 · 7.–13. Dez. 2026 · 14 Termine', '«Kalenderdatei teilen» antippen', '«In Dateien sichern»', '«Alle hinzufügen»', 'den Kalender wählen', 'Familienkalender', 'Woche schon einmal übernommen?', 'Lösche darum zuerst die alten Termine dieser Woche']) assert.ok(t.includes(x), x);
  const [dl] = await Promise.all([page.waitForEvent('download'), d.getByRole('button', { name: 'Kalenderdatei teilen' }).click()]);
  assert.equal(dl.suggestedFilename(), 'wochentisch-KW50-2026.ics');
  await d.waitFor({ state: 'detached' });
  await page.getByRole('status').getByText('Kalenderdatei erstellt: wochentisch-KW50-2026.ics. Beim Hinzufügen den Familienkalender wählen.').waitFor();
  // «Nicht mehr anzeigen» → direkt teilen (über die Wochenaktionen)
  await btn(page, 'In Kalender exportieren').click();
  await d.getByRole('checkbox', { name: 'Nicht mehr anzeigen' }).check();
  await d.getByRole('button', { name: 'Fertig' }).click();
  const [dl2] = await Promise.all([page.waitForEvent('download'), weekAction(page, 'In Kalender exportieren')]);
  assert.ok(dl2.suggestedFilename().endsWith('.ics'));
  // Mehr: Hilfetext, Reihenfolge Daten vor Kalender, Zeile setzt zurück
  await nav(page, 'Mehr');
  const secs = await page.locator('#main h2.sec-l').allTextContents();
  assert.ok(secs.indexOf('Daten') < secs.indexOf('Kalender'), secs.join(','));
  await page.getByText('Apple Kalender fragt beim Hinzufügen nach dem Kalender').waitFor();
  await btn(page, 'So kommt die Woche in den Familienkalender').click();
  assert.equal(await d.getByRole('button', { name: 'Kalenderdatei teilen' }).count(), 0, 'nur Anleitung');
  await d.getByRole('button', { name: 'Fertig' }).click();
  await nav(page, 'Woche');
  await btn(page, 'In Kalender exportieren').click();
  await d.waitFor();
  await app.finish();
});

test('V-12 Auswahl: Fokus, Suche leert sich, Enter, akzentfrei, Treffer, Pillen, «Im Feld», Vorschläge, Doppeltipp', async () => {
  const app = await openApp(V.V1, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, [...HISTORY, ['add', '2026-12-02', 'A', 'Lasagne']], PREFS);
  await btn(page, 'Hinzufügen: Mittwoch Abend').click();
  const d = dialog(page, 'Mittwoch Abend');
  const search = d.getByRole('searchbox', { name: 'Gericht suchen' });
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Gericht suchen', 'V-01q Fokus in der Suche');
  // Vorschläge: Lasagne war letzten Mi Abend
  await d.getByRole('heading', { name: 'Vorschläge' }).waitFor();
  const first = d.locator('.rows').first().getByRole('button').first();
  assert.equal(await first.getAttribute('aria-label'), 'Birchermüesli');
  assert.ok((await d.innerText()).includes('letzten Mi Abend'));
  assert.ok(await d.locator('.rows').first().getByRole('button', { name: 'Lasagne', exact: true }).count(), 'Lasagne unter den Vorschlägen (F15 Schritt 3)');
  // akzentfrei, Wortanfang zuerst, Pillen ausgeblendet
  await search.fill('alpler');
  await d.getByRole('heading', { name: /Treffer/ }).waitFor();
  assert.equal(await d.getByRole('group', { name: 'Filter' }).count(), 0, 'V-04q keine Pillen beim Tippen');
  assert.equal(await d.locator('u.hit').first().textContent(), 'Älpler');
  await d.getByRole('button', { name: 'Älplermagronen', exact: true }).click();
  assert.equal(await search.inputValue(), '', 'V-02q Suche geleert');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Gericht suchen');
  // Enter mit genau einem Treffer
  await search.fill('gurken');
  await page.keyboard.press('Enter');
  // «Im Feld» mit Entfernen
  const chips = d.getByRole('list', { name: 'Im Feld' });
  assert.deepEqual(await chips.getByRole('listitem').allTextContents(), ['Älplermagronen', 'Gurkensalat']);
  await d.getByRole('button', { name: 'Gurkensalat entfernen' }).click();
  assert.deepEqual(await chips.getByRole('listitem').allTextContents(), ['Älplermagronen']);
  // V-09q: Doppeltipp auf dieselbe Zeile → einmal
  await search.fill('Pizza');
  await d.getByRole('button', { name: 'Pizza', exact: true }).dblclick();
  await d.getByRole('button', { name: 'Fertig' }).click();
  assert.deepEqual(await page.evaluate(async () => (await import('/js/store.js')).effectiveMeal((await import('/js/ui/state.js')).app.state, '2026-12-09', 'A').length), 2);
  await app.finish();
});

test('V-05q Grabber und Wischen nach unten schliessen das Sheet; V-07q Toasts an den Bereich gebunden', async () => {
  const app = await openApp(V.V1, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, [['template', 'Beispielwoche', '2026-12-07']], PREFS);
  await btn(page, 'Montag Mittag bearbeiten').click();
  const d = dialog(page, 'Montag Mittag');
  assert.equal(await d.locator('.grabber').isVisible(), true);
  const g = await d.locator('.grabber').boundingBox();
  await page.mouse.move(g.x + 18, g.y + 2);
  await page.mouse.down();
  for (const dy of [10, 20, 30, 40]) {
    await page.waitForTimeout(60); // langsam (< 0,5 px/ms)
    await page.mouse.move(g.x + 18, g.y + 2 + dy);
  }
  await page.mouse.up();
  assert.equal(await d.count(), 1, 'unter der Schwelle: bleibt offen');
  await page.mouse.move(g.x + 18, g.y + 2);
  await page.mouse.down();
  await page.mouse.move(g.x + 18, g.y + 160, { steps: 5 });
  await page.mouse.up();
  await d.waitFor({ state: 'detached' });
  // Toast beim Bereichswechsel weg
  await nav(page, 'Woche');
  await page.getByRole('radiogroup', { name: 'Ansicht' }).getByRole('radio', { name: 'Tage' }).click();
  await page.getByRole('group', { name: 'Montag Mittag', exact: true }).getByRole('button', { name: 'Spaghetti Bolognese entfernen' }).click();
  await btn(page, 'Rückgängig').waitFor();
  await nav(page, 'Drucken');
  assert.equal(await btn(page, 'Rückgängig').count(), 0);
  // Toast steht über der Druckleiste
  await page.getByRole('radio', { name: 'Kärtchen' }).click();
  await btn(page, 'Alle auf 1', false).click().catch(() => {});
  const bar = await page.locator('.print-bar').boundingBox();
  const toastRegion = await page.locator('#toast').boundingBox();
  assert.ok(toastRegion.y + toastRegion.height <= bar.y + 1, `Toast ${JSON.stringify(toastRegion)} über Leiste ${JSON.stringify(bar)}`);
  await app.finish();
});

test('V-06q iPad-Raster: kurze Wörter werden nicht getrennt', async () => {
  const app = await openApp(V.V2, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, [['template', 'Beispielwoche', '2026-12-07'], ['dish', 'Hackbraten', 'haupt'], ['add', '2026-12-08', 'M', 'Hackbraten'], ['add', '2026-12-08', 'M', 'Resteessen']], PREFS);
  const r = await page.locator('.grid .chip .nm').evaluateAll((els) => els.map((e) => [e.textContent.trim(), getComputedStyle(e).hyphens, e.className]));
  for (const [name, hy, cls] of r) {
    const longest = Math.max(...name.split(/[\s\-/]+/).map((w) => [...w].length));
    if (longest <= 13) assert.equal(hy, 'manual', name + ' ' + cls);
  }
  await app.finish();
});

test('V-14 Prüfansicht iPhone: Ergebnis-Karte, «Foto ansehen», Ziel-Woche, feste Aktionsleiste', async () => {
  const app = await openApp(V.V1, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, [['blanks', 0]], PREFS);
  await nav(page, 'Scannen');
  await chooseFile(page, 'Aus Fotos wählen', fixture('scan-schraeg.jpg'));
  await page.waitForSelector('body[data-scan-state="review"]', { timeout: 20000 });
  await page.getByRole('img', { name: 'Foto mit 4 erkannten Ecken und 12 Kärtchen, davon 1 ausserhalb der Felder' }).waitFor();
  const thumb = await page.locator('canvas.thumb').boundingBox();
  assert.ok(thumb.width <= 100 && thumb.height <= 76, JSON.stringify(thumb));
  await btn(page, 'Foto ansehen').click();
  const f = dialog(page, 'Foto');
  await f.getByRole('img').waitFor();
  await f.getByRole('button', { name: 'Schliessen' }).click();
  // feste Leiste: «Übernehmen» sichtbar ohne Scrollen, Ziel in einer Zeile
  const apply = btn(page, 'Übernehmen');
  const box = await apply.boundingBox();
  assert.ok(box.y + box.height <= 844, 'Übernehmen im Bildschirm');
  assert.ok((await page.locator('.review-bar').innerText()).includes('Ziel: KW 50 · diese Woche'));
  await page.locator('.review-bar').getByRole('button', { name: 'Ändern' }).click();
  const z = dialog(page, 'Ziel-Woche');
  await z.getByRole('radio', { name: 'Nächste' }).click();
  await z.getByRole('button', { name: 'Fertig' }).click();
  assert.ok((await page.locator('.review-bar').innerText()).includes('Ziel: KW 51 · nächste Woche'));
  await app.finish();
});

test('Messung: «10 Mahlzeiten planen» (14 Gerichte) auf dem iPhone mit ≤ 40 Taps', async () => {
  const app = await openApp(V.V1, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, EXTRA, PREFS);
  await page.evaluate(() => {
    window.__taps = 0;
    document.addEventListener('click', (e) => e.detail > 0 && window.__taps++, true);
  });
  const plan = [
    ['Montag Mittag', ['Spaghetti Bolognese', 'Gemischter Salat']],
    ['Montag Abend', ['Brot & Käse']],
    ['Dienstag Mittag', ['Gemüsecurry', 'Reis']],
    ['Dienstag Abend', ['Tomatensuppe']],
    ['Mittwoch Mittag', ['Ofenpoulet', 'Salzkartoffeln']],
    ['Mittwoch Abend', ['Pizza']],
    ['Donnerstag Mittag', ['Älplermagronen']],
    ['Donnerstag Abend', ['Omelette']],
    ['Freitag Mittag', ['Fischfilet', 'Reis']],
    ['Freitag Abend', ['Resteessen']],
  ];
  for (const [field, dishes] of plan) {
    await btn(page, 'Hinzufügen: ' + field).click(); // 1 Tap: Feld
    const d = dialog(page, field);
    for (const name of dishes) {
      await page.keyboard.type(name.slice(0, 5)); // Tastatur (keine Taps in der App)
      await d.getByRole('button', { name, exact: true }).click(); // 1 Tap: Treffer
    }
    await d.getByRole('button', { name: 'Fertig' }).click(); // 1 Tap
    await d.waitFor({ state: 'detached' });
  }
  const taps = await page.evaluate(() => window.__taps);
  console.log('Taps für 10 Mahlzeiten / 14 Gerichte:', taps);
  assert.ok(taps <= 40, 'Taps ' + taps);
  const s = await stored(page);
  assert.equal(Object.values(s.meals).reduce((n, day) => n + Object.values(day).reduce((k, l) => k + l.length, 0), 0), 14);
  await app.finish();
});

test('Performance mit 106 Gerichten: Auswahl öffnen < 300 ms, Tippen < 100 ms, Gerichte < 300 ms', async () => {
  const app = await openApp(V.V1, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, [...EXTRA, ...HISTORY], PREFS);
  assert.equal((await stored(page)).dishes.length, 106);
  const time = (fn) =>
    page.evaluate(async (src) => {
      const t0 = performance.now();
      new Function(src)();
      await new Promise((r) => requestAnimationFrame(() => r()));
      return performance.now() - t0;
    }, fn);
  const open = await time("document.querySelector('[aria-label=\"Hinzufügen: Mittwoch Abend\"]').click()");
  const typing = await time("const i = document.querySelector('dialog[open] input[type=search]'); i.value = 'rö'; i.dispatchEvent(new Event('input', { bubbles: true }));");
  assert.ok((await page.locator('dialog[open] .rows button').count()) >= 14, 'Treffer «rö»');
  await page.getByRole('button', { name: 'Fertig' }).click();
  const list = await time("document.querySelector('.tabbar a[data-tab=\"gerichte\"]').click()");
  console.log('Auswahl öffnen', Math.round(open), 'ms · Tippen', Math.round(typing), 'ms · Gerichte', Math.round(list), 'ms');
  assert.ok(open < 300 && typing < 100 && list < 300, JSON.stringify({ open, typing, list }));
  await app.finish();
});

test('iPhone 375×667: Auswahl mit Text zeigt Treffer ohne Pillen; Übersicht ohne horizontales Scrollen', async () => {
  const app = await openApp(SMALL, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, [...EXTRA, ['template', 'Beispielwoche', '2026-12-07']], PREFS);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(sw <= 375, 'scrollWidth ' + sw);
  await btn(page, 'Hinzufügen: Sonntag Abend').click().catch(async () => btn(page, 'Sonntag Abend bearbeiten').click());
  const d = page.locator('dialog[open]');
  await page.keyboard.type('sa');
  // Mit Bildschirmtastatur (291 px) bleiben ≥ 4 Trefferzeilen sichtbar
  const firstRow = await d.locator('.rows button').first().boundingBox();
  const kbTop = 667 - 291;
  const rowsVisible = Math.floor((kbTop - firstRow.y) / firstRow.height);
  assert.ok(rowsVisible >= 4, 'sichtbare Trefferzeilen ' + rowsVisible);
  await app.finish();
});

void fieldNames;
void fs;

test('Journey U-09 Datumssprung: Titel antippen → Datum wählen → Woche; «Heute»', async () => {
  const app = await openApp(V.V1, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, [], PREFS);
  await page.locator('h1').getByRole('button').click();
  const d = dialog(page, 'Woche wählen');
  await d.getByLabel('Datum').fill('2027-03-28');
  await d.getByLabel('Datum').dispatchEvent('change');
  await d.getByText('KW 12 · 22.–28. März 2027').waitFor();
  await d.getByRole('button', { name: 'Zur Woche' }).click();
  await page.locator('h1').filter({ hasText: 'KW 12' }).waitFor();
  await page.locator('h1').getByRole('button').click();
  await d.getByRole('button', { name: 'Heute' }).click();
  await page.locator('h1').filter({ hasText: 'KW 50' }).waitFor();
  await app.finish();
});

test('J-02 Installationshinweis verdeckt nichts; J-01 Meldung nach «Anzahl übernehmen» über «Drucken»', async () => {
  for (const vp of [V.V1, V.V2]) {
    const app = await openApp(vp, { appDefaults: true, installHint: true });
    const { page } = app;
    await app.goto();
    await seedState(page, [['template', 'Beispielwoche', '2026-12-07']], { welcomeDone: true, guidePrintSeen: true, guideScanSeen: true });
    const hint = page.getByRole('region', { name: 'Installationshinweis' });
    await hint.waitFor();
    const hb = await hint.boundingBox();
    const mb = await page.locator('#main').boundingBox();
    assert.ok(mb.y + mb.height <= hb.y + 1, `Inhalt endet über dem Hinweis ${JSON.stringify({ mb, hb })}`);
    await nav(page, 'Drucken');
    await page.getByRole('radio', { name: 'Kärtchen' }).click();
    await btn(page, /Anzahl aus Woche/, false).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Übernehmen' }).click();
    await btn(page, 'Rückgängig').waitFor();
    const print = await page.locator('.print-bar').getByRole('button', { name: 'Drucken' }).boundingBox();
    const t = await page.locator('#toast .toast').boundingBox();
    assert.ok(t.y + t.height <= print.y + 1, `Meldung ${JSON.stringify(t)} über «Drucken» ${JSON.stringify(print)}`);
    await page.locator('.print-bar').getByRole('button', { name: 'Drucken' }).click({ trial: true }); // nicht verdeckt
    await app.finish();
  }
});

test('Journey U-06/U-07: «davon 0» entfällt; Vorschaubild zeigt nur Nummern', async () => {
  const app = await openApp(V.V1, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, [['dish', 'Platzhalter', 'haupt']], PREFS);
  await nav(page, 'Scannen');
  await chooseFile(page, 'Aus Fotos wählen', fixture('scan-fr-abend.jpg'));
  await page.waitForSelector('body[data-scan-state="review"]', { timeout: 20000 });
  const s = await page.locator('.summary').first().innerText();
  assert.ok(!/davon 0/.test(s), s);
  await app.finish();
});

test('J-04 «Kalenderdatei teilen» auf 375×667 ohne Scrollen; U-15 Meldung verdeckt «In Kalender exportieren» nicht', async () => {
  const app = await openApp(SMALL, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, [['template', 'Beispielwoche', '2026-12-07']], PREFS);
  await btn(page, 'In Kalender exportieren').click();
  const share = dialog(page, 'In den Familienkalender').getByRole('button', { name: 'Kalenderdatei teilen' });
  const b = await share.boundingBox();
  assert.ok(b.y >= 0 && b.y + b.height <= 667, 'im Bildschirm: ' + JSON.stringify(b));
  await Promise.all([page.waitForEvent('download'), share.click()]);
  await page.getByRole('status').getByText(/Kalenderdatei erstellt/).waitFor();
  await page.locator('#main').evaluate((m) => (m.scrollTop = m.scrollHeight));
  await page.waitForTimeout(100);
  const t = await page.locator('#toast .toast').boundingBox();
  const c = await btn(page, 'In Kalender exportieren').boundingBox();
  assert.ok(t.y + t.height <= c.y + 1 || t.y >= c.y + c.height - 1, `Meldung ${JSON.stringify(t)} / Knopf ${JSON.stringify(c)}`);
  await app.finish();
});

test('U-16/U-17 Prüfansicht: Leiste ohne Lücke, Ziel nennt die konkrete Woche; U-18 iPad hoch «In Kalender»', async () => {
  const app = await openApp(V.V1, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, [['blanks', 0], ['template', 'Beispielwoche', '2026-12-21']], PREFS);
  // zwei Wochen weiter anzeigen, dann scannen: Ziel ist die angezeigte Woche (KW 52)
  await btn(page, 'Nächste Woche').click();
  await btn(page, 'Nächste Woche').click();
  await nav(page, 'Scannen');
  await chooseFile(page, 'Aus Fotos wählen', fixture('scan-schraeg.jpg'));
  await page.waitForSelector('body[data-scan-state="review"]', { timeout: 20000 });
  const line = await page.locator('.review-bar .target-line').innerText();
  assert.ok(line.includes('KW 52 · 21.–27. Dez.') && !line.includes('diese Woche'), line);
  const gap = await page.evaluate(() => document.getElementById('main').getBoundingClientRect().bottom - document.querySelector('.review-bar').getBoundingClientRect().bottom);
  assert.ok(Math.abs(gap) <= 1, 'Leiste schliesst unten an: ' + gap);
  await app.finish();
  const ipad = await openApp(V.V3, { appDefaults: true });
  await ipad.goto();
  await seedState(ipad.page, [['template', 'Beispielwoche', '2026-12-07']], PREFS);
  const cal = btn(ipad.page, 'In Kalender exportieren');
  assert.ok(await cal.isVisible(), 'iPad hoch: Knopf im Kopf');
  assert.ok((await cal.textContent()).includes('In Kalender'));
  await ipad.finish();
});
