// F9b Update-Pfad des Service Workers (R-02, NFR-12, US-34 AK2): Hinweis statt stillem Wechsel, genau ein Neuladen,
// danach nur der neue Cache, Daten unverändert. Die Seite wird wie beim Deploy mit tests/tools/build-site.mjs gebaut.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { V, setup, teardown, openApp, seedState, btn } from './helpers.mjs';
import { startServer } from './server.mjs';
import { buildSite, contentHash } from '../tools/build-site.mjs';

before(setup);
after(teardown);

test('R-03 BUILD = Inhalts-Hash: gleicher Inhalt → gleicher BUILD, geänderte Datei → neuer BUILD', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wt-site-'));
  try {
    const a = buildSite(path.join(dir, 'a'));
    const b = buildSite(path.join(dir, 'b'));
    assert.match(a, /^[0-9a-f]{10}$/);
    assert.equal(a, b);
    fs.appendFileSync(path.join(dir, 'b', 'css', 'app.css'), '\n/* geändert */\n');
    fs.writeFileSync(path.join(dir, 'b', 'sw.js'), fs.readFileSync(path.join(dir, 'b', 'sw.js'), 'utf8').replace(`const BUILD = '${b}';`, "const BUILD = 'dev';"));
    fs.rmSync(path.join(dir, 'b', '.nojekyll'));
    assert.notEqual(contentHash(path.join(dir, 'b')), a);
    for (const bad of ['tests', 'docs', 'package.json']) assert.equal(fs.existsSync(path.join(dir, 'a', bad)), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('F9b Update: Hinweis, kein stiller Wechsel, «Neu laden» → genau ein Reload, neuer Cache, Daten unverändert', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wt-upd-'));
  const site = path.join(dir, 'site');
  buildSite(site, 'v1');
  const srv = await startServer({ port: 0, root: site });
  try {
    const app = await openApp(V.V1, { sw: 'allow' });
    const { page } = app;
    let loads = 0;
    page.on('load', () => loads++);
    await page.goto(srv.url + '/');
    await page.waitForSelector('body[data-view]');
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await seedState(page, [['add', '2026-12-09', 'M', 'Pizza']]);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    assert.deepEqual(await page.evaluate(() => caches.keys()), ['wochentisch-1.0.0-v1']);
    const data = await page.evaluate(() => localStorage.getItem('wochentisch:data'));

    // neue Version ausliefern: anderer BUILD und eine geänderte Datei
    buildSite(site, 'v2');
    fs.appendFileSync(path.join(site, 'css', 'tokens.css'), '\n/* Version v2 */\n');
    const before = loads;
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
    await page.getByRole('status').filter({ hasText: 'Neue Version verfügbar.' }).waitFor({ timeout: 20000 });

    // kein stiller Wechsel
    await page.waitForTimeout(3000);
    assert.equal(loads, before, 'ohne Klick kein Neuladen');
    assert.equal(await page.evaluate(() => fetch('./css/tokens.css').then((r) => r.text()).then((t) => t.includes('Version v2'))), false, 'alte Version bleibt aktiv');

    await Promise.all([page.waitForEvent('load', { timeout: 20000 }), btn(page, 'Neu laden').click()]);
    await page.waitForSelector('body[data-view]');
    await page.waitForFunction(() => caches.keys().then((k) => k.length === 1 && k[0].endsWith('-v2')));
    await page.waitForTimeout(1500);
    assert.equal(loads, before + 1, 'genau ein Neuladen');
    assert.deepEqual(await page.evaluate(() => caches.keys()), ['wochentisch-1.0.0-v2']);
    assert.equal(await page.evaluate(() => fetch('./css/tokens.css').then((r) => r.text()).then((t) => t.includes('Version v2'))), true, 'neue Datei aus dem Cache');
    assert.equal(await page.evaluate(() => localStorage.getItem('wochentisch:data')), data, 'Daten byte-gleich');
    assert.equal(await page.getByRole('status').filter({ hasText: 'Neue Version verfügbar.' }).count(), 0);
    // Requests an den Update-Server (eigene Origin dieses Tests) sind keine fremden Requests
    app.foreign.splice(0, app.foreign.length, ...app.foreign.filter((u) => !u.startsWith(srv.url)));
    await app.finish();
  } finally {
    await srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
