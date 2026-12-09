// Freigabetest Iteration 4 (F17 visuelle Hilfen, Einkauf, Erklärblatt, B-06) mit eigenen Schritten, unabhängig von F17-E2E.
// Teil 1: je Gerät (iPhone 390, iPhone 375, iPad quer, iPad hoch) × hell/dunkel: Wochenbeginn Fr Abend über die UI,
//         Wochengrenze, KW-Knöpfe (echte Touch-Gesten), Wischen, Einkaufshinweis 9.12. und 12.12., Einstellung Einkauf,
//         Regression Montag Mittag. Screenshots → out/freigabe-it4/ (werden als Kontaktbogen angesehen).
// Teil 2: Druck Raster Fr Abend + Erklärblatt (PDF → PNG), B-06 Tipp auf Kärtchen im Vollbild.
// Teil 3: Erkennungs-Gegenprobe: 3 eigene Fotos (Kärtchen im getönten Ende-Feld; schräg; Graustufen) aus den echten PDFs.
// Aufruf: node tests/journey/freigabe-it4.mjs [--nur-scan]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pw, CHROME } from '../e2e/helpers.mjs';
import { startServer } from '../e2e/server.mjs';
import { CORNER_IDS, RASTER } from '../../js/layout.js'; // (Entwicklung, Iteration 5) Druckgeometrie B aus layout.js

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'out', 'freigabe-it4');
fs.mkdirSync(OUT, { recursive: true });
const T9 = new Date('2026-12-09T10:00:00+01:00');
const T12 = new Date('2026-12-12T10:00:00+01:00');
const IOS_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
const IPAD_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';
const DEV = {
  V1: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: IOS_UA },
  V4: { viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IOS_UA },
  V2: { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true, userAgent: IPAD_UA },
  V3: { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, hasTouch: true, userAgent: IPAD_UA },
};
const phone = (k) => k === 'V1' || k === 'V4';

const res = [];
let cur;
const check = (ok, what, detail) => {
  cur.checks.push({ ok: !!ok, what, detail: ok ? undefined : detail });
  if (!ok) console.log(`  FEHLER [${cur.id}] ${what} → ${JSON.stringify(detail)?.slice(0, 300)}`);
};
async function part(page, name, fn) {
  try {
    await fn();
  } catch (e) {
    check(false, name + ' (Ausnahme)', String(e.message || e).split('\n').slice(0, 2).join(' | ').slice(0, 300));
    await page.screenshot({ path: path.join(OUT, `${cur.id}-ausnahme-${name}.png`) }).catch(() => {});
  }
  for (let i = 0; i < 3 && (await page.locator('dialog[open]').count()); i++) await page.keyboard.press('Escape');
}

const server = await startServer({ port: 0, ...(process.env.JOURNEY_APP_ROOT ? { root: path.resolve(process.env.JOURNEY_APP_ROOT) } : {}) });
const browser = await pw.chromium.launch({ executablePath: CHROME, args: ['--disable-features=OverscrollHistoryNavigation'] });

async function open(key, scheme, now, { setup } = {}) {
  const ctx = await browser.newContext({ ...DEV[key], colorScheme: scheme, locale: 'de-CH', timezoneId: 'Europe/Zurich', serviceWorkers: 'block', acceptDownloads: true });
  await ctx.addInitScript(({ ipad }) => {
    if (ipad) Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5, configurable: true });
    window.__printCount = 0;
    window.print = () => window.__printCount++;
  }, { ipad: !phone(key) });
  if (setup) await ctx.addInitScript(setup);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.clock.setFixedTime(now);
  await page.goto(server.url + '/');
  await page.waitForSelector('body[data-view]');
  const go = page.getByRole('button', { name: 'Los geht’s' });
  if (await go.count()) await go.tap();
  await page.waitForTimeout(250);
  const cdp = await ctx.newCDPSession(page);
  const swipe = async (x0, y0, x1, y1) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
    for (let i = 1; i <= 8; i++) {
      await page.waitForTimeout(30);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + ((x1 - x0) * i) / 8, y: y0 + ((y1 - y0) * i) / 8 }] });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(400);
  };
  return { ctx, page, errors, swipe };
}
const nav = (page, n) => page.getByRole('navigation', { name: 'Hauptbereiche' }).getByRole('link', { name: n, exact: true }).tap();
const h1 = async (page) => (await page.locator('h1').first().innerText()).replace(/\s+/g, ' ').trim();
async function setFrAbend(page) {
  await nav(page, 'Mehr');
  await page.getByRole('button', { name: 'Wochenbeginn' }).first().tap();
  const d = page.getByRole('dialog', { name: 'Wochenbeginn' });
  await d.getByRole('radiogroup', { name: 'Wochenbeginn Wochentag' }).getByRole('radio', { name: 'Freitag', exact: true }).tap();
  await d.getByRole('radiogroup', { name: 'Wochenbeginn Mahlzeit' }).getByRole('radio', { name: 'Abend', exact: true }).tap();
  await d.getByRole('button', { name: 'Fertig' }).tap();
  await d.waitFor({ state: 'detached' });
  await nav(page, 'Woche');
  await page.waitForTimeout(250);
}
/** nicht überdeckt, ≥ 44 px, im Bild */
async function tappable(loc) {
  return loc.evaluate((el) => {
    el.scrollIntoView({ block: 'nearest' });
    const r = el.getBoundingClientRect();
    const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { w: Math.round(r.width), h: Math.round(r.height), frei: !!e && (el === e || el.contains(e)) };
  });
}

