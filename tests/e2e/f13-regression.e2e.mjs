// Regressionstests Iteration 2: Fehler aus docs/testbericht.md (T-xx) und Befunde aus docs/architektur.md Kap. 10 (R-xx).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { V, FIXTURES, setup, teardown, openApp, btn, dialog, nav, weekAction, heading1, stored, seedState, fieldNames, noHorizontalScroll } from './helpers.mjs';

before(setup);
after(teardown);

async function setWeekStart(page, day, meal) {
  await nav(page, 'Mehr');
  await btn(page, 'Wochenbeginn').click();
  const d = dialog(page, 'Wochenbeginn');
  await d.getByRole('radiogroup', { name: 'Wochenbeginn Wochentag' }).getByRole('radio', { name: day, exact: true }).check();
  await d.getByRole('radiogroup', { name: 'Wochenbeginn Mahlzeit' }).getByRole('radio', { name: meal, exact: true }).click();
  await d.getByRole('button', { name: 'Fertig' }).click();
  await d.waitFor({ state: 'detached' });
}

/** Dokument nicht verschoben, Kopfzeile sichtbar, Tab-Leiste am unteren Rand. */
async function layoutIntact(page) {
  const r = await page.evaluate(() => {
    const h = document.querySelector('h1').getBoundingClientRect();
    const t = document.querySelector('.tabbar').getBoundingClientRect();
    return { sy: window.scrollY, top: document.documentElement.scrollTop, h1: h.top, tabBottom: t.bottom, vh: window.innerHeight };
  });
  assert.equal(r.sy, 0, 'window.scrollY ' + JSON.stringify(r));
  assert.equal(r.top, 0);
  assert.ok(r.h1 >= 0, 'Kopfzeile sichtbar ' + JSON.stringify(r));
  assert.ok(Math.abs(r.tabBottom - r.vh) <= 1, 'Tab-Leiste unten ' + JSON.stringify(r));
}

for (const vp of [V.V1, V.V3]) {
  test(`T-01 Seite nach Wechsel des Wochenbeginns nicht verschoben (${vp.key})`, async () => {
    const app = await openApp(vp);
    const { page } = app;
    await app.goto();
    await seedState(page, [['template', 'Beispielwoche', '2026-12-07']]);
    for (const [day, meal] of [['Freitag', 'Abend'], ['Dienstag', 'Mittag']]) {
      await setWeekStart(page, day, meal);
      await nav(page, 'Woche');
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      await layoutIntact(page);
      await btn(page, 'Wochenaktionen').waitFor();
    }
    assert.equal(await heading1(page), 'KW 50 · 8.–14. Dez. 2026');
    await app.finish();
  });
}

test('T-02 Doppeltipp auf «Entfernen» entfernt genau einen Eintrag', async () => {
  const app = await openApp(V.V1);
  const { page } = app;
  await app.goto();
  await seedState(page, [['template', 'Beispielwoche', '2026-12-07']]);
  assert.deepEqual(await fieldNames(page, 'Montag Mittag'), ['Spaghetti Bolognese', 'Gemischter Salat']);
  const mm = page.getByRole('group', { name: 'Montag Mittag', exact: true });
  await mm.getByRole('button', { name: 'Spaghetti Bolognese entfernen' }).dblclick();
  assert.deepEqual(await fieldNames(page, 'Montag Mittag'), ['Gemischter Salat']);
  assert.equal(await page.evaluate(() => document.body.dataset.tapBlocked), '1');
  await btn(page, 'Rückgängig').click();
  assert.deepEqual(await fieldNames(page, 'Montag Mittag'), ['Spaghetti Bolognese', 'Gemischter Salat']);
  // zwei getrennte Tipps wirken weiterhin
  await mm.getByRole('button', { name: 'Spaghetti Bolognese entfernen' }).click();
  await page.waitForTimeout(600);
  await mm.getByRole('button', { name: 'Gemischter Salat entfernen' }).click();
  assert.deepEqual(await fieldNames(page, 'Montag Mittag'), []);
  await app.finish();
});

