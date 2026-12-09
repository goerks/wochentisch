// Journey: Gesamt-Durchlauf wie ein echter Nutzer (Tester), je iPhone und iPad quer,
// Wochenbeginn Montag Mittag und Freitag Abend.
//   Teil A digital: Erststart → eigenes Gericht → nächste Woche planen → iCal-Einstellungen → iCal herunterladen
//   Teil B Papier:  Raster- und Kärtchen-PDF über die UI → Foto aus den echten PDFs (tests/journey/foto.py)
//                   → Woche leeren → Scannen → Prüfansicht → Übernehmen → identisch zu Teil A → iCal erneut
//   Zusatz: Woche mit Sommerzeitwechsel (28.3.2027) exportieren und Zeiten prüfen.
// Iteration 3 (E-D40 … E-D48): Die Journey bedient die App mit ihren Vorgaben, wie ein neuer Nutzer:
//   iPhone plant in der «Übersicht», die Auswahl hat beim Öffnen den Fokus in der Suche (kein Tap ins Suchfeld),
//   der Kalender-Export führt über den Dialog «In den Familienkalender» → «Kalenderdatei teilen»
//   (beim zweiten Export «Nicht mehr anzeigen» → direkt), weit voraus springt man über den Titel («Woche wählen»).
// Aufruf: node tests/journey/journey.mjs [V1-mo V1-fr V2-mo V2-fr]   (oder: node tests/run-all.mjs --journey)
// Ausgabe: tests/journey/out/<lauf>/ (Screenshots, Video, PDFs, Foto, .ics, ergebnis.json), nicht eingecheckt.
// Braucht: Playwright + Chrome (wie tests/e2e), python3 mit OpenCV (cv2.aruco) und numpy, pdftoppm.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pw, CHROME } from '../e2e/helpers.mjs';
import { startServer } from '../e2e/server.mjs';
import { checkIcs, normalizeForCompare } from './ical-check.mjs';
import { CORNER_IDS, RASTER } from '../../js/layout.js'; // (Entwicklung, Iteration 5) Druckgeometrie B aus layout.js statt fester Zahlen

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'out');
const NOW = new Date('2026-12-09T10:00:00+01:00'); // Mi 9.12.2026 10:00 (wie Flows, anforderungen.md 5.1)
const IOS_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
const IPAD_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';
const DEVICES = {
  V1: { name: 'iPhone 390×844', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: IOS_UA, video: { width: 780, height: 1688 } },
  V2: { name: 'iPad quer 1180×820', viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true, userAgent: IPAD_UA, video: { width: 1180, height: 820 } },
};
const VARIANTS = {
  mo: { name: 'Wochenbeginn Montag Mittag (Standard)', day: null, meal: null, heading: 'KW 51 · 14.–20. Dez. 2026', file: 'wochentisch-KW51-2026.ics' },
  fr: { name: 'Wochenbeginn Freitag Abend', day: 'Freitag', meal: 'Abend', heading: 'KW 51 · 11.–18. Dez. 2026', file: 'wochentisch-KW51-2026.ics' },
};

const OWN = 'Omas Gemüse-Gratin';
// Plan der nächsten Woche (Feldname → Gerichte von oben nach unten): 12 Mahlzeiten, 18 Einträge, 13 Gerichte
const MENU = {
  'Montag Mittag': ['Älplermagronen', 'Gemischter Salat'],
  'Montag Abend': ['Brot & Käse'],
  'Dienstag Mittag': [OWN],
  'Dienstag Abend': ['Tomatensuppe', 'Brot'],
  'Mittwoch Mittag': ['Spaghetti Bolognese', 'Gemischter Salat'],
  'Mittwoch Abend': ['Pizza'],
  'Donnerstag Mittag': ['Ofenpoulet', 'Reis', 'Rüebli'],
  'Donnerstag Abend': ['Brot & Käse'],
  'Freitag Abend': [OWN],
  'Samstag Mittag': ['Gemüsecurry', 'Reis'],
  'Sonntag Mittag': ['Älplermagronen'],
  'Sonntag Abend': ['Resteessen'],
};
const ENTRIES = Object.values(MENU).flat();
const DISHES = new Set(ENTRIES);
// Kalender-Einstellungen (Teil A)
const CAL = { lunch: '12:00', dinner: '18:30', duration: 50, calName: 'Familie Essen' };
// Sommerzeit-Woche (Zusatz)
const DST_MENU = { 'Samstag Abend': ['Pizza'], 'Sonntag Mittag': ['Älplermagronen'], 'Sonntag Abend': ['Brot & Käse'] };

const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
/** Unabhängig gerechnetes Datum eines Feldes der nächsten Planwoche (ab Mi 9.12.2026) */
function expectedDate(variant, label) {
  const [day, meal] = label.split(' ');
  const i = DAYS.indexOf(day);
  if (variant === 'mo') return isoDay(Date.UTC(2026, 11, 14 + i));
  // Freitag Abend: Fr 11.12. Abend … Fr 18.12. Mittag
  if (day === 'Freitag') return isoDay(Date.UTC(2026, 11, meal === 'Abend' ? 11 : 18));
  return isoDay(Date.UTC(2026, 11, 14 + i - (i >= 5 ? 7 : 0)));
}
const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);
const mealKey = (label) => (label.endsWith('Mittag') ? 'M' : 'A');

// ---------------------------------------------------------------------------------------------
class Run {
  constructor(dev, variant) {
    this.devKey = dev;
    this.dev = DEVICES[dev];
    this.vKey = variant;
    this.v = VARIANTS[variant];
    this.id = `${dev}-${variant}`;
    this.dir = path.join(OUT, this.id);
    fs.rmSync(this.dir, { recursive: true, force: true });
    fs.mkdirSync(this.dir, { recursive: true });
    this.checks = [];
    this.taps = [];
    this.frictions = [];
    this.timings = {};
    this.shotNo = 0;
    this.stepName = '';
    this.part = '';
  }
  log(s) {
    console.log(`[${this.id}] ${s}`);
  }
  check(ok, what, detail) {
    this.checks.push({ ok: !!ok, part: this.part, step: this.stepName, what, detail: ok ? undefined : detail });
    if (!ok) this.log(`FEHLER ${this.stepName}: ${what}${detail !== undefined ? ' → ' + JSON.stringify(detail).slice(0, 400) : ''}`);
    return !!ok;
  }
  eq(a, b, what) {
    return this.check(JSON.stringify(a) === JSON.stringify(b), what, { erwartet: b, tatsaechlich: a });
  }
  friction(kind, text) {
    if (!this.frictions.some((f) => f.text === text)) this.frictions.push({ part: this.part, step: this.stepName, kind, text });
  }
  async step(name, fn) {
    this.stepName = name;
    this.log('→ ' + name);
    const t0 = Date.now();
    try {
      await fn();
    } catch (e) {
      this.check(false, name + ' (Ausnahme)', String(e.message || e).split('\n').slice(0, 3).join(' | ').slice(0, 500));
      await this.shot('ausnahme-' + name).catch(() => {});
    }
    this.timings[name] = Date.now() - t0;
  }
  async shot(name) {
    const f = `${String(++this.shotNo).padStart(2, '0')}-${name.toLowerCase().replace(/[^a-z0-9äöü]+/g, '-').replace(/^-|-$/g, '')}.png`;
    await this.page.waitForTimeout(150);
    await this.page.screenshot({ path: path.join(this.dir, f) });
    return f;
  }
  async pause(ms = 350) {
    await this.page.waitForTimeout(ms); // für das Video: Nutzer schaut kurz hin
  }

