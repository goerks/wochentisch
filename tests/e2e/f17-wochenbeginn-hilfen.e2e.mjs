// F17 (anforderungen.md, ergänzt: visuelle Hilfen): Wochenbeginn Freitag Abend – Wochengrenze in App und Druck,
// Erklärblatt, Einkaufshinweis bei fixierter Uhr 9.12.2026 10:00. Dazu: Montag Mittag bleibt sichtbar unverändert.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { V, setup, teardown, openApp, btn, dialog, seedState, nav, heading1, OUT, screenshot, chooseFile, fixture } from './helpers.mjs';

before(setup);
after(teardown);

const FR_A = ['setting', 'weekStart', { day: 4, meal: 'A' }];
const PREFS = (view) => ({ welcomeDone: true, installHintUntil: '2099-01-01', guidePrintSeen: true, guideScanSeen: true, weekView: view, calendarGuideOff: true });
const NEW = '.plan-hint, .hatch, .wb-cut, .wb-cutrow, .cut-row, .wrap-end, .end-next, .plan-next';

function pdfPages(buf) {
  const s = buf.toString('latin1');
  const mb = s.match(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/);
  return { pages: (s.match(/\/Type\s*\/Page(?!s)/g) || []).length, w: ((mb[3] - mb[1]) / 72) * 25.4, h: ((mb[4] - mb[2]) / 72) * 25.4 };
}

test('F17 iPhone: Übersicht und Tage zeigen die Wochengrenze, Einkaufshinweis «in 2 Tagen», Planen → KW 51', async () => {
  const app = await openApp(V.V1, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, [FR_A, ['template', 'Beispielwoche', '2026-12-04']], PREFS('uebersicht'));
  assert.equal(await heading1(page), 'KW 50 · 4.–11. Dez. 2026');
  // 1 Planungshinweis
  const hint = page.getByRole('region', { name: 'KW 51 noch nicht geplant' });
  await hint.waitFor();
  assert.equal((await hint.locator('p').textContent()).trim(), 'Beginnt Fr 11. Dez. Abend · Einkauf Fr Nachmittag (in 2 Tagen)');
  // 2 Übersicht: Halbtage mit KW, Ende als Knopf, Schnitt
  const prev = page.getByRole('img', { name: 'Mittag gehört zur Vorwoche (KW 49)' });
  assert.deepEqual([await prev.locator('b').textContent(), await prev.locator('small').textContent()], ['KW 49', 'Vorwoche']);
  const next = btn(page, 'Abend gehört zur nächsten Woche (KW 51) – KW 51 öffnen');
  assert.ok((await next.textContent()).includes('KW 51 ›'));
  assert.ok((await next.boundingBox()).height >= 44);
  assert.equal(await page.locator('.ov-row.cut-row').count(), 2);
  assert.equal(await page.locator('.ov-mark').first().textContent(), '▶ Start');
  await screenshot(page, 'f17-V1-uebersicht');
  // 3 Tage: Schnittzeilen und «KW 51 planen»
  await page.getByRole('radio', { name: 'Tage' }).click();
  assert.deepEqual(await page.locator('.wb-cutrow span').allTextContents(), ['Wochenwechsel · ab hier KW 50', 'Wochenwechsel · ab hier KW 51']);
  assert.equal(await page.locator('.wb-cutrow[aria-hidden="true"]').count(), 2);
  await page.getByText('Abend gehört zu KW 51').waitFor();
  await screenshot(page, 'f17-V1-tage');
  // 4 Planen › → nächste Woche, Hinweis weg
  await hint.getByRole('button', { name: 'KW 51 planen' }).click();
  assert.equal(await heading1(page), 'KW 51 · 11.–18. Dez. 2026');
  assert.equal(await page.locator('.plan-hint').count(), 0, 'nicht in anderen Wochen');
  await app.finish();
});