test('T-03 Doppeltipp auf «Speichern» öffnet nichts darunter', async () => {
  const app = await openApp(V.V1);
  const { page } = app;
  await app.goto();
  await seedState(page, []);
  await nav(page, 'Gerichte');
  await btn(page, 'Neues Gericht').click();
  const d = dialog(page, 'Neues Gericht');
  await d.getByRole('textbox', { name: 'Name' }).fill('Doppelgericht');
  await d.getByRole('button', { name: 'Speichern' }).last().dblclick();
  await d.waitFor({ state: 'detached' });
  await page.waitForTimeout(300);
  assert.equal(await page.locator('dialog[open]').count(), 0, 'kein Dialog offen');
  const s = await stored(page);
  assert.equal(s.dishes.filter((x) => x.name === 'Doppelgericht').length, 1);
  await app.finish();
});

test('T-04 «Woche leeren» nennt den Datumsbereich bei abweichendem Wochenbeginn', async () => {
  const app = await openApp(V.V1);
  const { page } = app;
  await app.goto();
  await seedState(page, [['setting', 'weekStart', { day: 4, meal: 'A' }], ['add', '2026-12-05', 'M', 'Pizza']]);
  await weekAction(page, 'Woche leeren');
  await dialog(page, 'Alle 14 Felder der KW 50 (4.–11. Dez.) leeren?').waitFor();
  await btn(page, 'Abbrechen').click();
  await seedState(page, [['add', '2026-12-08', 'M', 'Pizza']]);
  await weekAction(page, 'Woche leeren');
  await dialog(page, 'Alle 14 Felder der KW 50 leeren?').waitFor();
  await btn(page, 'Abbrechen').click();
  await app.finish();
});

for (const vp of [V.V1, V.V2, V.V3]) {
  test(`T-05 Druckleiste liegt am unteren Rand (${vp.key})`, async () => {
    const app = await openApp(vp);
    const { page } = app;
    await app.goto();
    await seedState(page, []);
    await nav(page, 'Drucken');
    await page.getByRole('radio', { name: 'Kärtchen' }).click();
    // E-D51: Liste erst fertig gerendert abwarten; vorher setzte ein Neurendern das Scrollen manchmal auf 0 zurück (Test lief nur
    // dadurch grün). Auf dem iPhone folgt unter der Liste die Vorschau – geprüft wird darum in der Liste und genau am Listenende.
    await page.locator('.opts input[data-input="count"]').last().waitFor();
    await page.waitForTimeout(300);
    for (const at of [0.5, 1]) {
      const r = await page.evaluate((at) => {
        const m = document.getElementById('main');
        const delta = document.querySelector('.opts').getBoundingClientRect().bottom - m.getBoundingClientRect().bottom;
        m.scrollTop = Math.min(m.scrollHeight, m.scrollTop + Math.max(0, delta) * at);
        return new Promise((res) => requestAnimationFrame(() => res({ top: m.scrollTop, bar: document.querySelector('.print-bar').getBoundingClientRect().bottom, main: m.getBoundingClientRect().bottom })));
      }, at);
      assert.ok(Math.abs(r.bar - r.main) <= 1, JSON.stringify(r));
    }
    await app.finish();
  });
}

for (const vp of [V.V1, V.V3]) {
  test(`T-06 Textgrösse 200 %: Tab-Leiste lesbar, kein horizontales Scrollen (${vp.key})`, async () => {
    const app = await openApp(vp);
    const { page } = app;
    await app.goto();
    await seedState(page, [['template', 'Beispielwoche', '2026-12-07']]);
    await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
    for (const tab of ['Woche', 'Gerichte', 'Mehr']) {
      await nav(page, tab);
      await page.waitForTimeout(50);
      await noHorizontalScroll(page);
      const tabs = await page.$$eval('.tabbar a .tl', (els) => els.map((e) => ({ t: e.textContent, over: e.scrollWidth > e.clientWidth + 1, r: e.getBoundingClientRect().right })));
      assert.deepEqual(tabs.filter((x) => x.over), [], 'Beschriftung abgeschnitten');
      for (let i = 1; i < tabs.length; i++) assert.ok(tabs[i].r > tabs[i - 1].r);
    }
    await app.finish();
  });
}