  /** Tippen wie ein Nutzer, mit Messung: musste gescrollt werden? verdeckt? zu klein? */
  async tap(loc, label) {
    const page = this.page;
    await loc.waitFor({ state: 'visible', timeout: 10000 });
    const vp = this.dev.viewport;
    const m = await loc.evaluate((el, vp) => {
      // versteckte Radio-/Checkbox-Eingaben: tippbar ist das Label
      const t = el.matches('input[type=radio], input[type=checkbox]') && el.closest('label') ? el.closest('label') : el;
      const r = t.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height, inView: r.top >= 0 && r.left >= 0 && r.bottom <= vp.height && r.right <= vp.width };
    }, vp);
    await loc.scrollIntoViewIfNeeded();
    const cov = await loc.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      if (!e || el === e || el.contains(e) || e.contains(el)) return null;
      const t = e.closest('[role=status],[role=alert],.toast,[aria-label]');
      return ((t && (t.getAttribute('aria-label') || t.className || t.getAttribute('role'))) || e.className || e.tagName) + (t ? ' «' + (t.textContent || '').trim().slice(0, 50) + '»' : '');
    });
    this.taps.push({ part: this.part, step: this.stepName, label, w: Math.round(m.w), h: Math.round(m.h), scrolled: !m.inView, covered: cov });
    if (m.w < 43.5 || m.h < 43.5) this.friction('Ziel klein', `«${label}» ist ${Math.round(m.w)}×${Math.round(m.h)} px (< 44 px)`);
    if (cov) this.friction('verdeckt', `«${label}» ist nach dem Scrollen von «${cov}» verdeckt`);
    if (cov && /Installationshinweis/.test(cov)) {
      // Nutzer schliesst den Hinweis, der das Ziel verdeckt, und tippt dann
      const x = page.getByRole('button', { name: 'Installationshinweis schliessen' });
      if (await x.count()) {
        this.taps.push({ part: this.part, step: this.stepName, label: 'Installationshinweis schliessen', w: 44, h: 44, scrolled: false, covered: null });
        await x.tap();
        await this.pause(450);
      }
    }
    if (cov && !/Installationshinweis/.test(cov)) {
      // Ziel verdeckt (z. B. Meldung mit «Rückgängig»): ein Nutzer wartet, bis es frei ist
      const t0 = Date.now();
      await page.evaluate(() => document.querySelector('.toast')?.setAttribute('data-seen', String(Math.round(performance.now()))));
      let still = cov;
      while (still && Date.now() - t0 < 20000) {
        if (/Installationshinweis|install/i.test(still)) {
          const x = page.getByRole('button', { name: 'Installationshinweis schliessen' });
          this.friction('verdeckt', `Nach dem Verschwinden der Meldung verdeckt der Installationshinweis «${label}»; Nutzer muss ihn erst schliessen.`);
          if (await x.count()) {
            this.taps.push({ part: this.part, step: this.stepName, label: 'Installationshinweis schliessen', w: 44, h: 44, scrolled: false, covered: null });
            await x.tap();
          }
        }
        await page.waitForTimeout(250);
        still = await loc.evaluate((el) => {
          const r = el.getBoundingClientRect();
          const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          if (!e || el === e || el.contains(e) || e.contains(el)) return null;
          const t = e.closest('[aria-label],[id]');
          return (t ? (t.getAttribute('aria-label') || t.id) : '') + ' ' + (e.className || e.tagName);
        });
      }
      const waited = Date.now() - t0;
      this.diag = this.diag || [];
      this.diag.push({ label, cov, ev: await page.evaluate(() => [Math.round(performance.now()), window.__toastEv.slice(-20), document.activeElement?.outerHTML.slice(0, 160), document.getElementById('toast')?.innerHTML.slice(0, 120), document.visibilityState, document.hasFocus()]) });
      this.taps.at(-1).waitedMs = waited;
      this.friction('Wartezeit', `«${label}» war ${(waited / 1000).toFixed(1)} s lang verdeckt (${cov}), erst danach tippbar${still ? ' – auch nach 20 s nicht frei' : ''}.`);
    }
    if (this.dev.hasTouch) await loc.tap();
    else await loc.click();
    await this.pause(450); // Menschen tippen nicht schneller als ca. 2× pro Sekunde (Doppeltipp-Schutz 300 ms)
  }
  /** Tippen in ein Feld, das schon den Fokus hat (Auswahl: Suche fokussiert beim Öffnen und nach jeder Auswahl) */
  async typeFocused(loc, text, label) {
    const focused = await loc.evaluate((el) => document.activeElement === el);
    const empty = (await loc.inputValue()) === '';
    if (!focused) {
      this.friction('Fokus', `«${label}» hat keinen Fokus – zusätzlicher Tap nötig.`);
      await this.tap(loc, label);
    }
    if (!empty) {
      this.friction('Suche', `«${label}» ist nach der Auswahl nicht leer – Text muss gelöscht werden.`);
      await loc.fill('');
    }
    await loc.pressSequentially(text, { delay: 25 });
    this.taps.push({ part: this.part, step: this.stepName, label: `Eingabe «${text}»`, typing: true });
    this.focusOk = (this.focusOk || 0) + (focused ? 1 : 0);
    this.focusAll = (this.focusAll || 0) + 1;
  }
  async type(loc, text, label) {
    await this.tap(loc, label);
    await loc.fill('');
    await loc.pressSequentially(text, { delay: 25 });
    this.taps.push({ part: this.part, step: this.stepName, label: `Eingabe «${text}»`, typing: true });
  }

  // ---------- App-Bereiche ----------
  B(name, exact = true, scope = this.page) {
    return scope.getByRole('button', { name, exact });
  }
  D(name) {
    return this.page.getByRole('dialog', { name });
  }
  async nav(name) {
    await this.tap(this.page.getByRole('navigation', { name: 'Hauptbereiche' }).getByRole('link', { name, exact: true }), 'Tab ' + name);
    await this.page.waitForTimeout(150);
  }
  async heading() {
    return (await this.page.locator('h1').first().innerText()).replace(/\s+/g, ' ').trim();
  }
  async weekContent() {
    return this.page.evaluate(() => {
      const out = {};
      // iPhone «Übersicht»: Feld = Knopf «<Feld> bearbeiten», Gerichte vollständig in der Beschreibung «14. Dez.: A, B, C»
      for (const b of document.querySelectorAll('.ov-field')) {
        const lab = b.getAttribute('aria-label');
        if (!/ bearbeiten$/.test(lab)) continue;
        const d = (b.getAttribute('aria-describedby') || '').split(' ').map((id) => document.getElementById(id)?.textContent || '').join(' ').trim();
        const names = d.replace(/^[^:]*:\s*/, '').split(', ').map((x) => x.trim()).filter(Boolean);
        out[lab.replace(/ bearbeiten$/, '')] = { date: b.getAttribute('data-date'), meal: b.getAttribute('data-meal'), names };
      }
      for (const f of document.querySelectorAll('[data-field]')) {
        const names = [...f.querySelectorAll('li.chip .nm')].map((e) => (e.firstChild ? e.firstChild.textContent : e.textContent).trim());
        if (names.length) out[f.getAttribute('aria-label')] = { date: f.getAttribute('data-date'), meal: f.getAttribute('data-meal'), names };
      }
      return out;
    });
  }
  /** Felder der angezeigten Woche in Bildschirmreihenfolge: «Tage»/Raster ([data-field]) oder iPhone-«Übersicht» (.ov-field) */
  async fieldOrder() {
    return this.page.evaluate(() =>
      [...document.querySelectorAll('[data-field], .ov-field:not(.half)')].map((f) => ({
        label: f.getAttribute('aria-label').replace(/^Hinzufügen: /, '').replace(/ bearbeiten$/, ''),
        date: f.getAttribute('data-date'),
        meal: f.getAttribute('data-meal'),
        view: f.matches('.ov-field') ? 'uebersicht' : 'tage',
      })),
    );
  }
  /** Inhalt der angezeigten Woche aus dem gespeicherten Stand (Namen in Feldreihenfolge) */
  async storedWeek() {
    const order = await this.fieldOrder();
    const s = await this.stored();
    const out = {};
    for (const f of order) {
      const ids = s?.meals?.[f.date]?.[f.meal] || [];
      if (ids.length) out[f.label] = { date: f.date, meal: f.meal, names: ids.map((id) => s.dishes.find((d) => d.id === id)?.name) };
    }
    return out;
  }
  async stored() {
    return this.page.evaluate(() => JSON.parse(localStorage.getItem('wochentisch:data') || 'null'));
  }
  async weekActions(name) {
    await this.tap(this.B('Wochenaktionen'), 'Wochenaktionen');
    const d = this.D('Wochenaktionen');
    await d.waitFor();
    await this.pause();
    return d;
  }
  async closeWelcomeOrHints() {
    const p = this.page;
    const go = p.getByRole('button', { name: 'Los geht’s' }); // iPhone: Karte im Inhalt, iPad: Dialog
    if (await go.count()) await this.tap(go, 'Los geht’s');
  }
  /** Export wie ein Nutzer: sichtbarer Knopf «In Kalender exportieren» (iPhone unter der Übersicht, iPad im Kopf),
   *  sonst über «Aktionen»; danach Dialog «In den Familienkalender» → «Kalenderdatei teilen» (opts.dontShowAgain setzt
   *  vorher «Nicht mehr anzeigen»), oder direkt der Download, wenn der Dialog abgeschaltet ist. */
  async exportIcs(tag, opts = {}) {
    const page = this.page;
    const t0 = Date.now();
    const dlP = page.waitForEvent('download', { timeout: 20000 });
    dlP.catch(() => {});
    // iPhone: Knopf unter der Übersicht, iPad: «In Kalender» im Kopf (zugänglicher Name «In Kalender exportieren»)
    const direct = page.locator('#main, header, .app > *').getByRole('button', { name: 'In Kalender exportieren', exact: true }).filter({ visible: true }).first();
    if (await direct.count()) await this.tap(direct, 'In Kalender exportieren');
    else {
      const d = await this.weekActions();
      await this.shot(`wochenaktionen-${tag}`);
      await this.tap(d.getByRole('button', { name: 'In Kalender exportieren', exact: true }), 'In Kalender exportieren (Aktionen)');
    }
    const cal = this.D('In den Familienkalender');
    await Promise.race([cal.waitFor({ timeout: 4000 }).catch(() => {}), dlP.catch(() => {})]);
    if (await cal.count()) {
      const t = (await cal.textContent()).replace(/\s+/g, ' ');
      this.calDialog = this.calDialog || [];
      this.calDialog.push({ tag, text: t });
      await this.shot(`familienkalender-${tag}`);
      if (opts.dontShowAgain) await this.tap(cal.getByRole('checkbox', { name: 'Nicht mehr anzeigen' }), 'Nicht mehr anzeigen');
      await this.tap(cal.getByRole('button', { name: 'Kalenderdatei teilen', exact: true }), 'Kalenderdatei teilen');
    }
    const dl = await dlP;
    const file = path.join(this.dir, `${tag}.ics`);
    await dl.saveAs(file);
    this.timings['download-' + tag] = Date.now() - t0;
    const blobs = await this.page.evaluate(() => window.__blobs.slice());
    const mime = blobs.filter((b) => /calendar/.test(b.type)).at(-1)?.type ?? blobs.at(-1)?.type;
    await this.pause(300);
    const st = await this.page.getByRole('status').filter({ hasText: 'Kalenderdatei' }).first().textContent({ timeout: 3000 }).catch(() => '');
    return { name: dl.suggestedFilename(), file, bytes: fs.readFileSync(file), mime, status: (st || '').trim() };
  }
}

