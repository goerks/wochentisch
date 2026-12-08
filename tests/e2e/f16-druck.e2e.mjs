// F16 Drucken robust (E-D51): afterprint zu früh, print() synchron im Klick, Ausweg ohne Druckdialog.
// Läuft auch mit BROWSER=webkit (CI webkit-smoke); die PDF-Prüfung nur in Chromium (page.pdf).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { V, BROWSER, setup, teardown, openApp, btn, dialog, seedState, nav } from './helpers.mjs';

before(setup);
after(teardown);

const PREFS = { welcomeDone: true, installHintUntil: '2099-01-01', guidePrintSeen: true, guideScanSeen: true };

async function openPrint(vp, kind = 'Wochenraster') {
  const app = await openApp(vp);
  const { page } = app;
  await app.goto();
  await seedState(page, [['template', 'Beispielwoche', '2026-12-07']], PREFS);
  await nav(page, 'Drucken');
  await page.getByRole('radio', { name: kind }).click();
  return app;
}

/** Druck-Stub ersetzen: zeichnet Aktivierung und «synchron» auf; dialog=false: kein beforeprint (Dialog blockiert). */
async function stubPrint(page, { dialog: withDialog = true } = {}) {
  await page.evaluate((withDialog) => {
    window.__calls = [];
    window.print = () => {
      window.__calls.push({ active: navigator.userActivation ? navigator.userActivation.isActive : null, microtaskRan: window.__mt === true, pages: document.querySelectorAll('#print-root .pg').length });
      if (withDialog) window.dispatchEvent(new Event('beforeprint'));
      window.dispatchEvent(new Event('afterprint')); // iOS-Safari/Firefox: sofort
    };
  }, withDialog);
}

test('E-D51 afterprint direkt nach print(): Inhalt bleibt, PDF korrekt; print() synchron im Klick', async () => {
  const app = await openPrint(V.V2);
  const { page } = app;
  await stubPrint(page);
  // echter Klick: Nutzeraktivierung beim Aufruf aktiv
  await btn(page, 'Drucken').click();
  await page.waitForFunction(() => window.__calls.length === 1);
  let c = await page.evaluate(() => window.__calls[0]);
  if (c.active !== null) assert.equal(c.active, true, 'Nutzeraktivierung beim Aufruf von print()');
  assert.equal(c.pages, 1, 'Seite vor print() geschrieben');
  // synthetischer Klick in einem Skript: ein vorher eingereihter Microtask liefe vor jedem await – print() muss vorher kommen
  await page.evaluate(() => {
    window.__mt = false;
    queueMicrotask(() => (window.__mt = true));
    document.querySelector('[data-action="print"]').click();
  });
  c = await page.evaluate(() => window.__calls[1]);
  assert.ok(c, 'print() noch im Klick aufgerufen (nicht erst nach rAF)');
  assert.equal(c.microtaskRan, false, 'kein Microtask zwischen Klick und print()');
  // afterprint kam schon – der Druckbereich ist weiter da
  await page.waitForTimeout(100);
  assert.equal(await page.locator('#print-root .pg').count(), 1, 'Druckbereich nach afterprint erhalten');
  if (BROWSER === 'chromium') {
    await page.emulateMedia({ media: 'print' });
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    const s = pdf.toString('latin1');
    assert.equal((s.match(/\/Type\s*\/Page(?!s)/g) || []).length, 1, 'PDF: eine Seite');
    const mb = s.match(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/);
    assert.ok(Math.abs(((Number(mb[3]) - Number(mb[1])) / 72) * 25.4 - 297) < 0.5, 'A4 quer');
    await page.emulateMedia({ media: 'screen' });
  }
  // nach 1,5 s kein Ausweg, weil der Dialog sich gemeldet hat
  await page.waitForTimeout(1700);
  assert.equal(await dialog(page, 'Drucken hat nicht geklappt?').count(), 0);
  await app.finish();
});

test('E-D51 ohne Druckdialog: Ausweg «Drucken hat nicht geklappt?», Druckansicht mit allen Seiten, Link für Safari', async () => {
  const app = await openPrint(V.V1, 'Kärtchen');
  const { page } = app;
  await stubPrint(page, { dialog: false });
  await btn(page, 'Drucken').click();
  const help = dialog(page, 'Drucken hat nicht geklappt?');
  await help.waitFor({ timeout: 4000 });
  const link = help.getByRole('link');
  assert.match(await link.getAttribute('href'), /#\/drucken/);
  assert.ok((await help.textContent()).includes('Teilen'));
  await help.getByRole('button', { name: 'Link kopieren' }).waitFor();
  await help.getByRole('button', { name: 'Druckansicht öffnen' }).click();
  const view = dialog(page, 'Druckansicht');
  await view.waitFor();
  const pages = await page.locator('#print-root .pg').count();
  assert.ok(pages >= 1);
  assert.equal(await view.locator('.pvw-page .pg').count(), pages, 'alle Seiten in der Druckansicht');
  const fit = await view.locator('.pvw-page').first().evaluate((el) => ({ w: el.getBoundingClientRect().width, vw: window.innerWidth }));
  assert.ok(fit.w <= fit.vw && fit.w > fit.vw * 0.8, 'Seite bildschirmbreit skaliert: ' + JSON.stringify(fit));
  // Nochmals drucken: wieder kein Dialog → Hinweis in der Druckansicht, kein zweiter Ausweg-Dialog
  await view.getByRole('button', { name: 'Nochmals drucken' }).click();
  await view.getByRole('alert').waitFor({ timeout: 4000 });
  assert.equal(await help.count(), 0);
  assert.equal(await page.evaluate(() => window.__calls.length), 2);
  await view.getByRole('button', { name: 'Schliessen' }).click();
  // auch ohne Fehlversuch erreichbar
  await btn(page, 'Probleme beim Ausdruck?').click();
  await help.waitFor();
  await app.finish();
});