test('T-08 Hinweis bei langem Gerichtnamen', async () => {
  const app = await openApp(V.V1);
  const { page } = app;
  await app.goto();
  await seedState(page, []);
  await nav(page, 'Gerichte');
  await btn(page, 'Neues Gericht').click();
  const d = dialog(page, 'Neues Gericht');
  const hint = d.getByText('Langer Name: Auf dem Kärtchen');
  await d.getByRole('textbox', { name: 'Name' }).fill('Kurzer Name');
  assert.equal(await hint.isVisible(), false);
  await d.getByRole('textbox', { name: 'Name' }).fill('Grossmutters ausgezeichneter Kartoffelgratin mit Rahm');
  await hint.waitFor();
  await app.finish();
});

test('T-09 Link «Zum Drucken» ist ≥ 44 px hoch; T-12 Anleitung spricht vom Gerät', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  await seedState(page, [], { welcomeDone: true, installHintUntil: '2099-01-01', guidePrintSeen: true, guideScanSeen: false });
  await nav(page, 'Scannen');
  const g = page.getByRole('dialog', { name: 'Anleitung Scannen' });
  const text = await g.textContent();
  assert.ok(text.includes('Halte das Gerät über das Raster') && !text.includes('iPhone'), 'T-12');
  assert.ok(text.includes('untereinander mit etwas Abstand'), 'B-08');
  await g.getByRole('button', { name: 'Anleitung schliessen', exact: true }).click();
  const box = await page.getByRole('link', { name: 'Noch kein Raster? Zum Drucken' }).boundingBox();
  assert.ok(box.height >= 44 && box.width >= 44, JSON.stringify(box));
  await app.finish();
});

test('T-10 Name «Wochenbeginn», Wert als Beschreibung; T-11 Pfeiltasten in Radiogruppen', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  await seedState(page, []);
  await nav(page, 'Mehr');
  const b = btn(page, 'Wochenbeginn');
  assert.equal(await b.evaluate((e) => document.getElementById(e.getAttribute('aria-describedby')).textContent), 'Montag Mittag');
  await b.click();
  const g = dialog(page, 'Wochenbeginn').getByRole('radiogroup', { name: 'Wochenbeginn Mahlzeit' });
  const tabIdx = () => g.getByRole('radio').evaluateAll((els) => els.map((e) => e.tabIndex));
  assert.deepEqual(await tabIdx(), [0, -1]);
  await g.getByRole('radio', { name: 'Mittag' }).focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await g.getByRole('radio', { name: 'Abend' }).getAttribute('aria-checked'), 'true');
  assert.deepEqual(await tabIdx(), [-1, 0]);
  assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Abend');
  assert.deepEqual((await stored(page)).settings.weekStart, { day: 0, meal: 'A' });
  await page.keyboard.press('ArrowLeft');
  assert.deepEqual((await stored(page)).settings.weekStart, { day: 0, meal: 'M' });
  await app.finish();
});

test('T-13 Kategorien der Gerichteliste sind Überschriften', async () => {
  const app = await openApp(V.V1);
  const { page } = app;
  await app.goto();
  await seedState(page, []);
  await nav(page, 'Gerichte');
  await page.getByRole('heading', { level: 3, name: /^Hauptgericht/ }).waitFor();
  assert.equal(await page.locator('#main h3.l-sec').count(), 5);
  await app.finish();
});