// ---------------------------------------------------------------------------------------------
async function journey(browser, server, devKey, variant) {
  const R = new Run(devKey, variant);
  const dev = R.dev;
  const ctx = await browser.newContext({
    viewport: dev.viewport,
    deviceScaleFactor: dev.deviceScaleFactor,
    isMobile: !!dev.isMobile,
    hasTouch: dev.hasTouch,
    userAgent: dev.userAgent,
    locale: 'de-CH',
    timezoneId: 'Europe/Zurich',
    colorScheme: 'light',
    serviceWorkers: 'block',
    acceptDownloads: true,
    recordVideo: { dir: R.dir, size: dev.video },
  });
  const errors = [];
  const foreign = [];
  const origin = new URL(server.url).origin;
  ctx.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(origin) && !/^(blob|data):/.test(u)) foreign.push(u);
  });
  await ctx.addInitScript(({ ipad }) => {
    if (ipad) Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5, configurable: true });
    window.__printCount = 0;
    window.print = () => {
      window.__printCount++;
      // (Entwicklung, E-D51) Druckdialog nachbilden: «beforeprint» wie ein echter Browser (sonst erscheint nach 1,5 s der Ausweg
      // «Drucken hat nicht geklappt?»), «afterprint» sofort wie iOS-Safari/Firefox – der Druckbereich muss erhalten bleiben.
      window.dispatchEvent(new Event('beforeprint'));
      window.dispatchEvent(new Event('afterprint'));
    };
    // Ereignisse an Meldungen (Toast) mitschreiben – Diagnose für verdeckte Ziele
    window.__toastEv = [];
    for (const t of ['pointerenter', 'pointerleave', 'pointerdown', 'pointerup', 'focusin', 'focusout', 'mouseover', 'mouseout']) {
      document.addEventListener(t, (e) => {
        if (e.target && e.target.closest && e.target.closest('.toast')) window.__toastEv.push(`${Math.round(performance.now())} ${t}:${e.pointerType || ''}`);
      }, true);
    }
    // MIME der heruntergeladenen Datei mitschreiben (Download-Ereignis kennt den Typ nicht)
    window.__blobs = [];
    const orig = URL.createObjectURL;
    URL.createObjectURL = function (b) {
      try {
        window.__blobs.push({ type: b.type, size: b.size, name: b.name || null });
      } catch {
        /* */
      }
      return orig.call(this, b);
    };
  }, { ipad: devKey === 'V2' });
  const page = await ctx.newPage();
  R.page = page;
  page.setDefaultTimeout(10000);
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push('console.error: ' + m.text()));
  await page.clock.setFixedTime(NOW);
  const tStart = Date.now();
  const res = { id: R.id, device: dev.name, variant: R.v.name };

  // ======================= Teil A: digital =======================
  R.part = 'A';
  await R.step('A1 Erststart', async () => {
    await page.goto(server.url + '/');
    await page.waitForSelector('body[data-view]');
    await R.pause(600);
    R.eq(await R.heading(), 'KW 50 · 7.–13. Dez. 2026', 'Start in der aktuellen Woche');
    await R.shot('erststart');
    const hint = page.getByRole('button', { name: 'Installationshinweis schliessen' });
    if (await hint.count()) {
      R.friction('Hinweis', 'Beim Erststart stehen Willkommen und Installationshinweis gleichzeitig auf dem Bildschirm.');
      await R.tap(hint, 'Installationshinweis schliessen');
    }
    await R.closeWelcomeOrHints();
    R.check((await page.getByRole('heading', { name: 'Willkommen bei Wochentisch' }).count()) === 0, 'Willkommen geschlossen');
    await R.shot('woche-leer');
  });

  if (R.v.day) {
    await R.step('A1b Wochenbeginn Freitag Abend', async () => {
      await R.nav('Mehr');
      await R.tap(R.B('Wochenbeginn'), 'Wochenbeginn');
      const d = R.D('Wochenbeginn');
      await d.waitFor();
      await R.tap(d.getByRole('radiogroup', { name: 'Wochenbeginn Wochentag' }).getByRole('radio', { name: R.v.day, exact: true }), R.v.day);
      await R.tap(d.getByRole('radiogroup', { name: 'Wochenbeginn Mahlzeit' }).getByRole('radio', { name: R.v.meal, exact: true }), R.v.meal);
      const pv = (await d.getByRole('status').filter({ hasText: 'Deine Woche' }).textContent()).trim();
      R.eq(pv, 'Deine Woche: Fr Abend – Fr Mittag', 'Vorschau Wochenbeginn');
      await R.shot('wochenbeginn');
      await R.tap(d.getByRole('button', { name: 'Fertig' }), 'Fertig');
      await d.waitFor({ state: 'detached' });
      await R.nav('Woche');
      R.eq(await R.heading(), 'KW 50 · 4.–11. Dez. 2026', 'aktuelle Planwoche ab Freitag Abend');
    });
  }

  await R.step('A2 Eigenes Gericht anlegen', async () => {
    await R.nav('Gerichte');
    await R.tap(R.B('Neues Gericht'), 'Neues Gericht');
    const d = R.D('Neues Gericht');
    await d.waitFor();
    await R.type(d.getByRole('textbox', { name: 'Name' }), OWN, 'Name');
    R.check((await d.getByRole('radio', { name: 'Hauptgericht' }).isChecked()) === true, 'Kategorie-Vorgabe Hauptgericht');
    const nr = await d.getByText(/Kärtchen-Nummer/).textContent();
    R.check(nr.includes('Nr. 36'), 'neues Gericht bekommt Nr. 36', nr);
    await R.shot('neues-gericht');
    await R.tap(d.getByRole('button', { name: 'Speichern' }).last(), 'Speichern');
    await d.waitFor({ state: 'detached' });
    await page.getByRole('button', { name: OWN, exact: true }).waitFor();
    const desc = await page.getByRole('button', { name: OWN, exact: true }).textContent();
    R.check(desc.includes('Nr. 36'), 'Gerichteliste zeigt Nr. 36', desc);
    await R.shot('gerichteliste');
  });

  await R.step('A3 Nächste Woche planen', async () => {
    await R.nav('Woche');
    await R.tap(R.B('Nächste Woche'), 'Nächste Woche');
    R.eq(await R.heading(), R.v.heading, 'Überschrift nächste Woche');
    const order = await R.fieldOrder();
    R.eq(order.length, 14, '14 Felder');
    // Felder in Bildschirmreihenfolge füllen, wie ein Nutzer von oben nach unten
    const tapsBefore = R.taps.length;
    for (const f of order) {
      const dishes = MENU[f.label];
      if (!dishes) continue;
      R.check(f.date === expectedDate(R.vKey, f.label), `Datum ${f.label}`, { ui: f.date, erwartet: expectedDate(R.vKey, f.label) });
      await R.tap(R.B('Hinzufügen: ' + f.label), 'Hinzufügen: ' + f.label);
      const d = R.D(f.label);
      await d.waitFor();
      for (const n of dishes) {
        const q = n.slice(0, 5).trim();
        await R.typeFocused(d.getByRole('searchbox', { name: 'Gericht suchen' }), q, 'Suche');
        await R.tap(d.getByRole('button', { name: n, exact: true }).first(), n);
      }
      if (f.label === 'Donnerstag Mittag') await R.shot('auswahl-dialog');
      await R.tap(d.getByRole('button', { name: 'Fertig' }), 'Fertig');
      await d.waitFor({ state: 'detached' });
    }
    R.timings.planTaps = R.taps.slice(tapsBefore).filter((t) => !t.typing).length;
    R.timings.planTyping = R.taps.slice(tapsBefore).filter((t) => t.typing).length;
    const wc = await R.weekContent();
    const want = Object.fromEntries(Object.entries(MENU).map(([k, v]) => [k, { date: expectedDate(R.vKey, k), meal: mealKey(k), names: v }]));
    R.eq(sortObj(wc), sortObj(want), 'Woche zeigt genau den Plan');
    R.eq(sortObj(await R.storedWeek()), sortObj(want), 'Woche gespeichert wie geplant');
    res.view = order[0].view;
    if (devKey === 'V1') R.eq(order[0].view, 'uebersicht', 'iPhone plant in der Übersicht (Vorgabe, E-D40)');
    R.check(R.timings.planTaps <= 1 + Object.keys(MENU).length * 2 + ENTRIES.length, `Planen mit höchstens ${1 + Object.keys(MENU).length * 2 + ENTRIES.length} Taps`, R.timings.planTaps);
    R.eq(R.focusOk, R.focusAll, 'Suche hat beim Tippen immer schon den Fokus');
    await page.evaluate(() => window.scrollTo(0, 0));
    await R.shot('woche-geplant');
    res.planA = wc;
  });

  await R.step('A4 iCal-Einstellungen', async () => {
    await R.nav('Mehr');
    // «Kalendername» heisst in Arbeit der Entwicklung «Name in der Datei (optional)» (U-11) – beide Namen zulassen
    for (const [lab, val] of [['Mittag', CAL.lunch], ['Abend', CAL.dinner], ['Dauer', String(CAL.duration)], [/^(Kalendername|Name in der Datei)/, CAL.calName]]) {
      const nm = typeof lab === 'string' ? { name: lab, exact: true } : { name: lab };
      const f = page.getByRole('textbox', nm).or(page.getByRole('spinbutton', nm));
      await R.type(f, val, String(lab));
      await f.press('Tab');
    }
    await page.getByRole('status').getByText('Gespeichert').first().waitFor();
    const s = (await R.stored()).settings;
    R.eq({ lunch: s.lunch, dinner: s.dinner, duration: s.duration, calName: s.calName }, CAL, 'Einstellungen gespeichert');
    await R.shot('kalender-einstellungen');
  });

  let icsA;
  await R.step('A5 iCal herunterladen', async () => {
    await R.nav('Woche');
    const h = await R.heading();
    if (h !== R.v.heading) {
      R.friction('Navigation', `Nach dem Wechsel «Mehr» → «Woche» zeigt die App «${h}» statt der zuletzt geplanten Woche; zurückblättern nötig.`);
      await R.tap(R.B('Nächste Woche'), 'Nächste Woche');
    }
    R.eq(await R.heading(), R.v.heading, 'Woche vor dem Export');
    icsA = await R.exportIcs('wochentisch-digital');
    R.eq(icsA.name, R.v.file, 'Dateiname');
    const cd = (R.calDialog || [])[0]?.text || '';
    R.check(cd.includes(`${R.v.heading} · ${Object.keys(MENU).length} Termine`), 'Dialog «In den Familienkalender» nennt Woche und 12 Termine', cd.slice(0, 160));
    R.check(/Familienkalender/.test(cd) && /Alle hinzufügen/.test(cd), 'Dialog erklärt «Alle hinzufügen» und Familienkalender', cd.slice(0, 300));
    await R.shot('ical-exportiert');
    res.icsA = validate(R, icsA, 'A');
  });

  // ======================= Teil B: Papier =======================
  R.part = 'B';
  let rasterGeo;
  let sheetGeo;
  await R.step('B1 Wochenraster drucken', async () => {
    await R.nav('Drucken');
    const g = R.D('Anleitung Drucken');
    await g.waitFor({ timeout: 3000 }).catch(() => {});
    if (await g.count()) {
      await R.shot('anleitung-drucken');
      const h = await g.evaluate((el) => (el.querySelector('.dlg-body, .body, section, div') || el).scrollHeight);
      R.friction('Lesen', `Anleitung Drucken öffnet sich automatisch: 8 Schritte plus 4 freiwillige Tipps, Inhalt ${h} px hoch (Bildschirm ${R.dev.viewport.height} px).`);
      await R.tap(g.getByRole('button', { name: 'Alles klar' }), 'Alles klar');
      await g.waitFor({ state: 'detached' });
    }
    await R.tap(page.getByRole('radio', { name: 'Wochenraster' }), 'Wochenraster');
    await R.shot('drucken-raster');
    const r = await printPdf(R, 'raster');
    R.eq(r.pages, 1, 'Raster 1 Seite');
    R.check(r.text.includes(`Wochenbeginn: ${R.v.day ? R.v.day + ' ' + R.v.meal : 'Montag Mittag'}`), 'Raster nennt Wochenbeginn');
    rasterGeo = r.geo;
    R.eq(rasterGeo.cells.length, 14, '14 Felder im Raster');
  });

  await R.step('B2 Kärtchen für die Woche drucken', async () => {
    await R.tap(page.getByRole('radio', { name: 'Kärtchen' }), 'Kärtchen');
    await R.shot('drucken-kaertchen-vorgabe');
    await R.tap(R.B('Anzahl aus Woche oder Vorlage übernehmen'), 'Anzahl aus Woche oder Vorlage übernehmen');
    const d = R.D('Anzahl übernehmen');
    await d.waitFor();
    const txt = (await d.textContent()).replace(/\s+/g, ' ');
    const wk = R.v.heading;
    if (!txt.includes(wk)) {
      R.friction('Vorgabe', `«Anzahl übernehmen» schlägt nicht die zuletzt geplante Woche (${wk}) vor, sondern: ${(txt.match(/KW \d+ · [^·]*?\d{4}/) || ['?'])[0]}; Nutzer muss blättern.`);
      await R.tap(d.getByRole('button', { name: 'Nächste Woche' }), 'Nächste Woche (Dialog)');
    }
    await d.getByText(wk).first().waitFor();
    await d.getByText(`Ergibt ${ENTRIES.length} Kärtchen für ${DISHES.size} Gerichte.`).waitFor();
    await R.shot('anzahl-uebernehmen');
    await R.tap(d.getByRole('button', { name: 'Übernehmen', exact: true }), 'Übernehmen');
    await d.waitFor({ state: 'detached' });
    await page.getByText(`${ENTRIES.length} Kärtchen auf 1 Bogen`).first().waitFor();
    for (const n of ['Reis', 'Gemischter Salat', 'Älplermagronen', 'Brot & Käse', OWN]) R.eq(await page.getByRole('spinbutton', { name: 'Anzahl ' + n, exact: true }).inputValue(), '2', 'Anzahl ' + n);
    R.eq(await page.getByRole('spinbutton', { name: 'Anzahl Lasagne', exact: true }).inputValue(), '0', 'Anzahl Lasagne');
    await R.shot('drucken-kaertchen');
    const r = await printPdf(R, 'kaertchen');
    R.eq(r.pages, 1, 'Kärtchen 1 Seite');
    sheetGeo = r.geo;
    R.eq(sheetGeo.cards.length, ENTRIES.length, 'Kärtchen auf dem Bogen');
  });

  const photo = path.join(R.dir, 'foto-gelegt.jpg');
  await R.step('B3 Foto aus den PDFs erzeugen', async () => {
    const dishes = (await R.stored()).dishes;
    const nr = Object.fromEntries(dishes.map((d) => [d.name, d.card]));
    const cols = rasterGeo.days; // Wochentag je Spalte
    const place = [];
    for (const [label, names] of Object.entries(MENU)) {
      const [day, meal] = label.split(' ');
      const slot = `${cols.indexOf(day)}${mealKey(label)}`;
      names.forEach((n, pos) => place.push({ slot, pos, card: nr[n], name: n, label }));
    }
    const spec = {
      raster_pdf: path.join(R.dir, 'raster.pdf'),
      cards_pdf: path.join(R.dir, 'kaertchen.pdf'),
      out: photo,
      cells: Object.fromEntries(rasterGeo.cells.map((c) => [c.slot, c])),
      sheet: sheetGeo.cards,
      // (Entwicklung, Iteration 5) Druckvariante B: Eck-Nummern 244–247 und Mittelpunkte/Kärtchenplätze aus js/layout.js
      corners: RASTER.corners.map((c) => [c.x, c.y]),
      corner_ids: CORNER_IDS,
      slot_top: RASTER.slotTop,
      slot_pitch: RASTER.slotPitch,
      place,
      seed: { 'V1-mo': 11, 'V1-fr': 12, 'V2-mo': 13, 'V2-fr': 14 }[R.id],
      tilt: devKey === 'V1' ? 22 : 24,
      roll: devKey === 'V1' ? 5 : -7,
    };
    fs.writeFileSync(path.join(R.dir, 'foto-spec.json'), JSON.stringify(spec, null, 1));
    const p = spawnSync('python3', ['-I', path.join(HERE, 'foto.py'), path.join(R.dir, 'foto-spec.json')], { encoding: 'utf8' });
    R.check(p.status === 0, 'foto.py läuft', (p.stderr || '').slice(-600));
    const rep = JSON.parse(p.stdout.trim().split('\n').at(-1));
    fs.writeFileSync(path.join(R.dir, 'foto-bericht.json'), JSON.stringify(rep, null, 1));
    R.eq(rep.raster_abweichungen, [], 'Eckmarker im Raster-PDF an Sollposition (±0,6 mm)');
    R.eq(rep.ausschnitt_fehler, [], 'jedes ausgeschnittene Kärtchen trägt seine Nummer');
    R.eq(rep.nicht_benutzt, {}, 'genau die gedruckten Exemplare gelegt (keins übrig)');
    res.foto = { opencv: rep.foto_marker_opencv.length, neigung: spec.tilt };
  });

  await R.step('B4 Woche leeren', async () => {
    await R.nav('Woche');
    const h = await R.heading();
    if (h !== R.v.heading) await R.tap(R.B('Nächste Woche'), 'Nächste Woche');
    R.eq(await R.heading(), R.v.heading, 'Woche vor dem Leeren');
    const d = await R.weekActions();
    await R.tap(d.getByRole('button', { name: 'Woche leeren', exact: true }), 'Woche leeren');
    const c = page.getByRole('alertdialog').or(page.getByRole('dialog')).filter({ hasText: 'leeren?' }).first();
    await c.waitFor();
    const q = (await c.textContent()).replace(/\s+/g, ' ');
    R.check(/Alle 14 Felder der KW 51/.test(q), 'Rückfrage nennt KW 51', q);
    await R.shot('woche-leeren-frage');
    await R.tap(c.getByRole('button', { name: 'Leeren', exact: true }), 'Leeren');
    await page.waitForTimeout(300);
    R.eq(await R.weekContent(), {}, 'Woche leer');
    await R.shot('woche-geleert');
  });

  await R.step('B5 Scannen', async () => {
    await R.nav('Scannen');
    const g = R.D('Anleitung Scannen');
    await g.waitFor({ timeout: 3000 }).catch(() => {});
    if (await g.count()) {
      await R.shot('anleitung-scannen');
      await R.tap(g.getByRole('button', { name: 'Anleitung schliessen', exact: true }).first(), 'Anleitung schliessen');
      await g.waitFor({ state: 'detached' });
    }
    await R.shot('scannen-start');
    const t0 = Date.now();
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), R.tap(R.B('Aus Fotos wählen'), 'Aus Fotos wählen')]);
    await chooser.setFiles(photo);
    await page.waitForSelector('body[data-scan-state="working"], body[data-scan-state="review"], body[data-scan-state="error"]', { timeout: 15000 });
    await page.waitForSelector('body[data-scan-state="review"], body[data-scan-state="error"]', { timeout: 20000 });
    R.timings.scanMs = Date.now() - t0;
    const state = await page.evaluate(() => document.body.dataset.scanState);
    if (!R.check(state === 'review', 'Prüfansicht erscheint', state)) {
      await R.shot('scan-fehler');
      return;
    }
    if (R.timings.scanMs > 3000) R.friction('Wartezeit', `Erkennung dauerte ${R.timings.scanMs} ms (Desktop-Chrome).`);
    await R.pause(800);
    await R.shot('pruefansicht');
    const summary = (((await page.locator('#main').innerText()) || '').match(/\d+ Kärtchen erkannt[^\n]*/) || [''])[0];
    R.check(summary.includes(`${ENTRIES.length} Kärtchen erkannt`), `Zusammenfassung «${ENTRIES.length} Kärtchen erkannt»`, summary);
    R.check(!/[1-9]\d* neu zu benennen|ausserhalb/.test(summary), 'keine unbekannten/ausserhalb', summary);
    if (/davon 0 neu zu benennen/.test(summary)) R.friction('Text', 'Prüfansicht: «18 Kärtchen erkannt, davon 0 neu zu benennen» – der Zusatz «davon 0 …» ist überflüssig.');
    // Prüfansicht: Zellen «Montag 14. Dez. Mittag» …
    const rv = await page.getByRole('table', { name: 'Erkannte Woche' }).evaluate((t) => {
      const out = {};
      for (const c of t.querySelectorAll('[role=cell][aria-label]')) {
        const names = [...c.querySelectorAll('.mini > span:not(.qbadge)')].map((s) => s.textContent.trim());
        if (names.length) out[c.getAttribute('aria-label')] = names;
      }
      return out;
    });
    const fmt = (iso, label) => {
      const [, m, d] = iso.split('-').map(Number);
      return `${label.split(' ')[0]} ${d}. ${['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'][m - 1]} ${label.split(' ')[1]}`;
    };
    const wantRv = Object.fromEntries(Object.entries(MENU).map(([k, v]) => [fmt(expectedDate(R.vKey, k), k), v]));
    R.eq(sortObj(rv), sortObj(wantRv), 'Prüfansicht zeigt den Plan mit Datum');
    const tgt = ((await page.locator('#main').textContent()) || '').replace(/\s+/g, ' ');
    const want = R.vKey === 'mo' ? 'KW 51 · Mo 14. Dez. Mittag – So 20. Dez. Abend' : 'KW 51 · Fr 11. Dez. Abend – Fr 18. Dez. Mittag';
    if (!tgt.includes(want)) {
      R.check(false, 'Ziel-Vorgabe ist die angezeigte Woche (US-25 AK1)', (tgt.match(/KW \d+ · [^·]{5,60}/) || [tgt.slice(0, 200)])[0]);
      const nxt = page.getByRole('radio', { name: 'Nächste' });
      if (await nxt.count()) await R.tap(nxt, 'Ziel: Nächste');
    } else R.check(true, 'Ziel-Vorgabe ist die angezeigte Woche (US-25 AK1)');
    // Wie weit muss der Nutzer scrollen bis «Übernehmen»?
    const apply = R.B('Übernehmen').filter({ visible: true }).first();
    const pos = await apply.evaluate((el) => ({ top: el.getBoundingClientRect().top + window.scrollY, vh: innerHeight, docH: document.documentElement.scrollHeight }));
    res.reviewScroll = pos;
    const inBar = await apply.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
    res.reviewApplyVisible = inBar;
    R.check(inBar || devKey === 'V2', '«Übernehmen» ohne Scrollen sichtbar (iPhone: feste Leiste, E-D43)', pos);
    if (pos.top > pos.vh && !inBar) R.friction('Scrollen', `«Übernehmen» liegt in der Prüfansicht ${Math.round(pos.top)} px tief (Bildschirm ${pos.vh} px): ${(pos.top / pos.vh).toFixed(1)} Bildschirmhöhen scrollen.`);
    await apply.scrollIntoViewIfNeeded();
    await R.shot('pruefansicht-uebernehmen');
    await R.tap(apply, 'Übernehmen');
    await page.waitForSelector('body[data-view="woche"]');
    const st = await page.getByRole('status').filter({ hasText: 'Plan übernommen' }).first().textContent();
    R.check(st.includes(`Plan übernommen: ${ENTRIES.length} Gerichte`), 'Meldung Plan übernommen', st);
    R.eq(await R.heading(), R.v.heading, 'App zeigt die Ziel-Woche');
    const wc = await R.weekContent();
    R.eq(sortObj(wc), sortObj(res.planA), 'Scan-Ergebnis identisch zu Teil A');
    R.eq(sortObj(await R.storedWeek()), sortObj(res.planA), 'Scan-Ergebnis gespeichert identisch zu Teil A');
    await page.evaluate(() => window.scrollTo(0, 0));
    await R.shot('woche-nach-scan');
  });

  await R.step('B6 iCal erneut herunterladen', async () => {
    const icsB = await R.exportIcs('wochentisch-scan', { dontShowAgain: true });
    R.eq(icsB.name, R.v.file, 'Dateiname');
    res.icsB = validate(R, icsB, 'B');
    if (icsA) {
      const a = normalizeForCompare(icsA.bytes.toString('utf8'));
      const b = normalizeForCompare(icsB.bytes.toString('utf8'));
      R.check(a === b, 'iCal Teil B inhaltlich identisch zu Teil A (ohne DTSTAMP/LAST-MODIFIED/SEQUENCE)', diffLines(a, b));
      const uid = (t) => (t.match(/^UID:.*$/gm) || []).sort();
      R.eq(uid(icsB.bytes.toString()), uid(icsA.bytes.toString()), 'UIDs stabil zwischen den Exporten');
    }
  });

  // ======================= Zusatz: Sommerzeit =======================
  R.part = 'C';
  await R.step('C1 Woche mit Sommerzeitwechsel exportieren', async () => {
    // Iteration 3: Titel der Woche antippen → «Woche wählen» → Datum → «Zur Woche» (U-09)
    const tapsBefore = R.taps.length;
    await R.tap(page.locator('h1 button').first(), 'Titel der Woche');
    const j = R.D('Woche wählen');
    await j.waitFor();
    await R.shot('woche-waehlen');
    const di = j.locator('input[type=date]');
    await R.tap(di, 'Datum');
    await di.fill('2027-03-28');
    await R.tap(j.getByRole('button', { name: 'Zur Woche', exact: true }), 'Zur Woche');
    await j.waitFor({ state: 'detached' });
    R.check((await page.locator('[data-date="2027-03-28"]').count()) > 0, 'Datumssprung zeigt die Woche mit dem 28.3.2027', await R.heading());
    res.dstJumpTaps = R.taps.length - tapsBefore;
    for (const [label, names] of Object.entries(DST_MENU)) {
      await R.tap(R.B('Hinzufügen: ' + label), 'Hinzufügen: ' + label);
      const d = R.D(label);
      await d.waitFor();
      for (const nm of names) {
        await R.typeFocused(d.getByRole('searchbox', { name: 'Gericht suchen' }), nm.slice(0, 5), 'Suche');
        await R.tap(d.getByRole('button', { name: nm, exact: true }).first(), nm);
      }
      await R.tap(d.getByRole('button', { name: 'Fertig' }), 'Fertig');
      await d.waitFor({ state: 'detached' });
    }
    const wc = await R.weekContent();
    const ics = await R.exportIcs('wochentisch-sommerzeit');
    R.check(!(R.calDialog || []).some((c) => c.tag === 'wochentisch-sommerzeit'), '«Nicht mehr anzeigen» wirkt: Export direkt ohne Dialog');
    const expect = Object.values(wc).map((x) => ({ date: x.date, meal: x.meal, names: x.names }));
    const r = checkIcs(ics.bytes, { fileName: ics.name, mime: ics.mime, expect, settings: CAL });
    R.eq(r.errors, [], 'iCal Sommerzeit-Woche fehlerfrei');
    const ev = Object.fromEntries(r.events.map((e) => [e.uid, e.startUtc]));
    R.eq(ev['20270327-A@wochentisch'], '2027-03-27T17:30:00Z', 'Sa 27.3. 18:30 MEZ = 17:30 UTC');
    R.eq(ev['20270328-M@wochentisch'], '2027-03-28T10:00:00Z', 'So 28.3. 12:00 MESZ = 10:00 UTC');
    R.eq(ev['20270328-A@wochentisch'], '2027-03-28T16:30:00Z', 'So 28.3. 18:30 MESZ = 16:30 UTC');
    res.icsDst = { file: ics.name, events: r.events };
    await R.shot('sommerzeit-woche');
  });

  // ---------- Abschluss ----------
  R.part = 'Z';
  R.stepName = 'global';
  R.eq(errors, [], 'keine Konsolenfehler');
  R.eq(foreign, [], 'keine Requests an fremde Origins');
  const video = page.video();
  await ctx.close();
  const webm = path.join(R.dir, `video-${R.id}.webm`);
  await video.saveAs(webm);
  await video.delete().catch(() => {});
  res.video = webm;
  res.durationS = Math.round((Date.now() - tStart) / 1000);
  res.checks = R.checks;
  res.failed = R.checks.filter((c) => !c.ok);
  res.taps = summarizeTaps(R.taps);
  res.tapLog = R.taps;
  res.frictions = R.frictions;
  res.diag = R.diag;
  res.calDialog = R.calDialog;
  res.timings = R.timings;
  fs.writeFileSync(path.join(R.dir, 'ergebnis.json'), JSON.stringify(res, null, 1));
  console.log(`[${R.id}] ${res.failed.length ? 'FEHLER' : 'OK'}: ${R.checks.length - res.failed.length}/${R.checks.length} Prüfungen, ${res.taps.total} Taps, ${res.durationS} s`);
  return res;
}