test('F17 iPad quer: Raster mit Schnitt «Wochenwechsel», Ende-Feld schraffiert, Hinweis einzeilig; ab 7 geplant weg', async () => {
  const app = await openApp(V.V2, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, [FR_A, ['template', 'Beispielwoche', '2026-12-04']], PREFS('tage'));
  assert.equal(await page.locator('.grid.wrap .wb-cut').textContent(), 'Wochenwechsel');
  const end = page.getByRole('group', { name: 'Freitag Mittag', exact: true });
  assert.ok((await end.getAttribute('class')).includes('wrap-end'));
  assert.equal(await page.locator('#' + (await end.getAttribute('aria-describedby'))).textContent(), '11. Dez., Ende, nächster Freitag');
  await page.getByRole('button', { name: 'KW 51 planen' }).waitFor();
  assert.ok((await page.locator('.plan-hint').textContent()).includes('Nächste Woche (KW 51) ist noch nicht geplant · beginnt Fr 11. Dez. Abend · Einkauf Fr Nachmittag, in 2 Tagen'));
  // US-01 AK5: iPad quer ohne Scrollen
  const sc = await page.locator('#main').evaluate((m) => m.scrollHeight - m.clientHeight);
  assert.ok(sc <= 1, 'kein Scrollen: ' + sc);
  await screenshot(page, 'f17-V2-raster');
  // Nächste Woche mit 7 Mahlzeiten belegen → Hinweis verschwindet
  await seedState(page, [FR_A, ['template', 'Beispielwoche', '2026-12-04'], ['template', 'Beispielwoche', '2026-12-11']], PREFS('tage'));
  assert.equal(await page.locator('.plan-hint').count(), 0);
  await app.finish();
});

test('F17 Druck: Raster Fr Abend (Tönung, Schnitt, Einkauf, «So lesen») und Erklärblatt A4 quer als PDF', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  await seedState(page, [FR_A]);
  await nav(page, 'Drucken');
  await page.getByRole('radio', { name: 'Wochenraster' }).click();
  await btn(page, 'Drucken').click();
  await page.waitForFunction(() => window.__printCount === 1);
  const r = await page.evaluate(() => ({
    tint: getComputedStyle(document.querySelector('#print-root .r-cell.wrap-end')).backgroundColor,
    slot: document.querySelector('#print-root .r-cell.wrap-end').dataset.slot,
    text: document.getElementById('print-root').textContent,
    cut: document.querySelectorAll('#print-root .r-cut').length,
    readFits: (() => {
      const e = document.querySelector('#print-root .r-read');
      return e.scrollWidth <= e.clientWidth + 1;
    })(),
  }));
  assert.equal(r.tint, 'rgb(235, 235, 235)');
  assert.equal(r.slot, '0M');
  assert.equal(r.cut, 1);
  for (const t of ['Einkauf für die nächste Woche: Freitag Nachmittag', 'So lesen:', '▶ Start · Freitag Abend', '■ Ende · nächster Freitag', 'Wochenwechsel']) assert.ok(r.text.includes(t), t);
  assert.ok(r.readFits, '«So lesen» passt in eine Zeile');
  await page.emulateMedia({ media: 'print' });
  let pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'f17-raster-fr-abend.pdf'), pdf);
  let info = pdfPages(pdf);
  assert.equal(info.pages, 1);
  assert.ok(Math.abs(info.w - 297) < 0.5);
  await page.emulateMedia({ media: 'screen' });
  // Erklärblatt
  await btn(page, 'Erklärblatt drucken (A4 quer)').click();
  await page.waitForFunction(() => window.__printCount === 2);
  const g = await page.evaluate(() => document.getElementById('print-root').textContent);
  for (const t of ['So liest du unseren Wochenplan', 'Welcher Freitag ist welcher?', 'Freitag Nachmittag kaufen wir', 'Aufhängen neben dem Wochenraster']) assert.ok(g.includes(t), t);
  await page.emulateMedia({ media: 'print' });
  pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  fs.writeFileSync(path.join(OUT, 'f17-erklaerblatt.pdf'), pdf);
  info = pdfPages(pdf);
  assert.equal(info.pages, 1);
  assert.ok(Math.abs(info.w - 297) < 0.5 && Math.abs(info.h - 210) < 0.5, 'A4 quer (Iteration 5)');
  await page.emulateMedia({ media: 'screen' });
  await app.finish();
});