test('R-01 Wochenübersicht nach Wechsel des Wochenbeginns (Drucken vorher geöffnet)', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  await seedState(page, [['add', '2026-12-04', 'A', 'Pizza'], ['add', '2026-12-07', 'M', 'Reis'], ['add', '2026-12-11', 'A', 'Lasagne']]);
  await nav(page, 'Drucken');
  await page.getByRole('radio', { name: 'Wochenübersicht' }).click();
  const pv = page.getByRole('region', { name: 'Vorschau' });
  await pv.getByText('KW 50 · 7.–13. Dez. 2026').waitFor();
  await setWeekStart(page, 'Freitag', 'Abend');
  await nav(page, 'Drucken');
  await page.getByRole('radio', { name: 'Wochenübersicht' }).click();
  await pv.getByText('KW 50 · 4.–11. Dez. 2026').waitFor();
  const t = await pv.locator('table').first().evaluate((el) => ({
    heads: [...el.querySelectorAll('thead th')].slice(1).map((h) => [h.firstChild.textContent, h.querySelector('span').textContent]),
    rows: [...el.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent)),
  }));
  assert.deepEqual(t.heads, [['Freitag', '4. + 11. Dez.'], ['Samstag', '5. Dez.'], ['Sonntag', '6. Dez.'], ['Montag', '7. Dez.'], ['Dienstag', '8. Dez.'], ['Mittwoch', '9. Dez.'], ['Donnerstag', '10. Dez.']]);
  assert.ok(t.rows[1][0].includes('Pizza'), 'Pizza unter Freitag Abend: ' + t.rows[1][0]);
  assert.ok(t.rows[0][3].includes('Reis'), 'Reis unter Montag Mittag');
  assert.ok(!t.rows.flat().join(' ').includes('Lasagne'), 'Fr 11. Abend gehört zur nächsten Planwoche');
  await app.finish();
});

test('R-01 storage-Ereignis: zweiter Tab richtet die Woche neu aus, Rückgängig verworfen', async () => {
  const A = await openApp(V.V2);
  await A.goto();
  await seedState(A.page, [['add', '2026-12-07', 'M', 'Reis']]);
  const pageB = await A.ctx.newPage();
  await pageB.clock.setFixedTime(new Date('2026-12-09T10:00:00+01:00'));
  await pageB.goto(A.page.url());
  await pageB.waitForSelector('body[data-view]');
  // Tab A: eine Änderung mit Rückgängig
  await btn(A.page, 'Reis entfernen').click();
  await btn(A.page, 'Rückgängig').waitFor();
  // Tab B stellt den Wochenbeginn um
  await setWeekStart(pageB, 'Freitag', 'Abend');
  await A.page.waitForFunction(() => document.querySelector('h1')?.textContent.includes('4.–11. Dez.'));
  assert.equal(await heading1(A.page), 'KW 50 · 4.–11. Dez. 2026');
  const first = await A.page.locator('[data-field]').first().getAttribute('aria-label');
  assert.equal(first, 'Freitag Abend');
  assert.equal(await btn(A.page, 'Rückgängig').count(), 0, 'Rückgängig nach storage-Ereignis verworfen');
  await btn(A.page, 'Nächste Woche').click();
  assert.equal(await heading1(A.page), 'KW 51 · 11.–18. Dez. 2026');
  await pageB.close();
  await A.finish();
});

test('R-14 «Alle Daten löschen» hebt die Sperre «neuere Daten» auf', async () => {
  const app = await openApp(V.V2, { installHint: true, init: { 'wochentisch:data': JSON.stringify({ schema: 99, dishes: [] }), 'wochentisch:ui': JSON.stringify({ welcomeDone: true, installHintUntil: '2099-01-01' }) } });
  const { page } = app;
  await app.goto();
  await page.getByRole('alert').filter({ hasText: 'neueren' }).waitFor();
  await nav(page, 'Mehr');
  await btn(page, 'Alle Daten löschen').click();
  await dialog(page, 'Alle Daten löschen?').getByRole('button', { name: 'Weiter' }).click();
  await dialog(page, 'Wirklich alles löschen?').getByRole('button', { name: 'Endgültig löschen' }).click();
  await page.waitForSelector('body[data-view="woche"]');
  assert.equal(await page.getByRole('alert').filter({ hasText: 'neueren' }).count(), 0);
  await page.evaluate(async () => {
    const st = await import('/js/ui/state.js');
    const S = await import('/js/store.js');
    st.commit((s) => S.addToMeal(s, '2026-12-09', 'M', s.dishes[0].id));
  });
  const s = await stored(page);
  assert.equal(s.schema, 2);
  assert.equal(s.meals['2026-12-09'].M.length, 1, 'Speichern wieder möglich');
  await app.finish();
});

