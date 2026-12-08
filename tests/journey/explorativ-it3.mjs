// Explorative Prüfung der Neuerungen aus Iteration 3 (design.md § 12, E-D40 … E-D48) mit den Vorgaben der App:
// Sheets mit Grabber/Wischen, Suche ohne Umlaute, Vorschläge, Doppeltipp in der Auswahl, «Woche wählen»,
// Wischen auf der Übersicht, Prüfansicht (Foto-Zoom, «Ändern», feste Leiste), Toast-Positionen,
// Installationshinweis im Seitenfluss, Nachtest J-01/J-02.
// Geräte: iPhone 390×844, iPhone 375×667, iPad quer 1180×820, iPad hoch 820×1180.
// Aufruf: node tests/journey/explorativ-it3.mjs [V1 V4 V2 V3]   (JOURNEY_APP_ROOT wie journey.mjs)
// Ausgabe: tests/journey/out/explorativ/ (ergebnis.json, Screenshots).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pw, CHROME, FIXTURES } from '../e2e/helpers.mjs';
import { startServer } from '../e2e/server.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'out', 'explorativ');
fs.mkdirSync(OUT, { recursive: true });
const NOW = new Date('2026-12-09T10:00:00+01:00');
const IOS_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
const IPAD_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';
const DEV = {
  V1: { name: 'iPhone 390×844', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: IOS_UA, phone: true },
  V4: { name: 'iPhone SE 375×667', viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IOS_UA, phone: true },
  V2: { name: 'iPad quer 1180×820', viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true, userAgent: IPAD_UA },
  V3: { name: 'iPad hoch 820×1180', viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, hasTouch: true, userAgent: IPAD_UA },
};

const results = [];
let cur;
const check = (ok, what, detail) => {
  cur.checks.push({ ok: !!ok, what, detail: ok ? undefined : detail });
  if (!ok) console.log(`  FEHLER [${cur.dev}] ${what} → ${JSON.stringify(detail)?.slice(0, 300)}`);
  return !!ok;
};
const note = (s) => cur.notes.push(s);
let curPage = null;
async function part(name, fn) {
  try {
    await fn();
  } catch (e) {
    check(false, name + ' (Ausnahme)', String(e.message || e).split('\n').slice(0, 3).join(' | ').slice(0, 400));
    await curPage?.screenshot({ path: path.join(OUT, `${cur.dev}-ausnahme-${name}.png`) }).catch(() => {});
  }
  // nach jedem Teil: offene Dialoge schliessen, zurück zur Woche (unabhängige Teile)
  if (curPage) {
    for (let i = 0; i < 3 && (await curPage.locator('dialog[open]').count()); i++) await curPage.keyboard.press('Escape');
  }
}

const appRoot = process.env.JOURNEY_APP_ROOT ? path.resolve(process.env.JOURNEY_APP_ROOT) : undefined;
const server = await startServer({ port: 0, ...(appRoot ? { root: appRoot } : {}) });
// Chrome-eigene Wisch-Navigation (Verlauf zurück/vor) abschalten, sonst verlässt ein horizontales Wischen die Seite
const browser = await pw.chromium.launch({ executablePath: CHROME, args: ['--disable-features=OverscrollHistoryNavigation'] });
const keys = process.argv.slice(2).filter((a) => DEV[a]);

