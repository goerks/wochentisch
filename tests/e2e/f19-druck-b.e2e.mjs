// F19 (Iteration 5, Druckvariante B): Masse im PDF, eine Seite auch mit Browser-Kopf-/Fusszeilen, altes Raster.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { V, setup, teardown, openApp, btn, seedState, nav, chooseFile, fixture, OUT } from './helpers.mjs';
import { CARD, RASTER } from '../../js/layout.js';

before(setup);
after(teardown);

const MM = 96 / 25.4;
const pdfPages = (b) => (b.toString('latin1').match(/\/Type\s*\/Page(?!s)/g) || []).length;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a.toFixed(2)} ≠ ${b} (±${tol})`);

/** Drei PDF-Varianten: wie gedruckt; Chrome mit Kopf-/Fusszeilen und 10-mm-Rändern; Browser erzwingt 12-mm-Ränder. */
async function onePage(page, name) {
  await page.emulateMedia({ media: 'print' });
  const a = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  const b = await page.pdf({ preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true, margin: { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' } });
  // Browser, der @page-Ränder nicht beachtet (z. B. eigene Kopf-/Fusszeilen): Ränder per Regel erzwingen
  await page.evaluate(() => {
    const s = document.createElement('style');
    s.id = 'force-margin';
    s.textContent = '@page { margin: 12mm !important }';
    document.head.append(s);
    for (const sh of document.adoptedStyleSheets) for (let i = sh.cssRules.length - 1; i >= 0; i--) if (sh.cssRules[i] instanceof CSSPageRule) sh.cssRules[i].style.setProperty('margin', '12mm');
  });
  const c = await page.pdf({ preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true });
  await page.evaluate(() => {
    document.getElementById('force-margin')?.remove();
    for (const sh of document.adoptedStyleSheets) for (let i = sh.cssRules.length - 1; i >= 0; i--) if (sh.cssRules[i] instanceof CSSPageRule) sh.cssRules[i].style.setProperty('margin', '0');
  });
  await page.emulateMedia({ media: 'screen' });
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `f19-${name}.pdf`), a);
  fs.writeFileSync(path.join(OUT, `f19-${name}-kopfzeile.pdf`), b);
  assert.deepEqual([pdfPages(a), pdfPages(b), pdfPages(c)], [1, 1, 1], name + ': immer eine Seite');
}

/** Alles im Druckbereich ≥ 8 mm vom Papierrand, nichts ragt über die Seite. */
async function insideSafeArea(page) {
  const bad = await page.evaluate((MM) => {
    const out = [];
    for (const pg of document.querySelectorAll('#print-root .pg')) {
      const o = pg.getBoundingClientRect();
      for (const el of pg.querySelectorAll('.ab')) {
        const r = el.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        const l = (r.left - o.left) / MM;
        const t = (r.top - o.top) / MM;
        const rr = (o.right - r.right) / MM;
        const b = (o.bottom - r.bottom) / MM;
        if (Math.min(l, t, rr, b) < 7.9) out.push(`${el.className}: ${[l, t, rr, b].map((x) => x.toFixed(1)).join('/')}`);
      }
    }
    return out;
  }, MM);
  assert.deepEqual(bad, [], 'Sicherheitsrand 8 mm');
}

for (const [label, ops] of [['mo-mittag', []], ['fr-abend', [['setting', 'weekStart', { day: 4, meal: 'A' }]]]]) {
  test(`F19 Raster ${label}: Eckmarker, Felder 38,0 × 73,75 mm (ganze Breite), eine Seite auch mit Kopf-/Fusszeilen`, async () => {
    const app = await openApp(V.V2);
    const { page } = app;
    await app.goto();
    await seedState(page, ops);
    await nav(page, 'Drucken');
    await page.getByRole('radio', { name: 'Wochenraster' }).click();
    await btn(page, 'Drucken').click();
    await page.waitForFunction(() => window.__printCount === 1);
    await page.emulateMedia({ media: 'print' });
    const g = await page.evaluate(() => {
      const pg = document.querySelector('#print-root .pg');
      const o = pg.getBoundingClientRect();
      const rel = (el) => {
        const r = el.getBoundingClientRect();
        return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height, id: el.dataset.marker, slot: el.dataset.slot };
      };
      return { markers: [...pg.querySelectorAll('.mkbox')].map(rel), cells: [...pg.querySelectorAll('.r-cell')].map(rel) };
    });
    await page.emulateMedia({ media: 'screen' });
    assert.deepEqual(g.markers.map((m) => Number(m.id)), [244, 245, 246, 247]);
    g.markers.forEach((m, i) => {
      near((m.x + m.w / 2) / MM, RASTER.corners[i].x, 0.2, 'Marker x');
      near((m.y + m.h / 2) / MM, RASTER.corners[i].y, 0.2, 'Marker y');
      near(m.w / MM, 16, 0.2, 'Marker 16 mm');
    });
    for (const c of g.cells) {
      near(c.w / MM, RASTER.colW - RASTER.gap, 0.2, 'Feldbreite'); // 38,0 mm
      near(c.h / MM, RASTER.rowH, 0.2, 'Feldhöhe'); // 73,75 mm
      assert.ok(c.w / MM >= 37.9);
    }
    await insideSafeArea(page);
    await onePage(page, 'raster-' + label);
    await app.finish();
  });
}

test('F19 Kärtchen 36,4 × 22 mm, Code 13 mm, Namen ungetrennt ≥ 9 pt, 80 Zeichen gekürzt, eine Seite; Erklärblatt eine Seite', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  await seedState(page, [['dish', 'Hörnli mit Ghackets und Apfelmus nach Grossmutters Rezept aus dem Emmental, extra', 'haupt'], ['setting', 'weekStart', { day: 4, meal: 'A' }]]);
  await nav(page, 'Drucken');
  await page.getByRole('radio', { name: 'Kärtchen' }).click();
  await btn(page, 'Alle auf 1').click();
  await btn(page, 'Drucken').click();
  await page.waitForFunction(() => window.__printCount === 1);
  await page.emulateMedia({ media: 'print' });
  const g = await page.evaluate(() => {
    const out = [];
    for (const c of document.querySelectorAll('#print-root .card')) {
      const r = c.getBoundingClientRect();
      const mk = c.querySelector('.c-mk svg').getBoundingClientRect();
      const n = c.querySelector('.c-name');
      const lines = n ? [...n.querySelectorAll('.l')] : [];
      out.push({
        w: r.width, h: r.height, mk: mk.width,
        pt: n ? parseFloat(getComputedStyle(n).fontSize) * 0.75 : null,
        text: lines.map((l) => l.textContent),
        hyphen: n ? n.classList.contains('hy') : false,
        cut: n ? n.classList.contains('cut') : false,
        over: lines.some((l) => !l.classList.contains('ell') && l.scrollWidth > l.clientWidth + 1), // Zeile ragt nicht hinaus (nowrap)
        ellipsis: lines.some((l) => l.classList.contains('ell') && getComputedStyle(l).textOverflow === 'ellipsis' && l.scrollWidth > l.clientWidth),
        css: n ? getComputedStyle(n).hyphens : '',
      });
    }
    return out;
  });
  await page.emulateMedia({ media: 'screen' });
  assert.equal(g.length, 37);
  for (const c of g) {
    near(c.w / MM, CARD.w, 0.2, 'Kärtchen-Breite');
    near(c.h / MM, CARD.h, 0.2, 'Kärtchen-Höhe');
    near(c.mk / MM, 13, 0.2, 'Code 13 mm');
    assert.equal(c.over, false, c.text.join('|') + ' ragt nicht seitlich hinaus');
  }
  // Iteration 5 (Lesbarkeit): alle Beispielnamen ungetrennt in ≥ 9 pt, keine automatische Trennung
  const named = g.filter((c) => c.pt);
  const sample = named.filter((c) => !c.cut);
  assert.equal(sample.length, 36);
  for (const c of sample) {
    assert.ok(c.pt >= 8.99 && !c.hyphen && c.text.length <= 3, c.text.join('|') + ' ' + c.pt);
    assert.ok(!c.text.some((l) => /-$/.test(l) && !/^(Linsen-|Joghurt)/.test(l)), 'keine Trennung: ' + c.text.join('|'));
  }
  for (const n of ['Älplermagronen', 'Gschwellti mit Käse', 'Chili sin Carne', 'Gemüsecurry', 'Tomatensuppe', 'Resteessen', 'Ofenpoulet', 'Gemischter Salat']) {
    assert.ok(sample.some((c) => c.text.join(' ') === n), n + ' ganz');
  }
  assert.ok(sample.filter((c) => c.pt >= 10).length >= 30, 'meist ≥ 10 pt');
  const longest = named.find((c) => c.cut);
  assert.ok(longest && longest.pt >= 7.99 && longest.text.length === 4 && longest.ellipsis, '80 Zeichen sauber gekürzt (4 Zeilen, «…»)');
  assert.ok(named.every((c) => c.css === 'manual'), 'hyphens: manual');
  await insideSafeArea(page);
  await onePage(page, 'kaertchen');
  await page.getByRole('radio', { name: 'Wochenraster' }).click();
  await btn(page, 'Erklärblatt drucken (A4 quer)').click();
  await page.waitForFunction(() => window.__printCount === 2);
  assert.ok((await page.locator('#print-root').textContent()).includes('Bis zu 3 Kärtchen'));
  await insideSafeArea(page);
  await onePage(page, 'erklaerblatt');
  await app.finish();
});

test('F19 altes Raster (Eck-Nummern 240–243): «Dieses Raster ist veraltet – bitte neu drucken» mit Weg zum Drucken', async () => {
  const app = await openApp(V.V1);
  const { page } = app;
  await app.goto();
  await seedState(page, []);
  await nav(page, 'Scannen');
  await chooseFile(page, 'Aus Fotos wählen', fixture('alt-raster-it4.jpg'));
  await page.getByRole('alert').getByText('Dieses Raster ist veraltet – bitte neu drucken').waitFor({ timeout: 20000 });
  await page.getByRole('link', { name: 'Neues Raster drucken' }).click();
  await page.waitForSelector('body[data-view="drucken"]');
  assert.equal(await page.getByRole('radio', { name: 'Wochenraster' }).isChecked(), true);
  await app.finish();
});
