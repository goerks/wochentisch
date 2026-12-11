// F20 (E-D64, Edge/Windows stürzt beim Drucken ab): Desktop-Browser drucken in einem isolierten Rahmen
// (print-frame.html), nicht das App-Dokument; Druckseite in neuem Tab (print.html); iOS-Weg unverändert.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { V, setup, teardown, openApp, btn, seedState, nav, OUT } from './helpers.mjs';

before(setup);
after(teardown);

const MM = 96 / 25.4;
const EDGE_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0';
const DESKTOP = { name: 'Edge Windows 1366×768', key: 'D', viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, hasTouch: false, userAgent: EDGE_UA };
const pdfInfo = (b) => {
  const s = b.toString('latin1');
  const mb = s.match(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/);
  return { pages: (s.match(/\/Type\s*\/Page(?!s)/g) || []).length, w: ((mb[3] - mb[1]) / 72) * 25.4, h: ((mb[4] - mb[2]) / 72) * 25.4 };
};

/** CSP-Verletzungen in allen Rahmen mitschreiben */
async function cspLog(page) {
  const log = [];
  page.on('console', (m) => /Content Security Policy|Refused to/.test(m.text()) && log.push(m.text()));
  return log;
}

test('F20 Desktop (Edge-UA): Druck im isolierten Rahmen, App-Fenster wird nicht gedruckt, Seiten wie F19', async () => {
  const app = await openApp(DESKTOP);
  const { page } = app;
  const csp = await cspLog(page);
  await app.goto();
  await seedState(page, [['template', 'Beispielwoche', '2026-12-07']]);
  await nav(page, 'Drucken');
  await page.getByRole('radio', { name: 'Wochenraster' }).click();
  // Rahmen bereit (gleicher Ursprung, eigenes Dokument mit print.css)
  await page.waitForFunction(() => document.getElementById('print-frame')?.dataset.ready === '1');
  const frame = page.frames().find((f) => f.url().endsWith('/print-frame.html'));
  assert.ok(frame, 'Druckrahmen geladen');
  // Stubs: App-Fenster zählt __printCount (helpers), Rahmen bekommt eigenen Zähler
  await frame.evaluate(() => {
    window.__framePrints = 0;
    window.print = () => {
      window.__framePrints++;
      window.dispatchEvent(new Event('beforeprint'));
    };
  });
  const before = await page.evaluate(() => window.__printCount);
  await btn(page, 'Drucken').click();
  assert.equal(await frame.evaluate(() => window.__framePrints), 1, 'Rahmen gedruckt');
  assert.equal(await page.evaluate(() => window.__printCount), before, 'App-Fenster nicht gedruckt');
  const g = await frame.evaluate(() => ({
    pages: document.querySelectorAll('#print-root .pg').length,
    markers: document.querySelectorAll('#print-root .mkbox').length,
    rule: document.getElementById('page-rule').textContent,
    body: [...document.body.children].map((e) => e.id),
  }));
  assert.deepEqual(g, { pages: 1, markers: 4, rule: '@page { size: A4 landscape; margin: 0 }', body: ['print-root'] });
  // kein konstruiertes Stylesheet mehr (@page als <style>)
  assert.equal(await page.evaluate(() => document.adoptedStyleSheets.length), 0);
  // PDF des Rahmendokuments (eigene Seite mit derselben URL und demselben Inhalt): 1 Seite A4 quer, Marker an Sollposition
  const html = await frame.evaluate(() => document.getElementById('print-root').innerHTML);
  const p2 = await app.ctx.newPage();
  await p2.goto(new URL('print-frame.html', page.url()).href);
  await p2.evaluate((h) => (document.getElementById('print-root').innerHTML = h), html);
  await p2.emulateMedia({ media: 'print' });
  const pos = await p2.evaluate((MM) => [...document.querySelectorAll('.mkbox')].map((m) => { const r = m.getBoundingClientRect(); return [(r.left + r.width / 2) / MM, (r.top + r.height / 2) / MM]; }), MM);
  const pdf = await p2.pdf({ preferCSSPageSize: true, printBackground: true });
  fs.writeFileSync(path.join(OUT, 'f20-rahmen-raster.pdf'), pdf);
  const info = pdfInfo(pdf);
  assert.equal(info.pages, 1);
  assert.ok(Math.abs(info.w - 297) < 0.5 && Math.abs(info.h - 210) < 0.5);
  assert.deepEqual(pos.map(([x, y]) => [Math.round(x), Math.round(y)]), [[20, 20], [277, 20], [20, 182], [277, 182]]);
  await p2.close();
  // Verlassen von «Drucken» entfernt den Rahmen
  await nav(page, 'Woche');
  assert.equal(await page.locator('#print-frame').count(), 0);
  assert.deepEqual(csp, [], 'keine CSP-Verletzung');
  await app.finish();
});

test('F20 Druckseite in neuem Tab (print.html): gleiche Seiten, Kärtchen-Masse, 1 Seite je Bogen', async () => {
  const app = await openApp(DESKTOP);
  const { page } = app;
  const csp = await cspLog(page);
  await app.goto();
  await seedState(page, [['template', 'Beispielwoche', '2026-12-07']]);
  await nav(page, 'Drucken');
  await page.getByRole('radio', { name: 'Kärtchen' }).click();
  await btn(page, 'Probleme beim Ausdruck?').click();
  const [tab] = await Promise.all([app.ctx.waitForEvent('page'), btn(page, 'Druckseite in neuem Tab öffnen').click()]);
  await tab.waitForLoadState();
  tab.on('console', (m) => /Content Security Policy|Refused to/.test(m.text()) && csp.push(m.text()));
  await tab.locator('#print-root .pg').first().waitFor();
  assert.equal(await tab.getByRole('button', { name: 'Drucken' }).count(), 1);
  await tab.emulateMedia({ media: 'print' });
  const cards = await tab.evaluate((MM) => [...document.querySelectorAll('#print-root .card')].map((c) => { const r = c.getBoundingClientRect(); return [r.width / MM, r.height / MM]; }), MM);
  assert.ok(cards.length >= 26);
  for (const [w, h] of cards) assert.ok(Math.abs(w - 36.1) < 0.2 && Math.abs(h - 22) < 0.2, `${w} × ${h}`);
  const pdf = await tab.pdf({ preferCSSPageSize: true, printBackground: true });
  fs.writeFileSync(path.join(OUT, 'f20-druckseite-kaertchen.pdf'), pdf);
  const info = pdfInfo(pdf);
  assert.equal(info.pages, 1);
  assert.ok(Math.abs(info.w - 297) < 0.5, 'A4 quer');
  assert.ok(!(await tab.locator('.tb').isVisible()), 'Leiste nicht im Druck');
  assert.deepEqual(csp, []);
  await app.finish();
});

test('F20 iOS/iPadOS: Druck weiter im App-Fenster, kein Rahmen', async () => {
  for (const vp of [V.V1, V.V2]) {
    const app = await openApp(vp);
    const { page } = app;
    await app.goto();
    await seedState(page, []);
    await nav(page, 'Drucken');
    await page.getByRole('radio', { name: 'Wochenraster' }).click();
    await btn(page, 'Drucken').click();
    await page.waitForFunction(() => window.__printCount === 1);
    assert.equal(await page.locator('#print-frame').count(), 0);
    assert.equal(await page.locator('#print-root .pg').count(), 1);
    await app.finish();
  }
});