test('F17 Einstellung «Einkauf für die nächste Woche»: Anderer Tag → Donnerstag Abend «morgen», Keine Erinnerung → kein Hinweis', async () => {
  const app = await openApp(V.V1, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, [FR_A], PREFS('uebersicht'));
  await nav(page, 'Mehr');
  await btn(page, 'Einkauf für die nächste Woche').click();
  const d = dialog(page, 'Wochenbeginn');
  const grp = d.getByRole('radiogroup', { name: 'Einkauf für die nächste Woche' });
  assert.ok(await grp.getByRole('radio', { name: /Automatisch: Freitag Nachmittag/ }).isChecked());
  await grp.getByText('Anderer Tag …').click();
  await d.getByRole('radiogroup', { name: 'Einkaufstag' }).getByText('Donnerstag').click();
  await d.getByRole('radio', { name: 'Abend', exact: true }).last().click();
  await d.getByRole('button', { name: 'Fertig' }).click();
  assert.equal(await page.locator('#shop-value').textContent(), 'Einkauf: Do Abend');
  await nav(page, 'Woche');
  assert.ok((await page.locator('.plan-hint p').textContent()).includes('Einkauf Do Abend (morgen)'));
  await nav(page, 'Mehr');
  await btn(page, 'Einkauf für die nächste Woche').click();
  await dialog(page, 'Wochenbeginn').getByText('Keine Erinnerung').click();
  await dialog(page, 'Wochenbeginn').getByRole('button', { name: 'Fertig' }).click();
  await nav(page, 'Woche');
  assert.equal(await page.locator('.plan-hint').count(), 0);
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('wochentisch:data')).settings.shopping);
  assert.equal(st, 'off');
  await app.finish();
});

for (const vp of [V.V1, V.V2, V.V3]) {
  test(`Regression Montag Mittag (${vp.key}): keine neuen Elemente in Woche, Mehr und Druck`, async () => {
    const app = await openApp(vp, { appDefaults: true });
    const { page } = app;
    await app.goto();
    await seedState(page, [['template', 'Beispielwoche', '2026-12-07']], PREFS(vp.key === 'V1' ? 'uebersicht' : 'tage'));
    assert.equal(await page.locator(NEW).count(), 0, 'Woche');
    if (vp.key !== 'V2') {
      await page.getByRole('radio', { name: vp.key === 'V1' ? 'Tage' : 'Übersicht' }).click();
      assert.equal(await page.locator(NEW).count(), 0, 'andere Ansicht');
    }
    assert.equal(await page.locator('.grid.wrap').count(), 0);
    await nav(page, 'Mehr');
    assert.equal(await page.locator('#shop-value').count(), 0, 'keine Zeile Einkauf');
    await nav(page, 'Drucken');
    await page.getByRole('radio', { name: 'Wochenraster' }).click();
    assert.equal(await btn(page, 'Erklärblatt drucken (A4 quer)').count(), 0);
    await btn(page, 'Drucken').click();
    const h = await page.evaluate(() => document.getElementById('print-root').innerHTML);
    for (const c of ['wrap-end', 'r-cut', 'r-read', 'r-shop', 'r-mark']) assert.ok(!h.includes(c), c);
    await app.finish();
  });
}