test('B-06 Lizenz-Links öffnen in neuem Fenster', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  await seedState(page, []);
  const links = [];
  for (const sub of ['datenschutz', 'ueber']) {
    await page.goto(page.url().replace(/#.*$/, '') + '#/mehr/' + sub);
    await page.waitForSelector('body[data-view="mehr"]');
    links.push(...(await page.locator('#main a[href$="LICENSE"], #main a[href$="LICENSE.txt"], #main a[href$="SOURCE.txt"]').evaluateAll((els) => els.map((e) => e.target))));
  }
  assert.ok(links.length >= 3 && links.every((t) => t === '_blank'), JSON.stringify(links));
  await app.finish();
});

test('R-05 Migration Schema 1 → 2 mit Sicherung der Rohdaten (Browser)', async () => {
  const raw = fs.readFileSync(FIXTURES + '/schema-1.json', 'utf8');
  const app = await openApp(V.V2, { installHint: true, init: { 'wochentisch:data': raw, 'wochentisch:ui': JSON.stringify({ welcomeDone: true, installHintUntil: '2099-01-01' }) } });
  const { page } = app;
  await app.goto();
  await btn(page, 'Vorherige Woche').click();
  assert.equal(await heading1(page), 'KW 49 · 30. Nov.–6. Dez. 2026');
  assert.deepEqual(await fieldNames(page, 'Freitag Abend'), ['Pizza']);
  const keys = await page.evaluate(() => ({ backup: localStorage.getItem('wochentisch:backup-schema-1'), data: JSON.parse(localStorage.getItem('wochentisch:data')) }));
  assert.equal(keys.backup, raw, 'Original gesichert');
  assert.equal(keys.data.schema, 2, 'Migration sofort gespeichert');
  await page.reload();
  await page.waitForSelector('body[data-view]');
  assert.equal(await page.getByText('bereinigt').count(), 0);
  await app.finish();
});

test('B-04 gesperrter Speicher wird schon beim Start gemeldet', async () => {
  const app = await openApp(V.V1, { installHint: true });
  const { page } = app;
  await app.ctx.addInitScript(() => {
    Storage.prototype.setItem = function () {
      throw new DOMException('blocked', 'SecurityError');
    };
  });
  await app.goto();
  await page.getByRole('alert').filter({ hasText: 'Speichern nicht möglich' }).first().waitFor();
  await app.finish();
});

test('R-07 grosses Foto (48 MP) wird verkleinert dekodiert und gleich erkannt', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  const r = await page.evaluate(async () => {
    const { scanFile } = await import('/js/ui/scan-client.js');
    const L = await import('/js/scan-logic.js');
    const src = await (await fetch('/tests/fixtures/scan-schraeg.jpg')).blob();
    const run = async (blob) => {
      const res = await scanFile(blob);
      res.display?.close?.();
      const a = L.analyze(L.mergeDetections(res.levels), res);
      return { ok: a.ok, slots: JSON.stringify(a.slots), width: res.width, height: res.height };
    };
    const small = await run(src);
    const bm = await createImageBitmap(src);
    const c = new OffscreenCanvas(8000, 6000);
    c.getContext('2d').drawImage(bm, 0, 0, 8000, 6000);
    bm.close();
    const big = await c.convertToBlob({ type: 'image/jpeg', quality: 0.6 });
    c.width = c.height = 0;
    const size = L.imageSize(new Uint8Array(await big.slice(0, 65536).arrayBuffer()));
    return { small, big: await run(big), size, decodeWidth: L.decodeWidth(size) };
  });
  assert.deepEqual(r.size, { width: 8000, height: 6000, orientation: 1 });
  assert.equal(r.decodeWidth, 2400);
  assert.ok(r.big.ok);
  assert.equal(r.big.width, 8000, 'Koordinaten in Originalpixeln');
  assert.equal(r.big.slots, r.small.slots);
  await app.finish();
});

