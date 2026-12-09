// F4 Drucken: Raster, Kärtchen, leere Kärtchen, Wochenübersicht (NFR-20/21/23)
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ALL, V, setup, teardown, openApp, btn, dialog, seedState, nav, touchTargets, screenshot, OUT, noHorizontalScroll } from './helpers.mjs';
import { CARD, RASTER } from '../../js/layout.js';

before(setup);
after(teardown);

const MM = 96 / 25.4;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a.toFixed(2)} ≠ ${b} (±${tol})`);

/** PDF: Seitenzahl und Seitengrösse in mm */
function pdfInfo(buf) {
  const s = buf.toString('latin1');
  const pages = (s.match(/\/Type\s*\/Page(?!s)/g) || []).length;
  const mb = s.match(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/);
  const w = ((Number(mb[3]) - Number(mb[1])) / 72) * 25.4;
  const h = ((Number(mb[4]) - Number(mb[2])) / 72) * 25.4;
  return { pages, w, h };
}

async function printAndPdf(page, name) {
  const before = await page.evaluate(() => window.__printCount);
  await btn(page, 'Drucken').click();
  await page.waitForFunction((b) => window.__printCount === b + 1, before);
  await page.emulateMedia({ media: 'print' });
  const hidden = await page.evaluate(() => getComputedStyle(document.querySelector('.app')).display);
  assert.equal(hidden, 'none', 'Bedienelemente nicht im Druck');
  const geo = await page.evaluate(() => {
    const pg = document.querySelector('#print-root .pg');
    const o = pg.getBoundingClientRect();
    const rel = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
    };
    return {
      markers: [...document.querySelectorAll('#print-root .pg:first-child .mkbox')].map(rel),
      cards: [...document.querySelectorAll('#print-root .pg:first-child .card')].slice(0, 3).map(rel),
      cardMarkers: [...document.querySelectorAll('#print-root .pg:first-child .c-mk svg')].slice(0, 3).map(rel),
      bar: rel(document.querySelector('#print-root .pg:first-child .ctrl .bar')),
      days: [...document.querySelectorAll('#print-root .pg:first-child .r-day')].length,
      cells: [...document.querySelectorAll('#print-root .pg:first-child .r-cell')].length,
      overflow: [...document.querySelectorAll('#print-root .c-name')].filter((n) => n.firstElementChild.scrollHeight > n.clientHeight + 1).length,
      text: document.getElementById('print-root').textContent,
      pages: document.querySelectorAll('#print-root .pg').length,
    };
  });
  // E-D51: der Druck-Stub meldet «afterprint» sofort (wie iOS-Safari), page.pdf noch einmal – der Druckbereich bleibt gefüllt
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, name + '.pdf'), pdf);
  assert.equal(await page.evaluate(() => document.querySelectorAll('#print-root .pg').length), geo.pages, 'Druckbereich nach afterprint erhalten');
  await page.emulateMedia({ media: 'screen' });
  return { pdf: pdfInfo(pdf), geo };
}

for (const vp of ALL) {
  test(`F4 ${vp.name}`, async () => {
    const app = await openApp(vp);
    const { page } = app;
    await app.goto();
    await seedState(page, [['template', 'Beispielwoche', '2026-12-07']], { welcomeDone: true, installHintUntil: '2099-01-01' });
    await nav(page, 'Drucken');

    // 0 Anleitung Drucken beim ersten Öffnen
    const guide = dialog(page, 'Anleitung Drucken');
    await guide.waitFor();
    const gt = await guide.textContent();
    for (const w of ['100 %', 'Tatsächliche Grösse', 'g/m²', 'matt', 'gestrichelt']) assert.ok(gt.includes(w), w);
    assert.ok((await guide.locator('ol > li').count()) <= 8);
    await screenshot(page, `f04-${vp.key}-anleitung`);
    await guide.getByRole('button', { name: 'Anleitung schliessen', exact: true }).click();
    await guide.waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Anleitung');
    await page.reload();
    await page.waitForSelector('body[data-view="drucken"]');
    await page.waitForTimeout(200);
    assert.equal(await dialog(page, 'Anleitung Drucken').count(), 0);
    await btn(page, 'Anleitung').click();
    await dialog(page, 'Anleitung Drucken').getByRole('button', { name: 'Alles klar', exact: true }).click();

    // 1 Wochenraster
    await page.getByRole('radio', { name: 'Wochenraster' }).click();
    await page.getByRole('region', { name: 'Vorschau' }).locator('.mkbox').first().waitFor();
    await page.getByText('Druckgrösse 100 %, nicht anpassen.').waitFor();
    await screenshot(page, `f04-${vp.key}-raster`);
    let r = await printAndPdf(page, `f04-${vp.key}-raster`);
    assert.equal(r.pdf.pages, 1);
    near(r.pdf.w, 297, 0.5, 'Breite');
    near(r.pdf.h, 210, 0.5, 'Höhe');
    assert.equal(r.geo.markers.length, 4);
    const centers = RASTER.corners.map((c) => [c.x, c.y]); // Iteration 5: Druckvariante B (16|16 … 281|194)
    r.geo.markers.forEach((m, i) => {
      near(m.w / MM, 16, 0.2, 'Marker-Breite');
      near(m.h / MM, 16, 0.2, 'Marker-Höhe');
      near((m.x + m.w / 2) / MM, centers[i][0], 0.2, 'Mittelpunkt x');
      near((m.y + m.h / 2) / MM, centers[i][1], 0.2, 'Mittelpunkt y');
    });
    near(r.geo.bar.w / MM, 100, 0.2, 'Kontrolllinie');
    assert.equal(r.geo.days, 7);
    assert.ok(r.geo.text.includes('Wochenbeginn: Montag Mittag'));
    assert.equal(r.geo.cells, 14);

    // 2 Kärtchen: Anzahl aus Woche
    await page.getByRole('radio', { name: 'Kärtchen' }).click();
    await btn(page, 'Alle auf 0').click();
    await page.getByText('0 Kärtchen', { exact: true }).waitFor();
    assert.equal(await btn(page, 'Drucken').isDisabled(), true);
    await btn(page, 'Anzahl aus Woche oder Vorlage übernehmen').click();
    const tc = dialog(page, 'Anzahl übernehmen');
    await tc.getByText('KW 50 · 7.–13. Dez. 2026').waitFor();
    await tc.getByText('Ergibt 26 Kärtchen für 23 Gerichte.').waitFor();
    await tc.getByRole('button', { name: 'Übernehmen', exact: true }).click();
    await page.getByText('26 Kärtchen auf 1 Bogen').waitFor();
    const count = (n) => page.getByRole('spinbutton', { name: 'Anzahl ' + n, exact: true }).inputValue();
    assert.deepEqual([await count('Reis'), await count('Gemischter Salat'), await count('Gurkensalat'), await count('Pizza'), await count('Lasagne')], ['2', '2', '2', '1', '0']);
    await btn(page, 'Reis mehr').click();
    assert.equal(await count('Reis'), '3');
    await page.getByText('27 Kärtchen auf 1 Bogen').waitFor();
    const reisPreview = await page.getByRole('region', { name: 'Vorschau' }).locator('.card', { hasText: 'Reis' }).allTextContents();
    assert.equal(reisPreview.filter((t) => t.includes('Nr. 16')).length, 3);

    // 3 Alle Gerichte (1) + 6 leere Kärtchen
    await btn(page, 'Alle auf 1').click();
    await page.getByRole('checkbox', { name: 'Leere Kärtchen' }).check();
    await page.getByText('42 Kärtchen auf 1 Bogen').waitFor();
    await page.getByText('Für die leeren Kärtchen werden beim Drucken die Nummern 36–41 reserviert.', { exact: false }).waitFor();
    await screenshot(page, `f04-${vp.key}-kaertchen`);
    r = await printAndPdf(page, `f04-${vp.key}-kaertchen`);
    await page.getByRole('status').getByText('Reserviert: Nr. 36–41').first().waitFor();
    assert.equal(r.pdf.pages, 1);
    // Iteration 5 (Nachtrag): Kärtchen-Bogen A4 quer
    near(r.pdf.w, 297, 0.5, 'Breite quer');
    near(r.pdf.h, 210, 0.5, 'Höhe quer');
    for (const c of r.geo.cards) {
      near(c.w / MM, CARD.w, 0.2, 'Kärtchen-Breite'); // Iteration 5: 36,4 × 22 mm
      near(c.h / MM, CARD.h, 0.2, 'Kärtchen-Höhe');
    }
    for (const m of r.geo.cardMarkers) near(m.w / MM, 13, 0.2, 'Kärtchen-Marker');
    for (let i = 0; i <= 41; i++) assert.ok(r.geo.text.includes(`Nr. ${i}`), 'Nr. ' + i);
    assert.equal((r.geo.text.match(/Nr\. \d+/g) || []).length, 42);
    assert.equal(r.geo.overflow, 0, 'Namen ohne Überlauf');
    assert.ok(r.geo.text.includes('Seite 1'));

    // 4 Wochenübersicht
    await page.getByRole('radio', { name: 'Wochenübersicht' }).click();
    await page.getByRole('region', { name: 'Vorschau' }).getByText('KW 50 · 7.–13. Dez. 2026').waitFor();
    r = await printAndPdf(page, `f04-${vp.key}-uebersicht`);
    assert.equal(r.pdf.pages, 1);
    near(r.pdf.w, 297, 0.5, 'Breite');
    assert.ok(r.geo.text.includes('KW 50 · 7.–13. Dez. 2026'));
    for (const n of ['Spaghetti Bolognese', 'Gschwellti mit Käse', 'Resteessen', 'Freie Wahl', 'Birchermüesli']) assert.ok(r.geo.text.includes(n), n);
    assert.equal(r.geo.markers.length, 0);
    await touchTargets(page);
    if (vp.key !== 'V2') await noHorizontalScroll(page);

    // 5 Gerichte: Leere Kärtchen Nr. 36–41
    await nav(page, 'Gerichte');
    for (let n = 36; n <= 41; n++) await btn(page, `Nr. ${n} freigeben`).waitFor();

    // 3b/3c (V2): Reis 20, 56 leere (Höchstwert, 1 Bogen) → 111 Kärtchen auf 2 Bögen (Iteration 5: 56 pro Bogen); Anzahl aus Vorlage
    if (vp.key === 'V2') {
      await nav(page, 'Drucken');
      await page.getByRole('radio', { name: 'Kärtchen' }).click();
      await btn(page, 'Alle auf 1').click();
      await page.getByRole('spinbutton', { name: 'Anzahl Reis', exact: true }).fill('20');
      await page.getByRole('spinbutton', { name: 'Anzahl Reis', exact: true }).press('Tab');
      await page.getByRole('spinbutton', { name: 'Anzahl leere Kärtchen', exact: true }).fill('56');
      await page.getByRole('spinbutton', { name: 'Anzahl leere Kärtchen', exact: true }).press('Tab');
      await page.getByText('111 Kärtchen auf 2 Bögen').waitFor();
      await page.getByText('Bogen 1 von 2').waitFor();
      r = await printAndPdf(page, 'f04-V2-zwei-boegen');
      assert.equal(r.pdf.pages, 2);
      assert.equal(r.geo.pages, 2);
      assert.ok(r.geo.text.includes('Seite 1') && r.geo.text.includes('Seite 2'));
      await page.getByRole('checkbox', { name: 'Leere Kärtchen' }).uncheck();
      await btn(page, 'Anzahl aus Woche oder Vorlage übernehmen').click();
      const tv = dialog(page, 'Anzahl übernehmen');
      await tv.getByRole('radio', { name: 'Vorlage', exact: true }).click();
      await tv.getByText('Ergibt 26 Kärtchen für 23 Gerichte.').waitFor();
      await tv.getByRole('button', { name: 'Übernehmen', exact: true }).click();
      await page.getByText('26 Kärtchen auf 1 Bogen').waitFor();
      await btn(page, 'Rückgängig').click();
      assert.equal(await page.getByRole('spinbutton', { name: 'Anzahl Reis', exact: true }).inputValue(), '20');
    }
    await app.finish();
  });
}

test('F4 Wochenbeginn Freitag Abend: Raster ab Freitag', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  await seedState(page, [['setting', 'weekStart', { day: 4, meal: 'A' }]]);
  await nav(page, 'Drucken');
  await page.getByRole('radio', { name: 'Wochenraster' }).click();
  const prev = page.getByRole('region', { name: 'Vorschau' });
  await prev.getByText('Wochenbeginn: Freitag Abend').waitFor();
  const days = await prev.locator('.r-day').allTextContents();
  assert.deepEqual(days, ['Freitag', 'Samstag', 'Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag']);
  await app.finish();
});