test('Feinschliff Iteration 4: B-06 Tipp im Foto zeigt den Namen, B-10 eindeutige Speichern-Knöpfe, B-12 keine Trennung kurzer Namen', async () => {
  const app = await openApp(V.V1, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, [FR_A], PREFS('uebersicht'));
  await nav(page, 'Scannen');
  await chooseFile(page, 'Aus Fotos wählen', fixture('scan-fr-abend.jpg'));
  await page.waitForSelector('body[data-scan-state="review"]', { timeout: 20000 });
  await btn(page, 'Foto ansehen').click();
  const pick = page.locator('.photo-pick');
  assert.equal(await pick.textContent(), 'Tippe auf ein Kärtchen, um den Namen zu sehen.');
  const b = await page.locator('#scan-canvas-big').boundingBox();
  await page.mouse.click(b.x + b.width * 0.265, b.y + b.height * 0.57); // Kärtchen Nr. 3 (Freitag Abend) in scan-fr-abend.jpg
  assert.equal(await pick.textContent(), 'Nr. 3: Pizza');
  await btn(page, 'Schliessen').click();
  await nav(page, 'Gerichte');
  await btn(page, 'Neues Gericht').click();
  const d = dialog(page, 'Neues Gericht');
  assert.deepEqual(await d.locator('button[type=submit]').allTextContents(), ['Speichern', 'Gericht speichern']);
  await app.finish();
  const ipad = await openApp(V.V2);
  await ipad.goto();
  await seedState(ipad.page, [['template', 'Beispielwoche', '2026-12-07']]);
  // Iteration 5: keine Trennung, längstes Wort passt (Schrift angepasst, min. 11 px)
  const cls = await ipad.page.locator('.grid .chip .nm').evaluateAll((els) => els.map((e) => ({ n: e.textContent, hy: e.classList.contains('hy'), h: getComputedStyle(e).hyphens, fits: e.scrollWidth <= e.clientWidth + 1, px: parseFloat(getComputedStyle(e).fontSize) })));
  assert.ok(cls.length >= 20);
  for (const c of cls) {
    assert.equal(c.hy, false, c.n + ' nicht getrennt');
    assert.equal(c.h, 'manual');
    assert.ok(c.fits && c.px >= 11, c.n + ' passt ' + c.px);
  }
  assert.ok(cls.some((c) => c.n === 'Älplermagronen'));
  await ipad.finish();
});

test('Freigabe Iteration 4: U-19 Installationshinweis zurückgestellt, U-20 Sheet beim Einkauf, U-21 Erklärblatt-Kärtchen mit echter Nummer', async () => {
  const app = await openApp(V.V1, { appDefaults: true, installHint: true });
  const { page } = app;
  await app.goto();
  const prefs = { ...PREFS('uebersicht') };
  delete prefs.installHintUntil;
  await seedState(page, [FR_A, ['template', 'Beispielwoche', '2026-12-04']], prefs);
  await page.locator('.plan-hint').waitFor();
  assert.equal(await page.locator('#install-slot .install').isVisible(), false, 'U-19: zurückgestellt');
  await btn(page, 'Nächste Woche').click();
  assert.equal(await page.locator('.plan-hint').count(), 0);
  assert.equal(await page.locator('#install-slot .install').isVisible(), true, 'ohne Planungshinweis wieder da');
  await nav(page, 'Mehr');
  await btn(page, 'Einkauf für die nächste Woche').click();
  const h = page.locator('dialog[open] .shop-l');
  const r = await h.boundingBox();
  assert.ok(r.y >= 0 && r.y + r.height <= 844 - 100, 'U-20: Abschnitt Einkauf ohne Scrollen sichtbar: ' + r.y);
  await dialog(page, 'Wochenbeginn').getByRole('button', { name: 'Fertig' }).click();
  await nav(page, 'Drucken');
  await page.getByRole('radio', { name: 'Wochenraster' }).click();
  await btn(page, 'Erklärblatt drucken (A4 quer)').click();
  await page.waitForFunction(() => window.__printCount >= 1);
  const [shown, real] = await page.evaluate(() => [
    Number(document.querySelector('#print-root .card').dataset.card),
    JSON.parse(localStorage.getItem('wochentisch:data')).dishes.find((d) => d.name === 'Spaghetti Bolognese').card,
  ]);
  assert.equal(shown, real, 'U-21');
  await app.finish();
});