// ---------------------------------------------------------------------------------------------
async function printPdf(R, name) {
  const page = R.page;
  const before = await page.evaluate(() => window.__printCount);
  await R.tap(R.B('Drucken'), 'Drucken');
  await page.waitForFunction((b) => window.__printCount === b + 1, before);
  await page.emulateMedia({ media: 'print' });
  const geo = await page.evaluate(() => {
    const MM = 96 / 25.4;
    const pages = [...document.querySelectorAll('#print-root .pg')];
    const rel = (el, pg) => {
      const o = pg.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return { x: (r.left - o.left) / MM, y: (r.top - o.top) / MM, w: r.width / MM, h: r.height / MM };
    };
    const pg0 = pages[0];
    return {
      pages: pages.length,
      days: [...pg0.querySelectorAll('.r-day')].map((d) => d.textContent.trim()),
      cells: [...pg0.querySelectorAll('.r-cell[data-slot]')].map((c) => ({ slot: c.dataset.slot, ...rel(c, pg0) })),
      cards: pages.flatMap((pg, i) => [...pg.querySelectorAll('.card[data-card]')].map((c) => ({ card: Number(c.dataset.card), page: i, name: c.querySelector('.c-name')?.textContent.trim(), ...rel(c, pg) }))),
      text: document.getElementById('print-root').textContent,
    };
  });
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  fs.writeFileSync(path.join(R.dir, name + '.pdf'), pdf);
  await page.emulateMedia({ media: 'screen' });
  const s = pdf.toString('latin1');
  return { pages: (s.match(/\/Type\s*\/Page(?!s)/g) || []).length, geo, text: geo.text };
}