test('R-08/E-D51 Druckbereich bleibt nach afterprint, wird beim Verlassen von «Drucken» geleert; Vorschau enthält nur einen Bogen', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  await seedState(page, []);
  await nav(page, 'Drucken');
  await page.getByRole('radio', { name: 'Kärtchen' }).click();
  await btn(page, 'Drucken').click();
  await page.waitForFunction(() => window.__printCount === 1);
  const n = await page.locator('#print-root section.pg').count();
  assert.ok(n >= 1);
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  assert.equal(await page.locator('#print-root section.pg').count(), n, 'nach afterprint erhalten (iOS meldet es zu früh)');
  assert.equal(await page.getByRole('region', { name: 'Vorschau' }).locator('section.pg').count(), 1);
  await nav(page, 'Woche');
  assert.equal(await page.locator('#print-root').innerHTML(), '', 'beim Verlassen von «Drucken» geleert');
  await app.finish();
});

test('R-13 NFR-06 mit Lastdaten NFR-27: Hinzufügen/Entfernen < 100 ms, Gerichteliste < 300 ms', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  // 240 Gerichte, 520 volle Wochen (14 Mahlzeiten × 2 Gerichte), 50 Vorlagen
  await page.evaluate(async () => {
    const model = await import('/js/model.js');
    const St = await import('/js/store.js');
    const P = await import('/js/planweek.js');
    const s = model.sampleState();
    while (s.dishes.length < 240) St.createDish(s, { name: 'Lastgericht ' + s.dishes.length, cat: 'haupt' });
    const ids = s.dishes.map((d) => d.id);
    let start = P.addPeriods('2026-12-07', -500);
    for (let w = 0; w < 520; w++, start = P.addPeriods(start, 1)) {
      P.periodMeals(start).forEach((m, i) => St.setMeal(s, m.date, m.meal, [ids[(w + i) % 240], ids[(w * 3 + i) % 240]]));
    }
    for (let t = 0; s.templates.length < 50; t++) St.saveTemplate(s, 'Lastvorlage ' + t, St.getPeriodItems(s, '2026-12-07'));
    localStorage.setItem('wochentisch:data', JSON.stringify(s));
    localStorage.setItem('wochentisch:ui', JSON.stringify({ welcomeDone: true, installHintUntil: '2099-01-01', guidePrintSeen: true, guideScanSeen: true }));
  });
  await page.reload();
  await page.waitForSelector('body[data-view="woche"]');
  const size = await page.evaluate(() => localStorage.getItem('wochentisch:data').length);
  assert.ok(size > 300000, 'Lastdaten ' + size);
  // Klick bzw. commit → nächster Frame
  const clickTime = (selector) =>
    page.evaluate(async (sel) => {
      const el = document.querySelector(sel);
      const t0 = performance.now();
      el.click();
      await new Promise((r) => requestAnimationFrame(() => r()));
      return performance.now() - t0;
    }, selector);
  const fields = ['Montag Mittag', 'Montag Abend', 'Dienstag Mittag', 'Dienstag Abend', 'Mittwoch Mittag'];
  const removes = [];
  for (const f of fields) removes.push(await clickTime(`[data-field][aria-label="${f}"] button[data-action="remove"]`));
  const adds = [];
  for (const f of fields) {
    adds.push(
      await page.evaluate(async (label) => {
        const st = await import('/js/ui/state.js');
        const S = await import('/js/store.js');
        const el = document.querySelector(`[data-field][aria-label="${label}"]`);
        const t0 = performance.now();
        st.commit((s) => S.addToMeal(s, el.dataset.date, el.dataset.meal, s.dishes[200].id), { undoLabel: 'x' });
        await new Promise((r) => requestAnimationFrame(() => r()));
        return performance.now() - t0;
      }, f),
    );
  }
  const listOpen = [];
  for (let i = 0; i < 3; i++) {
    await nav(page, 'Woche');
    listOpen.push(await clickTime('.tabbar a[data-tab="gerichte"]'));
    await page.waitForSelector('body[data-view="gerichte"]');
  }
  const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  console.log('NFR-06 Hinzufügen ms', adds.map(Math.round), 'Entfernen ms', removes.map(Math.round), 'Gerichteliste ms', listOpen.map(Math.round));
  assert.ok(median(adds) < 100, 'Hinzufügen ' + median(adds));
  assert.ok(median(removes) < 100, 'Entfernen ' + median(removes));
  assert.ok(median(listOpen) < 300, 'Gerichteliste ' + median(listOpen));
  await app.finish();
});