for (const key of keys.length ? keys : ['V1', 'V4', 'V2', 'V3']) {
  const dev = DEV[key];
  cur = { dev: key, name: dev.name, checks: [], notes: [] };
  results.push(cur);
  console.log('== ' + dev.name);
  const ctx = await browser.newContext({ ...dev, phone: undefined, name: undefined, locale: 'de-CH', timezoneId: 'Europe/Zurich', serviceWorkers: 'block', acceptDownloads: true });
  if (!dev.phone) await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5, configurable: true }));
  const page = await ctx.newPage();
  curPage = page;
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.clock.setFixedTime(NOW);
  const cdp = await ctx.newCDPSession(page);
  const shot = (n) => page.screenshot({ path: path.join(OUT, `${key}-${n}.png`) });
  const B = (n, sc = page) => sc.getByRole('button', { name: n, exact: true });
  const swipe = async (x0, y0, x1, y1, ms = 250) => {
    const steps = 8;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
    for (let i = 1; i <= steps; i++) {
      await page.waitForTimeout(ms / steps);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + ((x1 - x0) * i) / steps, y: y0 + ((y1 - y0) * i) / steps }] });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(400);
  };
  const vh = dev.viewport.height;

  await page.goto(server.url + '/');
  await page.waitForSelector('body[data-view]');
  await B('Los geht’s').tap();
  await page.waitForTimeout(300);

  // ---------- Installationshinweis im Seitenfluss (J-02) ----------
  await part('Installationshinweis', async () => {
    const hint = page.getByRole('region', { name: 'Installationshinweis' });
    const has = await hint.count();
    note(`Installationshinweis sichtbar: ${has ? 'ja' : 'nein'}`);
    if (has) {
      const covered = await page.evaluate(() => {
        const h = document.querySelector('[aria-label="Installationshinweis"]').getBoundingClientRect();
        const bad = [];
        for (const el of document.querySelectorAll('#main button, #main a, nav a')) {
          el.scrollIntoView({ block: 'nearest' });
          const r = el.getBoundingClientRect();
          if (!r.width) continue;
          const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          if (e && !el.contains(e) && !e.contains(el) && e.closest('[aria-label="Installationshinweis"]')) bad.push(el.getAttribute('aria-label') || el.textContent.trim().slice(0, 30));
        }
        window.scrollTo(0, 0);
        return { bad, hintBottom: h.bottom };
      });
      check(covered.bad.length === 0, 'J-02: Installationshinweis verdeckt kein Bedienelement (alle Ziele nach Scrollen frei)', covered.bad.slice(0, 5));
    }
  });

  // ---------- Woche: Ansicht, Übersicht, Wischen, Woche wählen ----------
  await part('Woche', async () => {
    const view = page.getByRole('radiogroup', { name: 'Ansicht' });
    if (dev.phone) {
      check((await view.getByRole('radio', { name: 'Übersicht' }).isChecked()) === true, 'iPhone: Vorgabe «Übersicht»');
      const tbl = page.getByRole('table', { name: /^Übersicht KW 50/ });
      const box = await tbl.boundingBox();
      check(box && box.y + box.height <= vh - 60, 'iPhone: ganze Woche ohne Scrollen sichtbar (über der Tab-Leiste)', box && { unten: Math.round(box.y + box.height), vh });
      // Wischen links → nächste Woche, rechts → zurück
      // echte Touch-Geste (CDP), nicht synthetische PointerEvents wie F15: zeigt, ob der Browser die Geste als Schwenken übernimmt
      await page.evaluate(() => { window.__pe = []; for (const t of ['pointerdown', 'pointerup', 'pointercancel']) document.addEventListener(t, () => window.__pe.push(t), true); });
      await swipe(box.x + box.width * 0.8, box.y + 200, box.x + box.width * 0.1, box.y + 205, 300);
      const h1 = (await page.locator('h1').innerText()).replace(/\s+/g, ' ');
      const pe = await page.evaluate(() => window.__pe.join(','));
      const ta = await page.locator('.ov-wrap').evaluate((e) => getComputedStyle(e).touchAction);
      check(/KW 51/.test(h1), 'Wischen nach links (echte Touch-Geste) → KW 51', { h1, ereignisse: pe, touchAction: ta });
      if (/KW 51/.test(h1)) {
        await swipe(box.x + box.width * 0.1, box.y + 200, box.x + box.width * 0.8, box.y + 205, 300);
        check(/KW 50/.test((await page.locator('h1').innerText()).replace(/\s+/g, ' ')), 'Wischen nach rechts → KW 50');
      }
      // senkrechtes Scrollen darf die Woche nicht wechseln
      await swipe(box.x + box.width * 0.5, box.y + 300, box.x + box.width * 0.5 + 20, box.y + 100, 300);
      check(/KW 50/.test((await page.locator('h1').innerText()).replace(/\s+/g, ' ')), 'senkrechtes Wischen wechselt die Woche nicht');
    } else {
      check(!(await view.count()) || key === 'V3', 'iPad quer: kein Umschalter «Ansicht» im Raster', await view.count());
      if (key === 'V3') check((await view.getByRole('radio', { name: 'Tage' }).isChecked()) === true, 'iPad hoch: Vorgabe «Tage»');
    }
    // Woche wählen über den Titel
    await page.locator('h1 button').tap();
    const j = page.getByRole('dialog', { name: 'Woche wählen' });
    await j.waitFor();
    await shot('woche-waehlen');
    await j.locator('input[type=date]').fill('2027-01-01');
    await B('Zur Woche', j).tap();
    await j.waitFor({ state: 'detached' });
    const h = (await page.locator('h1').innerText()).replace(/\s+/g, ' ');
    check(/KW 53 · 28\. Dez\.\s*–\s*3\. Jan\. 2027/.test(h), '«Woche wählen» 1.1.2027 → KW 53 · 28. Dez.–3. Jan. 2027', h);
    await B('Heute').tap();
    check(/KW 50/.test((await page.locator('h1').innerText()).replace(/\s+/g, ' ')), '«Heute» zurück zu KW 50');
  });

  // ---------- Auswahl: Fokus, Suche, Umlaute, Enter, Doppeltipp, Grabber ----------
  await part('Auswahl', async () => {
    await B('Hinzufügen: Montag Mittag').tap();
    const d = page.getByRole('dialog', { name: 'Montag Mittag' });
    await d.waitFor();
    const sb = d.getByRole('searchbox', { name: 'Gericht suchen' });
    check(await sb.evaluate((e) => document.activeElement === e), 'Suche hat beim Öffnen den Fokus');
    const hits = async (q) => {
      await sb.fill(q);
      await page.waitForTimeout(120);
      return d.locator('button.row, [data-action="pick"]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || e.textContent.trim()));
    };
    const cases = [
      ['alpler', 'Älplermagronen'],
      ['aelpler', 'Älplermagronen'],
      ['ÄLPL', 'Älplermagronen'],
      ['rueb', 'Rüebli'],
      ['rüebli', 'Rüebli'],
      ['muesli', 'Birchermüesli'],
      ['kase', 'Brot & Käse'],
      ['gschwellti', 'Gschwellti mit Käse'],
    ];
    for (const [q, want] of cases) {
      const r = await hits(q);
      check(r[0] === want || r.includes(want), `Suche «${q}» findet «${want}»`, r.slice(0, 5));
    }
    const sal = await hits('sal');
    const iSz = sal.indexOf('Salzkartoffeln');
    const iGs = sal.indexOf('Gemischter Salat');
    check(iSz === 0 && iGs > iSz, 'Rang: «sal» → Salzkartoffeln (Anfang) vor Gemischter Salat (Wortanfang)', sal.slice(0, 6));
    const pills = await d.getByRole('group', { name: 'Kategorie filtern' }).count();
    check(pills === 0 || !(await d.getByRole('group', { name: 'Kategorie filtern' }).isVisible()), 'Filter-Pillen beim Tippen ausgeblendet', pills);
    await shot('suche-sal');
    // Enter bei genau einem Treffer
    await sb.fill('omelet');
    await sb.press('Enter');
    await page.waitForTimeout(250);
    check((await d.getByRole('list', { name: 'Im Feld' }).innerText()).includes('Omelette'), 'Enter bei genau einem Treffer fügt hinzu');
    check((await sb.inputValue()) === '' && (await sb.evaluate((e) => document.activeElement === e)), 'Suche nach Auswahl leer und fokussiert');
    // Doppeltipp auf dieselbe Zeile (< 400 ms) → einmal; getrennte Tipps → zweimal
    await sb.fill('pizza');
    await page.waitForTimeout(120);
    const row = d.getByRole('button', { name: 'Pizza', exact: true }).first();
    const bb = await row.boundingBox();
    // echter Doppeltipp: zweimal dieselbe Bildschirmstelle (die Liste kann sich nach dem ersten Tipp verschieben)
    await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
    await page.waitForTimeout(120);
    await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
    await page.waitForTimeout(500);
    const stillOpen = (await d.count()) === 1;
    check(stillOpen, 'Auswahl bleibt nach Doppeltipp offen');
    if (!stillOpen) {
      await shot('doppeltipp-geschlossen');
      await B('Hinzufügen: Montag Mittag').tap().catch(() => B('Montag Mittag bearbeiten').tap());
      await d.waitFor();
    }
    const field1 = (await d.getByRole('list', { name: 'Im Feld' }).innerText()).match(/Pizza/g) || [];
    check(field1.length === 1, 'Doppeltipp (120 ms) fügt Pizza nur einmal hinzu (E-D41)', field1.length);
    await sb.fill('pizza');
    await page.waitForTimeout(700);
    await d.getByRole('button', { name: 'Pizza', exact: true }).first().tap();
    await page.waitForTimeout(250);
    const field2 = (await d.getByRole('list', { name: 'Im Feld' }).innerText()).match(/Pizza/g) || [];
    check(field2.length === 2, 'getrennter Tipp fügt Pizza ein zweites Mal hinzu (US-03 AK4)', field2.length);
    // Entfernen im Feld + Toast
    await d.getByRole('button', { name: 'Pizza entfernen' }).first().tap();
    await page.waitForTimeout(250);
    check(((await d.getByRole('list', { name: 'Im Feld' }).innerText()).match(/Pizza/g) || []).length === 1, '«Pizza entfernen» im Feld entfernt eine Pizza');
    // 375×667: Platz für Trefferzeilen mit Tastatur (Tastatur iOS ≈ 291 px + Leiste 44 px angenommen)
    if (key === 'V4') {
      await sb.fill('e');
      await page.waitForTimeout(150);
      const tops = await d.locator('button.row').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().bottom));
      // iOS-Tastatur auf 375×667: 216 pt + Vorschlagsleiste 44 pt = 260 pt (ohne Vorschläge 216)
      const visible = tops.filter((b) => b <= 667 - 260).length;
      note(`375×667 mit Tastatur (260 px): ${visible} Trefferzeilen ganz sichtbar, Zeilen-Unterkanten ${tops.slice(0, 6).map(Math.round).join('/')}`);
      check(visible >= 4, '375×667: mindestens 4 Trefferzeilen über der Tastatur (§ 12.3, Annahme Tastatur 260 px)', { sichtbar: visible });
      await shot('auswahl-375-suche');
      await sb.fill('');
    }
    // Grabber / Wischen (nur iPhone-Sheets)
    if (dev.phone) {
      const g = d.locator('.grabber');
      check((await g.count()) === 1, 'Sheet hat einen Grabber');
      const gb = await g.boundingBox();
      await swipe(gb.x + gb.width / 2, gb.y + 10, gb.x + gb.width / 2, gb.y + 40, 400); // 30 px langsam → federt zurück
      check((await d.count()) === 1, 'kurzes, langsames Wischen (30 px) schliesst nicht');
      await swipe(gb.x + gb.width / 2, gb.y + 10, gb.x + gb.width / 2, gb.y + 160, 300); // 150 px → schliesst
      await page.waitForTimeout(300);
      check((await d.count()) === 0, 'Wischen nach unten (150 px) schliesst die Auswahl wie «Fertig»');
    } else {
      const box = await d.boundingBox();
      check(box && box.width <= 340, 'iPad: Auswahl als Popover (≤ 340 px breit)', box);
      await shot('popover');
      await B('Fertig', d).tap();
      await d.waitFor({ state: 'detached' });
    }
    const st = await page.evaluate(() => JSON.parse(localStorage.getItem('wochentisch:data')).meals['2026-12-07']?.M?.length || 0);
    check(st === 2, 'Montag Mittag gespeichert: Omelette, Pizza', st);
  });

  // ---------- Vorschläge (Historie) ----------
  await part('Vorschläge', async () => {
    await B('Nächste Woche').tap();
    await B('Hinzufügen: Montag Mittag').tap();
    const d = page.getByRole('dialog', { name: 'Montag Mittag' });
    await d.waitFor();
    const t = (await d.innerText()).replace(/\s+/g, ' ');
    check(/Vorschläge/i.test(t) && /Omelette/.test(t) && /letzten Mo(ntag)? Mittag/.test(t), 'Vorschläge zeigen Omelette «letzten Mo Mittag»', t.slice(0, 300));
    await shot('vorschlaege');
    await B('Fertig', d).tap();
    await d.waitFor({ state: 'detached' });
    await B('Heute').tap();
  });

  // ---------- Kalender-Dialog ----------
  await part('Kalender-Dialog', async () => {
    const btn = page.locator('#main, header, .app > *').getByRole('button', { name: 'In Kalender exportieren', exact: true }).filter({ visible: true }).first();
    if (await btn.count()) await btn.tap();
    else {
      // iPad hoch («Tage»): kein eigener Knopf, Weg über «Aktionen»
      note('Export ohne eigenen Knopf – nur über «Aktionen» (Ansicht «Tage»)');
      await page.getByRole('button', { name: 'Wochenaktionen', exact: true }).tap();
      await page.getByRole('dialog', { name: 'Wochenaktionen' }).getByRole('button', { name: 'In Kalender exportieren', exact: true }).tap();
    }
    const c = page.getByRole('dialog', { name: 'In den Familienkalender' });
    await c.waitFor();
    const t = (await c.innerText()).replace(/\s+/g, ' ');
    check(/1 Termin\b/.test(t), 'Dialog nennt «1 Termin»', t.slice(0, 120));
    for (const w of ['Kalenderdatei teilen', 'Alle hinzufügen', 'Familienkalender', 'In Dateien sichern', 'Woche schon einmal übernommen']) check(t.includes(w), `Dialog enthält «${w}»`);
    const ov = await c.evaluate((el) => el.scrollHeight <= el.clientHeight + 2 || getComputedStyle(el).overflowY !== 'visible');
    check(ov, 'Kalender-Dialog passt oder scrollt in sich');
    await shot('familienkalender');
    const kbtn = c.getByRole('button', { name: 'Kalenderdatei teilen' });
    const kb = await kbtn.boundingBox();
    check(kb && kb.y + kb.height <= vh, '«Kalenderdatei teilen» ohne Scrollen sichtbar', kb && { unten: Math.round(kb.y + kb.height), vh });
    await kbtn.scrollIntoViewIfNeeded();
    const [dl] = await Promise.all([page.waitForEvent('download'), kbtn.tap()]);
    check(dl.suggestedFilename() === 'wochentisch-KW50-2026.ics', 'Download nach «Kalenderdatei teilen»', dl.suggestedFilename());
    const toast = page.locator('.toast').first();
    await toast.waitFor();
    const tt = await toast.innerText();
    check(/Familienkalender/.test(tt), 'U-13: Meldung nennt den Familienkalender', tt);
  });

  // ---------- Toasts: Position und Bereichswechsel ----------
  await part('Toasts', async () => {
    await page.waitForTimeout(6500);
    // Eintrag entfernen → Toast «Entfernt» – überdeckt er Tab-Leiste oder Installationshinweis?
    if (dev.phone) {
      await B('Montag Mittag bearbeiten').tap();
      const d = page.getByRole('dialog', { name: 'Montag Mittag' });
      await d.getByRole('button', { name: 'Omelette entfernen' }).tap();
      await page.waitForTimeout(200);
      await B('Fertig', d).tap();
    } else {
      await page.getByRole('button', { name: 'Omelette entfernen' }).first().tap();
    }
    const toast = page.locator('.toast').first();
    await toast.waitFor();
    const geo = await page.evaluate(() => {
      const r = (s) => document.querySelector(s)?.getBoundingClientRect();
      const t = r('.toast');
      const nav = r('nav[aria-label="Hauptbereiche"]');
      const hint = r('[aria-label="Installationshinweis"]');
      return { t: t && { top: t.top, bottom: t.bottom }, nav: nav && { top: nav.top }, hint: hint && { top: hint.top, bottom: hint.bottom } };
    });
    check(geo.t.bottom <= geo.nav.top + 1, 'Toast über der Tab-Leiste', geo);
    if (geo.hint) check(geo.t.bottom <= geo.hint.top + 1 || geo.t.top >= geo.hint.bottom - 1, 'Toast überlappt den Installationshinweis nicht', geo);
    await shot('toast-woche');
    // Bereichswechsel schliesst den Toast
    await page.getByRole('navigation', { name: 'Hauptbereiche' }).getByRole('link', { name: 'Gerichte', exact: true }).tap();
    await page.waitForTimeout(250);
    check((await page.locator('.toast').count()) === 0, 'Bereichswechsel schliesst offenen Toast (U-04)');
    await page.getByRole('navigation', { name: 'Hauptbereiche' }).getByRole('link', { name: 'Woche', exact: true }).tap();
    // J-01: Drucken → Kärtchen → Anzahl übernehmen → Toast über der Druckleiste, «Drucken» frei
    await page.getByRole('navigation', { name: 'Hauptbereiche' }).getByRole('link', { name: 'Drucken', exact: true }).tap();
    const g = page.getByRole('dialog', { name: 'Anleitung Drucken' });
    await g.waitFor({ timeout: 3000 }).catch(() => {});
    if (await g.count()) {
      await B('Alles klar', g).tap();
      await g.waitFor({ state: 'detached' });
    }
    await page.getByRole('radio', { name: 'Kärtchen' }).tap();
    await B('Anzahl aus Woche oder Vorlage übernehmen').tap();
    const tc = page.getByRole('dialog', { name: 'Anzahl übernehmen' });
    await B('Übernehmen', tc).tap();
    await tc.waitFor({ state: 'detached' });
    await page.locator('.toast').first().waitFor();
    const pr = page.getByRole('button', { name: 'Drucken', exact: true }).filter({ visible: true }).first();
    await pr.scrollIntoViewIfNeeded();
    const free = await pr.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      const t = document.querySelector('.toast')?.getBoundingClientRect();
      return { free: !!e && (el === e || el.contains(e)), toastBottom: t?.bottom, btnTop: r.top };
    });
    check(free.free && free.toastBottom <= free.btnTop + 1, 'J-01: Toast steht über der Druckleiste, «Drucken» sofort tippbar', free);
    await shot('toast-drucken');
  });

  // ---------- Prüfansicht ----------
  await part('Prüfansicht', async () => {
    await page.getByRole('navigation', { name: 'Hauptbereiche' }).getByRole('link', { name: 'Scannen', exact: true }).tap();
    const g = page.getByRole('dialog', { name: 'Anleitung Scannen' });
    await g.waitFor({ timeout: 3000 }).catch(() => {});
    if (await g.count()) {
      await g.getByRole('button', { name: 'Anleitung schliessen' }).first().tap();
      await g.waitFor({ state: 'detached' });
    }
    await page.waitForTimeout(600);
    const [ch] = await Promise.all([page.waitForEvent('filechooser'), B('Aus Fotos wählen').tap()]);
    await ch.setFiles(path.join(FIXTURES, 'scan-schraeg.jpg'));
    await page.waitForSelector('body[data-scan-state="review"]', { timeout: 15000 });
    await page.waitForTimeout(400);
    await shot('pruefansicht');
    const apply = page.getByRole('button', { name: 'Übernehmen' }).filter({ visible: true }).first();
    const ab = await apply.boundingBox();
    if (dev.phone) {
      check(ab && ab.y + ab.height <= vh, 'iPhone: «Übernehmen» in fester Leiste ohne Scrollen', ab);
      const bar = (await page.locator('#main').innerText()).replace(/\s+/g, ' ');
      check(/Ziel: KW 50/.test(bar), 'Ziel-Zeile «Ziel: KW 50 …»', bar.match(/Ziel:[^·]*·[^·]*/)?.[0]);
      check(!/davon 0/.test(bar), 'kein «davon 0 neu zu benennen»');
      check(/11 Kärtchen erkannt/.test(bar), 'Ergebnis-Karte «11 Kärtchen erkannt»', bar.slice(0, 200));
      // Foto ansehen + Doppeltipp-Zoom
      await B('Foto ansehen').tap();
      const f = page.getByRole('dialog', { name: 'Foto' });
      await f.waitFor();
      const cv = f.locator('canvas');
      const w0 = (await cv.boundingBox()).width;
      const cb = await cv.boundingBox();
      await page.touchscreen.tap(cb.x + cb.width / 2, cb.y + cb.height / 2);
      await page.waitForTimeout(80);
      await page.touchscreen.tap(cb.x + cb.width / 2, cb.y + cb.height / 2);
      await page.waitForTimeout(400);
      const w1 = (await cv.boundingBox()).width;
      check(w1 >= w0 * 1.8, 'Doppeltipp im Foto zoomt (≈2×) – im Test mit Chrome-Touch; auf iOS manuell prüfen', { vorher: Math.round(w0), nachher: Math.round(w1) });
      const ta = await cv.evaluate((el) => getComputedStyle(el.closest('.photo-zoom')).touchAction);
      note(`Foto-Dialog: touch-action der Zoomfläche = «${ta}»`);
      await shot('foto-zoom');
      await B('Schliessen', f).tap();
      await f.waitFor({ state: 'detached' });
      // Ändern → Ziel-Woche
      await B('Ändern').first().tap();
      const z = page.getByRole('dialog', { name: 'Ziel-Woche' });
      await z.waitFor();
      check((await z.getByRole('radio', { name: 'Ersetzen' }).count()) === 1, 'Ziel-Woche-Sheet mit «Ersetzen»/«Ergänzen»');
      await shot('ziel-woche');
      await page.keyboard.press('Escape');
      await z.waitFor({ state: 'detached' });
      // Toast über der festen Leiste: «Nr. 200» ignorieren erzeugt keinen Toast – Ersatz: «Neues Foto» nicht; Position aus CSS
    } else {
      note(`iPad: «Übernehmen» liegt bei y=${Math.round(ab.y)} (Bildschirm ${vh}) – Prüfansicht auf dem iPad unverändert (§ 12.6)`);
    }
  });

  // ---------- allgemeine Prüfungen ----------
  await part('Layout', async () => {
    const hs = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    check(hs, 'kein horizontales Scrollen');
  });
  check(errors.length === 0, 'keine Konsolenfehler', errors.slice(0, 3));
  await ctx.close();
}
await browser.close();
await server.close();
fs.writeFileSync(path.join(OUT, 'ergebnis.json'), JSON.stringify(results, null, 1));
let bad = 0;
for (const r of results) {
  const f = r.checks.filter((c) => !c.ok);
  bad += f.length;
  console.log(`${f.length ? 'FEHLER' : 'OK    '} ${r.name}: ${r.checks.length - f.length}/${r.checks.length}${r.notes.length ? ' · ' + r.notes.join(' · ') : ''}`);
}
process.exit(bad ? 1 : 0);