function validate(R, ics, tag) {
  const wc = R.vKey;
  const expect = Object.entries(MENU).map(([k, v]) => ({ date: expectedDate(wc, k), meal: mealKey(k), names: v }));
  const r = checkIcs(ics.bytes, { fileName: ics.name, mime: ics.mime, expect, settings: CAL });
  R.eq(r.errors, [], `iCal ${tag}: RFC-5545-/Apple-Prüfung ohne Fehler`);
  R.check(r.events.length === Object.keys(MENU).length, `iCal ${tag}: Termine = belegte Mahlzeiten (${Object.keys(MENU).length})`, r.events.length);
  R.check(/^text\/calendar/.test(ics.mime || ''), `iCal ${tag}: MIME text/calendar`, ics.mime);
  R.check(ics.status.includes(ics.name), `iCal ${tag}: Bestätigung nennt Dateiname`, ics.status);
  for (const w of r.warnings) R.friction('iCal', w);
  return { name: ics.name, mime: ics.mime, events: r.events.length, warnings: r.warnings, info: r.info, sample: r.events.slice(0, 3) };
}

function summarizeTaps(taps) {
  const t = taps.filter((x) => !x.typing);
  const by = {};
  for (const x of t) by[x.part] = (by[x.part] || 0) + 1;
  return {
    total: t.length,
    typing: taps.length - t.length,
    perPart: by,
    scrolled: t.filter((x) => x.scrolled).length,
    covered: t.filter((x) => x.covered).map((x) => `${x.label} ← ${x.covered}`),
    small: t.filter((x) => x.w < 43.5 || x.h < 43.5).map((x) => `${x.label} ${x.w}×${x.h}`),
  };
}

