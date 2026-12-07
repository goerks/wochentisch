// F5 Foto-Import Normalfall (schräg, mit leerem und unbekanntem Kärtchen), NFR-05/07–10
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { ALL, setup, teardown, openApp, btn, dialog, seedState, nav, chooseFile, fixture, weekContent, heading1, stored, screenshot, touchTargets, noHorizontalScroll } from './helpers.mjs';

before(setup);
after(teardown);

const EXPECT = {
  'Montag Mittag': ['Spaghetti Bolognese', 'Gemischter Salat'],
  'Dienstag Abend': ['Tomatensuppe', 'Brot'],
  'Mittwoch Mittag': ['Ofenpoulet', 'Salzkartoffeln', 'Ofengemüse'],
  'Freitag Abend': ['Pizza'],
  'Sonntag Abend': ['Resteessen'],
};

async function scanTo(page, file) {
  await nav(page, 'Scannen');
  const t0 = Date.now();
  await chooseFile(page, 'Aus Fotos wählen', fixture(file));
  await page.waitForSelector('body[data-scan-state="working"], body[data-scan-state="review"]');
  await page.waitForSelector('body[data-scan-state="review"]', { timeout: 15000 });
  return Date.now() - t0;
}

async function reviewWeek(page) {
  return page.getByRole('table', { name: 'Erkannte Woche' }).evaluate((t) => {
    const out = {};
    const cells = [...t.children];
    const days = { Mo: 'Montag', Di: 'Dienstag', Mi: 'Mittwoch', Do: 'Donnerstag', Fr: 'Freitag', Sa: 'Samstag', So: 'Sonntag' };
    for (let i = 3; i < cells.length; i += 3) {
      const d = days[cells[i].textContent.trim().replace('*', '')];
      for (const [j, m] of [[1, 'Mittag'], [2, 'Abend']]) {
        const names = [...cells[i + j].querySelectorAll('.mini > span:not(.qbadge)')].map((s) => s.textContent.trim());
        if (names.length) out[`${d} ${m}`] = names;
      }
    }
    return out;
  });
}