const onlyScan = process.argv.includes('--nur-scan');
// =============== Teil 1 ===============
if (!onlyScan)
  for (const key of process.argv.slice(2).filter((a) => DEV[a]).length ? process.argv.slice(2).filter((a) => DEV[a]) : ['V1', 'V4', 'V2', 'V3'])
    for (const scheme of ['light', 'dark']) {
      cur = { id: `${key}-${scheme}`, checks: [] };
      res.push(cur);
      console.log('== ' + cur.id);
      const { ctx, page, errors, swipe } = await open(key, scheme, T9);
      const shot = (n) => page.screenshot({ path: path.join(OUT, `${cur.id}-${n}.png`) });
      await part(page, 'Montag-Regression', async () => {
        check((await page.locator('.plan-hint, .ov-half, .wb-cutrow, .grid.wrap, [class*="cut"]').count()) === 0, 'Mo Mittag: keine Wochengrenze/kein Hinweis');
        await nav(page, 'Mehr');
        check((await page.locator('#shop-value').count()) === 0, 'Mo Mittag: keine Zeile «Einkauf»');
        await nav(page, 'Drucken');
        const g = page.getByRole('dialog', { name: 'Anleitung Drucken' });
        await g.waitFor({ timeout: 2500 }).catch(() => {});
        if (await g.count()) await g.getByRole('button', { name: 'Alles klar' }).tap();
        await page.getByRole('radio', { name: 'Wochenraster' }).tap();
        check((await page.getByRole('button', { name: 'Erklärblatt drucken (A4 quer)' }).count()) === 0, 'Mo Mittag: kein Knopf Erklärblatt');
        await nav(page, 'Woche');
      });
      await part(page, 'Wochengrenze', async () => {
        await setFrAbend(page);
        await page.evaluate(() => window.scrollTo(0, 0));
        await shot('woche-fr-abend');
        const main = (await page.locator('#main').innerText()).replace(/\s+/g, ' ');
        check(/KW 51/.test(main) && /noch nicht geplant/.test(main), 'Hinweis «KW 51 … noch nicht geplant»', main.slice(0, 200));
        check(/Einkauf Fr Nachmittag[ ,(]+in 2 Tagen/.test(main), 'Einkauf Fr Nachmittag in 2 Tagen', main.match(/Einkauf[^·]{0,40}/)?.[0]);
        check(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'kein horizontales Scrollen');
        if (phone(key)) {
          const nxt = page.getByRole('button', { name: 'Abend gehört zur nächsten Woche (KW 51) – KW 51 öffnen' });
          const t = await tappable(nxt);
          check(t.frei && t.h >= 44, 'KW-51-Knopf frei und ≥ 44 px', t);
          await nxt.tap();
          await page.waitForTimeout(300);
          check(/^KW 51 · 11\.–18\. Dez\. 2026/.test(await h1(page)), 'KW-Knopf (Touch) → KW 51', await h1(page));
          await page.getByRole('button', { name: 'Vorherige Woche' }).tap();
          await page.waitForTimeout(300);
          // Wischen mit echter Touch-Geste (J-03)
          const b = await page.locator('.ov-table').boundingBox();
          await swipe(b.x + b.width * 0.8, b.y + b.height * 0.5, b.x + b.width * 0.1, b.y + b.height * 0.5 + 4);
          check(/^KW 51/.test(await h1(page)), 'Wischen (Touch) → KW 51 (J-03)', await h1(page));
          await swipe(b.x + b.width * 0.15, b.y + b.height * 0.5, b.x + b.width * 0.85, b.y + b.height * 0.5 + 4);
          check(/^KW 50/.test(await h1(page)), 'Wischen zurück → KW 50', await h1(page));
          await page.getByRole('radio', { name: 'Tage' }).tap();
          await page.waitForTimeout(250);
          await shot('tage-fr-abend');
          const cuts = await page.locator('.wb-cutrow span').allTextContents();
          check(cuts.length === 2, '«Tage»: 2 Schnittzeilen', cuts);
          await page.getByRole('radio', { name: 'Übersicht' }).tap();
        } else {
          const planBtn = page.getByRole('button', { name: 'KW 51 planen' }).filter({ visible: true }).first();
          const t = await tappable(planBtn);
          check(t.frei && t.h >= 44, '«KW 51 planen» frei und ≥ 44 px', t);
          if (key === 'V2') {
            const sc = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
            check(sc <= 1, 'iPad quer: Woche ohne Scrollen', sc);
          }
          await planBtn.tap();
          await page.waitForTimeout(300);
          check(/^KW 51 · 11\.–18\. Dez\. 2026/.test(await h1(page)), '«KW 51 planen» → KW 51', await h1(page));
          check((await page.locator('.plan-hint').count()) === 0, 'in KW 51 kein Hinweis');
          await page.getByRole('button', { name: 'Vorherige Woche' }).tap();
        }
      });
      await part(page, 'Einkauf-Einstellung', async () => {
        await nav(page, 'Mehr');
        await shot('mehr-fr-abend');
        await page.locator('#shop-value').tap();
        const d = page.getByRole('dialog', { name: 'Wochenbeginn' });
        await d.waitFor();
        // J-05: Tipp auf die Beschriftung wählt die Option nicht (Doppeltipp-Schutz verwirft den vom Label weitergeleiteten Klick);
        // darum hier Tipp auf das Eingabeelement selbst, J-05 wird separat geprüft
        const grp = d.getByRole('radiogroup', { name: 'Einkauf für die nächste Woche' });
        const lab = grp.getByText('Anderer Tag …');
        await lab.scrollIntoViewIfNeeded();
        const lb = await lab.boundingBox();
        await page.waitForTimeout(500);
        await page.touchscreen.tap(lb.x + 20, lb.y + lb.height / 2);
        await page.waitForTimeout(300);
        const labelOk = await grp.getByRole('radio', { name: /Anderer Tag/ }).isChecked();
        check(labelOk, 'J-05: Tipp auf die Beschriftung «Anderer Tag …» wählt die Option');
        if (!labelOk) {
          await page.waitForTimeout(600);
          await grp.getByRole('radio', { name: /Anderer Tag/ }).tap();
        }
        await page.waitForTimeout(400);
        // Tipp auf die sichtbare Beschriftung; wählt sie nicht (J-05), Ersatz per Mausklick, damit der Rest prüfbar bleibt
        for (const [g, n] of [['Einkaufstag', 'Donnerstag'], ['Tageszeit', 'Abend']]) {
          const r = d.getByRole('radiogroup', { name: g }).getByRole('radio', { name: n, exact: true });
          const t = d.getByRole('radiogroup', { name: g }).getByText(n, { exact: true });
          await page.waitForTimeout(500);
          if (await t.count()) await t.tap().catch(() => {});
          else await r.tap({ timeout: 2000 }).catch(() => {});
          await page.waitForTimeout(300);
          const ok = await r.isChecked();
          check(ok, `J-05: Tipp auf «${n}» (${g}) wählt die Option`);
          if (!ok) await r.click({ force: true });
        }
        await page.waitForTimeout(200);
        await shot('einkauf-sheet');
        await d.getByRole('button', { name: 'Fertig' }).tap();
        await d.waitFor({ state: 'detached' });
        check((await page.locator('#shop-value').textContent()).trim() === 'Einkauf: Do Abend', 'Zeile «Einkauf: Do Abend»');
        await nav(page, 'Woche');
        await page.waitForTimeout(200);
        check(/Einkauf Do Abend[ ,(]+morgen/.test(await page.locator('#main').innerText()), 'Woche: «Einkauf Do Abend (morgen)»');
      });
      check(errors.length === 0, 'keine Konsolenfehler', errors);
      await ctx.close();
      // 12.12.: aktuelle Planwoche KW 51 (ab Fr 11.12. Abend), Einkauf für KW 52 erst Fr 18.12. → kein Hinweis
      const s = await open(key, scheme, T12);
      await part(s.page, '12.12.', async () => {
        await setFrAbend(s.page);
        check(/^KW 51/.test(await h1(s.page)), '12.12.: aktuelle Woche KW 51', await h1(s.page));
        check((await s.page.locator('.plan-hint').count()) === 0, '12.12.: kein Einkaufshinweis (6 Tage vorher)');
        await s.page.screenshot({ path: path.join(OUT, `${cur.id}-woche-12-12.png`) });
      });
      await s.ctx.close();
    }

// =============== Teil 2 + 3: Druck, Erklärblatt, B-06, Gegenprobe ===============
cur = { id: 'druck-scan', checks: [] };
res.push(cur);
console.log('== Druck/Scan');
{
  const { ctx, page, errors } = await open('V1', 'light', T9);
  await setFrAbend(page);
  const printPdf = async (btnName, file) => {
    const b = await page.evaluate(() => window.__printCount);
    await page.getByRole('button', { name: btnName, exact: true }).first().tap();
    await page.waitForFunction((x) => window.__printCount === x + 1, b);
    await page.emulateMedia({ media: 'print' });
    const geo = await page.evaluate(() => {
      const MM = 96 / 25.4;
      const pages = [...document.querySelectorAll('#print-root .pg')];
      const rel = (el, pg) => {
        const o = pg.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        return { x: (r.left - o.left) / MM, y: (r.top - o.top) / MM, w: r.width / MM, h: r.height / MM };
      };
      return {
        days: pages[0] ? [...pages[0].querySelectorAll('.r-day')].map((d) => d.textContent.trim()) : [],
        cells: pages[0] ? [...pages[0].querySelectorAll('.r-cell[data-slot]')].map((c) => ({ slot: c.dataset.slot, ...rel(c, pages[0]) })) : [],
        cards: pages.flatMap((pg, i) => [...pg.querySelectorAll('.card[data-card]')].map((c) => ({ card: Number(c.dataset.card), page: i, ...rel(c, pg) }))),
        text: document.getElementById('print-root').innerText,
        tint: (() => {
          const e = document.querySelector('#print-root .r-cell.wrap-end');
          return e ? getComputedStyle(e).backgroundColor + ' slot ' + e.dataset.slot : null;
        })(),
      };
    });
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    await page.emulateMedia({ media: 'screen' });
    fs.writeFileSync(path.join(OUT, file), pdf);
    spawnSync('pdftoppm', ['-r', '60', '-png', path.join(OUT, file), path.join(OUT, file.replace('.pdf', ''))]);
    const s = pdf.toString('latin1');
    return { geo, pages: (s.match(/\/Type\s*\/Page(?!s)/g) || []).length, box: (s.match(/\/MediaBox\s*\[([^\]]+)\]/) || [])[1] };
  };
  let raster;
  let sheet;
  await part(page, 'Druck', async () => {
    await nav(page, 'Drucken');
    const g = page.getByRole('dialog', { name: 'Anleitung Drucken' });
    await g.waitFor({ timeout: 2500 }).catch(() => {});
    if (await g.count()) await g.getByRole('button', { name: 'Alles klar' }).tap();
    await page.getByRole('radio', { name: 'Wochenraster' }).tap();
    raster = await printPdf('Drucken', 'raster-fr-abend.pdf');
    check(raster.pages === 1, 'Raster 1 Seite', raster.pages);
    check(Math.abs(parseFloat(raster.box.split(/\s+/)[2]) - 842) < 1, 'Raster A4 quer', raster.box);
    check(/rgb\(235, 235, 235\) slot 0M/.test(raster.geo.tint || ''), 'Ende-Feld 0M getönt #EBEBEB', raster.geo.tint);
    check(/Einkauf für die nächste Woche: Freitag Nachmittag/.test(raster.geo.text), 'Raster nennt Einkauf', raster.geo.text.slice(0, 300));
    check(/So lesen:/.test(raster.geo.text), 'Raster «So lesen:»');
    const guide = await printPdf('Erklärblatt drucken (A4 quer)', 'erklaerblatt.pdf');
    check(guide.pages === 1, 'Erklärblatt 1 Seite', guide.pages);
    // (Entwicklung, Iteration 5) Nachtrag Auftraggeber: Erklärblatt A4 quer (Knopfname «(A4 quer)»)
    check(Math.abs(parseFloat(guide.box.split(/\s+/)[2]) - 842) < 1, 'Erklärblatt A4 quer', guide.box);
    check(/So liest du unseren Wochenplan/.test(guide.geo.text), 'Erklärblatt-Titel');
    await page.getByRole('radio', { name: 'Kärtchen' }).tap();
    sheet = await printPdf('Drucken', 'kaertchen-alle.pdf');
    check(sheet.geo.cards.length >= 30, 'Kärtchen-Bogen (alle Beispielgerichte)', sheet.geo.cards.length);
  });
  // Gegenprobe: 3 Fotos, je 3 Kärtchen im getönten Ende-Feld (Freitag Mittag) + 9 weitere
  const dishes = await page.evaluate(() => JSON.parse(localStorage.getItem('wochentisch:data')).dishes);
  const byNr = Object.fromEntries(dishes.map((d) => [d.card, d.name]));
  const nrs = [...new Set(sheet?.geo.cards.map((c) => c.card) || [])];
  const scenes = [
    { name: 'gegenprobe-1-farbe-22grad', tilt: 22, roll: 8, gray: false, blur: 1.3, seed: 41 },
    { name: 'gegenprobe-2-schraeg-28grad', tilt: 28, roll: -25, gray: false, blur: 1.6, seed: 42 },
    { name: 'gegenprobe-3-graustufen', tilt: 20, roll: 3, gray: true, blur: 1.4, seed: 43 },
  ];
  for (const [i, sc] of scenes.entries()) {
    await part(page, sc.name, async () => {
      const cols = raster.geo.days;
      const endCol = 0; // Freitag-Spalte; Ende-Feld = Mittag (0M), Beginn = Abend (0A)
      check(cols[endCol] === 'Freitag', 'erste Rasterspalte Freitag', cols);
      const pick = (k) => nrs[(i * 12 + k) % nrs.length];
      const slots = ['0M', '0M', '0M', '0A', '1M', '2A', '3M', '3M', '4A', '5M', '6A', '6M'];
      const pos = {};
      const place = slots.map((slot, k) => ({ slot, pos: (pos[slot] = (pos[slot] ?? -1) + 1), card: pick(k) }));
      const spec = {
        raster_pdf: path.join(OUT, 'raster-fr-abend.pdf'),
        cards_pdf: path.join(OUT, 'kaertchen-alle.pdf'),
        out: path.join(OUT, sc.name + '.jpg'),
        cells: Object.fromEntries(raster.geo.cells.map((c) => [c.slot, c])),
        sheet: sheet.geo.cards,
        // (Entwicklung, Iteration 5) Druckvariante B: Eck-Nummern 244–247, Ecken und Kärtchenplätze aus js/layout.js
        corners: RASTER.corners.map((c) => [c.x, c.y]),
        corner_ids: CORNER_IDS,
        slot_top: RASTER.slotTop,
        slot_pitch: RASTER.slotPitch,
        place,
        ...sc,
      };
      fs.writeFileSync(path.join(OUT, sc.name + '.json'), JSON.stringify(spec));
      const p = spawnSync('python3', ['-I', path.join(HERE, 'foto.py'), path.join(OUT, sc.name + '.json')], { encoding: 'utf8' });
      check(p.status === 0, 'foto.py ' + sc.name, p.stderr.slice(-300));
      const rep = JSON.parse(p.stdout.trim().split('\n').at(-1));
      check(rep.ausschnitt_fehler.length === 0 && rep.raster_abweichungen.length === 0, 'Foto-Erzeugung sauber', rep.ausschnitt_fehler);
      // Scannen über die UI
      await nav(page, 'Scannen');
      const g = page.getByRole('dialog', { name: 'Anleitung Scannen' });
      await g.waitFor({ timeout: 2000 }).catch(() => {});
      if (await g.count()) {
        await g.getByRole('button', { name: 'Anleitung schliessen' }).first().tap();
        await g.waitFor({ state: 'detached' });
      }
      await page.waitForTimeout(500);
      const neu = page.getByRole('button', { name: 'Neues Foto' });
      const start = (await neu.count()) ? neu : page.getByRole('button', { name: 'Aus Fotos wählen' });
      const [ch] = await Promise.all([page.waitForEvent('filechooser'), start.tap()]);
      await ch.setFiles(spec.out);
      await page.waitForSelector('body[data-scan-state="review"], body[data-scan-state="error"]', { timeout: 20000 });
      check((await page.evaluate(() => document.body.dataset.scanState)) === 'review', sc.name + ': Prüfansicht');
      const got = await page.getByRole('table', { name: 'Erkannte Woche' }).evaluate((t) => {
        const out = {};
        for (const c of t.querySelectorAll('[role=cell][aria-label]')) {
          const n = [...c.querySelectorAll('.mini > span:not(.qbadge)')].map((s) => s.textContent.trim());
          if (n.length) out[c.getAttribute('aria-label')] = n;
        }
        return out;
      });
      // erwartet: Feldname aus Slot (Spalte 0 = Freitag 11./18. Dez.)
      const lab = (slot) => {
        const d = ['Freitag', 'Samstag', 'Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag'][+slot[0]];
        // Ziel = angezeigte (aktuelle) Planwoche KW 50: Fr 4. Dez. Abend … Fr 11. Dez. Mittag (Ende-Feld)
        const date = slot === '0M' ? 11 : { Freitag: 4, Samstag: 5, Sonntag: 6, Montag: 7, Dienstag: 8, Mittwoch: 9, Donnerstag: 10 }[d];
        return `${d} ${date}. Dez. ${slot[1] === 'M' ? 'Mittag' : 'Abend'}`;
      };
      const want = {};
      for (const p2 of place) (want[lab(p2.slot)] ||= []).push(byNr[p2.card]);
      const sorted = (o) => JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]]));
      check(sorted(got) === sorted(want), sc.name + ': 12 Kärtchen, 3 davon im getönten Ende-Feld Fr 11. Dez. Mittag', { got, want });
      cur.scans = cur.scans || [];
      cur.scans.push({ name: sc.name, ok: sorted(got) === sorted(want), endField: got[lab('0M')] });
      await page.screenshot({ path: path.join(OUT, `scan-${sc.name}.png`) });
    });
  }
  // B-06: Vollbild «Foto», Tipp auf ein Kärtchen → «Nr. n: Name»
  await part(page, 'B-06', async () => {
    await page.getByRole('button', { name: 'Foto ansehen' }).tap();
    const f = page.getByRole('dialog', { name: 'Foto' });
    await f.waitFor();
    const c = f.locator('canvas');
    const pick = f.locator('.photo-pick');
    // Kärtchen-Positionen aus dem Canvas sind nicht zugänglich: Raster absuchen, bis die Live-Region «Nr.» meldet
    const b = await c.boundingBox();
    // Stelle eines Kärtchens suchen (synthetische Klicks, detail 0 → nicht vom Doppeltipp-Schutz betroffen), dann echter Tipp
    const spot = await c.evaluate((cv) => {
      const r = cv.getBoundingClientRect();
      const out = document.querySelector('.photo-pick');
      for (let y = 4; y < r.height; y += 4)
        for (let x = 4; x < r.width; x += 4) {
          cv.dispatchEvent(new MouseEvent('click', { clientX: r.left + x, clientY: r.top + y, bubbles: true, detail: 0 }));
          if (/^Nr\./.test(out.textContent)) return { x: r.left + x + 3, y: r.top + y + 3 };
        }
      return null;
    });
    await page.waitForTimeout(500);
    if (spot) await page.touchscreen.tap(spot.x, spot.y);
    await page.waitForTimeout(300);
    const said = ((await pick.textContent()) || '').trim();
    check(/^Nr\. \d+: .+/.test(said), 'B-06: Tipp auf Kärtchen meldet «Nr. n: Name»', said);
    cur.b06 = said;
    await page.screenshot({ path: path.join(OUT, 'b06-foto-tipp.png') });
  });
  check(errors.length === 0, 'keine Konsolenfehler', errors);
  await ctx.close();
}
await browser.close();
await server.close();
fs.writeFileSync(path.join(OUT, 'ergebnis.json'), JSON.stringify(res, null, 1));
let bad = 0;
for (const r of res) {
  const f = r.checks.filter((c) => !c.ok);
  bad += f.length;
  console.log(`${f.length ? 'FEHLER' : 'OK    '} ${r.id}: ${r.checks.length - f.length}/${r.checks.length}`);
}
process.exit(bad ? 1 : 0);