function sortObj(o) {
  return Object.fromEntries(Object.keys(o || {}).sort().map((k) => [k, o[k]]));
}

function diffLines(a, b) {
  const A = a.split('\r\n');
  const B = b.split('\r\n');
  const out = [];
  for (let i = 0; i < Math.max(A.length, B.length) && out.length < 8; i++) if (A[i] !== B[i]) out.push(`${i}: «${A[i]}» ≠ «${B[i]}»`);
  return out;
}

// ---------------------------------------------------------------------------------------------
const want = process.argv.slice(2).filter((a) => /^V[12]-(mo|fr)$/.test(a));
const runs = want.length ? want : ['V1-mo', 'V1-fr', 'V2-mo', 'V2-fr'];
fs.mkdirSync(OUT, { recursive: true });
// JOURNEY_APP_ROOT: App aus einem anderen Ordner ausliefern (z. B. sauberer Stand eines Commits:
//   mkdir /tmp/wt && git archive HEAD | tar -x -C /tmp/wt && JOURNEY_APP_ROOT=/tmp/wt node tests/journey/journey.mjs)
const appRoot = process.env.JOURNEY_APP_ROOT ? path.resolve(process.env.JOURNEY_APP_ROOT) : undefined;
const server = await startServer({ port: 0, ...(appRoot ? { root: appRoot } : {}) });
console.log('App aus', appRoot || 'Projektordner', '→', server.url);
const browser = await pw.chromium.launch({ executablePath: CHROME });
const all = [];
for (const r of runs) {
  const [d, v] = r.split('-');
  try {
    all.push(await journey(browser, server, d, v));
  } catch (e) {
    console.error(`[${r}] abgebrochen:`, e);
    all.push({ id: r, failed: [{ what: 'Abbruch', detail: String(e) }], checks: [] });
  }
}
await browser.close();
await server.close();

// Videos nach MP4 (falls ffmpeg vorhanden)
for (const r of all) {
  if (!r.video || !fs.existsSync(r.video)) continue;
  const mp4 = r.video.replace(/\.webm$/, '.mp4');
  const f = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', r.video, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '28', '-movflags', '+faststart', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', mp4]);
  if (f.status === 0) r.mp4 = mp4;
}
fs.writeFileSync(path.join(OUT, 'zusammenfassung.json'), JSON.stringify(all.map(({ tapLog, checks, ...x }) => x), null, 1));
console.log('\n=== Journey ===');
let bad = 0;
for (const r of all) {
  bad += r.failed.length;
  console.log(`${r.failed.length ? 'FEHLER' : 'OK    '} ${r.id}: ${r.checks.length - r.failed.length}/${r.checks.length}${r.failed.length ? ' – ' + r.failed.map((f) => f.what).join('; ') : ''}`);
}
process.exit(bad ? 1 : 0);