for (const vp of ALL) {
  test(`F5 ${vp.name}`, async () => {
    const app = await openApp(vp);
    const { page } = app;
    await app.goto();
    await seedState(page, [['blanks', 6]]);
    await page.evaluate(() => {
      window.__longTasks = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__longTasks.push(e.duration))).observe({ type: 'longtask', buffered: true });
    });
    const before = await stored(page);

    // 1–3
    const ms = await scanTo(page, 'scan-schraeg.jpg');
    assert.ok(ms < 5000, 'Prüfansicht in ' + ms + ' ms');
    await page.getByRole('heading', { name: 'Erkannten Plan prüfen' }).waitFor();
    const summary = await page.locator('.summary').textContent();
    assert.ok(summary.includes('11 Kärtchen erkannt, davon 2 neu zu benennen'), summary);
    assert.ok(summary.includes('1 Kärtchen ausserhalb der Felder'), summary);
    // T-14: Kärtchen ausserhalb wird im zugänglichen Namen mitgezählt
    await page.getByRole('img', { name: 'Foto mit 4 erkannten Ecken und 12 Kärtchen, davon 1 ausserhalb der Felder' }).waitFor();
    // T-07: Zellen mit ausgeschriebenem Wochentag und eigenem Namen
    await page.getByRole('cell', { name: 'Montag 7. Dez. Mittag', exact: true }).getByText('Montag 7. Dez. Mittag').waitFor();
    assert.equal(await page.getByRole('cell', { name: /^Mo 7/ }).count(), 0);
    const rw = await reviewWeek(page);
    assert.deepEqual(rw, { ...EXPECT, 'Donnerstag Mittag': ['Nr. 36'], 'Samstag Mittag': ['Nr. 200'] });
    const apply = btn(page, 'Übernehmen');
    assert.equal(await apply.getAttribute('aria-disabled'), 'true');
    await page.getByText('Zuerst noch 2 Kärtchen zuordnen oder ignorieren.').waitFor();
    await screenshot(page, `f05-${vp.key}-pruefen`);
    if (vp.key !== 'V2') await noHorizontalScroll(page);
    assert.equal(JSON.stringify(await stored(page)), JSON.stringify(before), 'Prüfansicht ändert nichts');

    // 4 Nr. 36 benennen
    const g36 = page.getByRole('group', { name: 'Kärtchen Nr. 36: Was steht darauf?' });
    await g36.getByRole('textbox', { name: 'Name' }).fill('Kürbissuppe');
    await g36.getByRole('radio', { name: 'Hauptgericht' }).check();
    await g36.getByRole('button', { name: 'Nr. 36 bestätigen' }).click();
    await page.getByText('Nr. 36 → Kürbissuppe').waitFor();

    // 5 Nr. 200 → Lasagne
    const g200 = page.getByRole('group', { name: 'Kärtchen Nr. 200 ist unbekannt' });
    await g200.getByRole('button', { name: 'Bestehendem Gericht zuordnen' }).click();
    const pick = dialog(page, 'Nr. 200 zuordnen');
    await pick.getByRole('searchbox', { name: 'Gericht suchen' }).fill('Lasagne');
    await pick.getByRole('button', { name: 'Lasagne', exact: true }).click();
    await pick.waitFor({ state: 'detached' });
    await page.getByText('Lasagne bekommt Nr. 200. Nr. 12 wird frei.').waitFor();
    assert.equal(await apply.getAttribute('aria-disabled'), null);
    await touchTargets(page, '#main');

    // 6 diese Woche, Ersetzen, Übernehmen
    await page.getByRole('radio', { name: 'Diese Woche' }).click();
    await page.getByRole('radio', { name: 'Ersetzen' }).click();
    await apply.click();
    await page.waitForSelector('body[data-view="woche"]');
    assert.equal(await heading1(page), 'KW 50 · 7.–13. Dez. 2026');
    await page.getByRole('status').getByText('Plan übernommen: 11 Gerichte').waitFor();
    assert.deepEqual(await weekContent(page), { ...EXPECT, 'Donnerstag Mittag': ['Kürbissuppe'], 'Samstag Mittag': ['Lasagne'] });
    let s = await stored(page);
    assert.equal(s.dishes.find((d) => d.name === 'Kürbissuppe').card, 36);
    assert.equal(s.dishes.find((d) => d.name === 'Lasagne').card, 200);
    assert.ok(!s.dishes.some((d) => d.card === 12));
    assert.ok(!s.blanks.includes(36));
    await screenshot(page, `f05-${vp.key}-uebernommen`);

    // 7 Rückgängig
    await btn(page, 'Rückgängig').click();
    s = await stored(page);
    assert.equal(JSON.stringify(s), JSON.stringify(before), 'Datenstand exakt wie vorher');
    assert.deepEqual(await weekContent(page), {});

    // 8 Wiederholen: Nr. 200 als neues Gericht, Ziel nächste Woche
    await scanTo(page, 'scan-schraeg.jpg');
    const g36b = page.getByRole('group', { name: 'Kärtchen Nr. 36: Was steht darauf?' });
    await g36b.getByRole('textbox', { name: 'Name' }).fill('Kürbissuppe');
    const g200b = page.getByRole('group', { name: 'Kärtchen Nr. 200 ist unbekannt' });
    await g200b.getByRole('button', { name: 'Als neues Gericht anlegen' }).click();
    await g200b.getByRole('textbox', { name: 'Name' }).fill('Gemüsestrudel');
    await g200b.getByRole('radio', { name: 'Hauptgericht' }).check();
    await page.getByRole('radio', { name: 'Nächste' }).click();
    await page.getByText('KW 51 · 14.–20. Dez. 2026 · leer').waitFor();
    await btn(page, 'Übernehmen').click();
    await page.waitForSelector('body[data-view="woche"]');
    assert.equal(await heading1(page), 'KW 51 · 14.–20. Dez. 2026');
    assert.deepEqual((await weekContent(page))['Samstag Mittag'], ['Gemüsestrudel']);
    s = await stored(page);
    assert.equal(s.dishes.find((d) => d.name === 'Gemüsestrudel').card, 200);
    await btn(page, 'Wochenaktionen').click();
    await dialog(page, 'Wochenaktionen').getByRole('button', { name: 'Import rückgängig' }).waitFor();
    await page.keyboard.press('Escape');

    // 9 Hochkant mit EXIF 6
    await scanTo(page, 'scan-hochkant-exif.jpg');
    const rw2 = await reviewWeek(page);
    assert.deepEqual(rw2['Montag Mittag'], EXPECT['Montag Mittag']);
    assert.deepEqual(rw2['Mittwoch Mittag'], EXPECT['Mittwoch Mittag']);
    assert.deepEqual(rw2['Sonntag Abend'], EXPECT['Sonntag Abend']);
    const dims = await page.locator('#scan-canvas').evaluate((c) => [c.width, c.height]);
    assert.ok(dims[1] > dims[0], 'hochkant angezeigt');

    const lt = await page.evaluate(() => Math.max(0, ...window.__longTasks));
    assert.ok(lt < 200, 'Long Task ' + lt + ' ms');
    // NFR-10: keine Bilddaten gespeichert
    const ls = await page.evaluate(() => Object.keys(localStorage).join(',') + JSON.stringify(localStorage).length);
    assert.ok(!ls.includes('data:image'));
    await app.finish();
  });
}