test('T-17 Hinweis «Langer Name» beim Anlegen aus der Auswahl und per aria-describedby verknüpft', async () => {
  const app = await openApp(V.V1);
  const { page } = app;
  await app.goto();
  await seedState(page, []);
  await btn(page, 'Hinzufügen: Dienstag Mittag').click();
  const pd = dialog(page, 'Dienstag Mittag');
  await pd.getByRole('searchbox', { name: 'Gericht suchen' }).fill('Ein sehr langer Gerichtname mit vielen Wörtern');
  const start = pd.getByRole('button', { name: /neu anlegen/ });
  const desc = async (loc) => loc.evaluate((e) => (e.getAttribute('aria-describedby') || '').split(' ').map((id) => document.getElementById(id)?.textContent || '').join(' '));
  assert.ok((await desc(start)).includes('Langer Name'));
  await start.click();
  assert.ok((await pd.innerText()).includes('Langer Name'));
  assert.ok((await desc(pd.getByRole('button', { name: 'Hinzufügen', exact: true }).or(pd.locator('[data-action="create"]')).first())).includes('Langer Name'));
  await pd.getByRole('button', { name: 'Fertig' }).click();
  // «Neues Gericht»: Feld verweist auf den Hinweis, erst ab 31 Zeichen
  await nav(page, 'Gerichte');
  await btn(page, 'Neues Gericht').click();
  const d = dialog(page, 'Neues Gericht');
  const box = d.getByRole('textbox', { name: 'Name' });
  await box.fill('Kartoffelgratin mit Rosmarin12');
  assert.equal(await desc(box), '');
  await box.fill('Kartoffelgratin mit Rosmarin12X');
  assert.ok((await desc(box)).includes('Langer Name'));
  assert.equal(await d.locator('.len-hint').getAttribute('aria-live'), 'polite');
  await app.finish();
});

test('F13 Schritt 11: halb eingegebenes Gericht, neu laden → nichts gespeichert, kein Dialog', async () => {
  const app = await openApp(V.V3);
  const { page } = app;
  await app.goto();
  await seedState(page, [['template', 'Beispielwoche', '2026-12-07']]);
  const before = await page.evaluate(() => localStorage.getItem('wochentisch:data'));
  await nav(page, 'Gerichte');
  await btn(page, 'Neues Gericht').click();
  await dialog(page, 'Neues Gericht').getByRole('textbox', { name: 'Name' }).fill('Halb eingegeben');
  await page.reload();
  await page.waitForSelector('body[data-view]');
  assert.equal(await page.locator('dialog[open]').count(), 0);
  assert.equal(await page.evaluate(() => localStorage.getItem('wochentisch:data')), before);
  await app.finish();
});
