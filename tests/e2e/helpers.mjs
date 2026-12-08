// Gemeinsame E2E-Hilfen (Architektur 6.2): Playwright-Bibliothek ohne @playwright/test, node --test.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { startServer, ROOT } from './server.mjs';

const req = createRequire(import.meta.url);
export const pw = (() => {
  try {
    return req('playwright');
  } catch {
    return createRequire(process.env.PLAYWRIGHT_DIR || '/opt/npm-tools/node_modules/')('playwright');
  }
})();
export const CHROME = process.env.CHROME_PATH || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
export const BROWSER = process.env.BROWSER || 'chromium';
export const FIXTURES = path.join(ROOT, 'tests/fixtures');
export const OUT = path.join(ROOT, 'test-results');
export const NOW = new Date('2026-12-09T10:00:00+01:00');

const IOS_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
// B-11: echte iPads (iPadOS ≥ 13) melden sich als «Macintosh»; erkannt werden sie über maxTouchPoints > 1
const IPAD_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';

export const V = {
  V1: { name: 'V1 iPhone 390×844', key: 'V1', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: IOS_UA },
  V2: { name: 'V2 iPad quer 1180×820', key: 'V2', viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true, userAgent: IPAD_UA },
  V3: { name: 'V3 iPad hoch 820×1180', key: 'V3', viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, hasTouch: true, userAgent: IPAD_UA },
};
export const ALL = [V.V1, V.V2, V.V3];

let server = null;
let browser = null;

export async function setup() {
  server = await startServer({ port: Number(process.env.PORT) || 0 });
  const type = pw[BROWSER];
  browser = await type.launch(BROWSER === 'chromium' ? { executablePath: CHROME } : {});
  return { server, browser };
}

export async function teardown() {
  await browser?.close();
  await server?.close();
}

export const baseUrl = () => server.url;

/**
 * Neue App-Sitzung (neuer Kontext = neues Gerät).
 * opts: { sw: 'allow'|'block', installHint: bool, standalone: bool, colorScheme, init: { key: value } (localStorage),
 *   appDefaults: bool (ohne die Test-Merker weekView/calendarGuideOff, E-D40) }
 */
export async function openApp(vp, opts = {}) {
  const ctx = await browser.newContext({
    viewport: vp.viewport,
    deviceScaleFactor: vp.deviceScaleFactor,
    isMobile: BROWSER === 'chromium' ? !!vp.isMobile : undefined,
    hasTouch: vp.hasTouch,
    userAgent: vp.userAgent,
    locale: 'de-CH',
    timezoneId: 'Europe/Zurich',
    serviceWorkers: opts.sw || 'block',
    acceptDownloads: true,
    colorScheme: opts.colorScheme || 'light',
    reducedMotion: 'reduce',
  });
  const errors = [];
  const foreign = [];
  const origin = new URL(server.url).origin;
  ctx.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(origin) && !u.startsWith('blob:') && !u.startsWith('data:')) foreign.push(u);
  });
  await ctx.addInitScript(
    ({ hint, standalone, init, ipad, appDefaults }) => {
      if (ipad) Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5, configurable: true });
      // Druck zählen statt Dialog öffnen
      window.__printCount = 0;
      window.print = () => {
        window.__printCount++;
        // Druckdialog nachbilden: «beforeprint» wie ein echter Browser (sonst erscheint nach 1,5 s der Ausweg
        // «Drucken hat nicht geklappt?»), «afterprint» sofort wie iOS-Safari/Firefox – der Druckbereich muss erhalten bleiben.
        window.dispatchEvent(new Event('beforeprint'));
        window.dispatchEvent(new Event('afterprint'));
      };
      try {
        if (!hint && !localStorage.getItem('wochentisch:ui')) localStorage.setItem('wochentisch:ui', JSON.stringify({ installHintUntil: '2099-01-01' }));
        for (const [k, v] of Object.entries(init || {})) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
      } catch {
        /* about:blank */
      }
      // Iteration 3 (E-D40): bestehende Flows laufen in der Ansicht «Tage» und ohne Anleitung «In den Familienkalender».
      // Fehlen die Merker in wochentisch:ui, werden sie beim Schreiben ergänzt (die App selbst bleibt unverändert).
      if (!appDefaults) {
        const W = { weekView: 'tage', calendarGuideOff: true };
        const orig = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) {
          if (k === 'wochentisch:ui') {
            try {
              const o = JSON.parse(v);
              for (const [a, b] of Object.entries(W)) if (!(a in o)) o[a] = b;
              v = JSON.stringify(o);
            } catch {
              /* unverändert */
            }
          }
          return orig.call(this, k, v);
        };
        try {
          const cur = localStorage.getItem('wochentisch:ui');
          localStorage.setItem('wochentisch:ui', cur === null ? JSON.stringify({}) : cur);
        } catch {
          /* about:blank */
        }
      }

      if (standalone) {
        const mm = window.matchMedia.bind(window);
        window.matchMedia = (q) => (q.includes('display-mode: standalone') ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : mm(q));
      }
    },
    { hint: !!opts.installHint, standalone: !!opts.standalone, init: opts.init || {}, ipad: /Macintosh/.test(vp.userAgent || ''), appDefaults: !!opts.appDefaults },
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push('console.error: ' + m.text());
  });
  await page.clock.setFixedTime(NOW);
  const app = {
    ctx,
    page,
    errors,
    foreign,
    vp,
    async goto(hash = '') {
      await page.goto(server.url + '/' + hash);
      await page.waitForSelector('body[data-view]');
    },
    /** Globale Prüfungen am Ende jedes Flows */
    async finish() {
      assert.deepEqual(errors, [], 'Konsolenfehler');
      assert.deepEqual(foreign, [], 'Requests an fremde Origins');
      await ctx.close();
    },
  };
  return app;
}

// ---------- Bedienung (nur getByRole) ----------

export const btn = (page, name, exact = true) => page.getByRole('button', { name, exact });
export const field = (page, name) => page.getByRole('group', { name, exact: true });
export const dialog = (page, name) => page.getByRole('dialog', { name });

/** Namen der Gerichte in einem Feld (Reihenfolge). */
export async function fieldNames(page, name) {
  return field(page, name)
    .locator('li.chip .nm')
    .evaluateAll((els) => els.map((e) => (e.firstChild ? e.firstChild.textContent : e.textContent).trim()));
}

export async function closeWelcome(page) {
  await btn(page, 'Willkommen schliessen').click();
  await page.getByRole('heading', { name: 'Willkommen bei Wochentisch' }).waitFor({ state: 'detached' });
}

/** Gericht(e) per Auswahldialog hinzufügen. */
export async function addDishes(page, fieldName, dishes) {
  await btn(page, 'Hinzufügen: ' + fieldName).click();
  const dlg = dialog(page, fieldName);
  await dlg.waitFor();
  for (const d of dishes) {
    await dlg.getByRole('searchbox', { name: 'Gericht suchen' }).fill(d);
    await dlg.getByRole('button', { name: d, exact: true }).click();
  }
  await dlg.getByRole('button', { name: 'Fertig' }).click();
  await dlg.waitFor({ state: 'detached' });
}

export async function weekAction(page, name) {
  await btn(page, 'Wochenaktionen').click();
  const d = dialog(page, 'Wochenaktionen');
  await d.waitFor();
  await d.getByRole('button', { name, exact: true }).click();
}

const VIEW = { Woche: 'woche', Gerichte: 'gerichte', Scannen: 'scannen', Drucken: 'drucken', Mehr: 'mehr' };
export async function nav(page, name) {
  await page.getByRole('navigation', { name: 'Hauptbereiche' }).getByRole('link', { name, exact: true }).click();
  await page.waitForSelector(`body[data-view="${VIEW[name]}"]`);
}

export async function heading1(page) {
  await page.waitForTimeout(0);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));
  return (await page.locator('h1').first().textContent()).trim();
}

/** Seite in den Zustand bringen: Daten direkt setzen (nur für Vorbedingungen). */
export async function seed(page, fn, arg) {
  await page.evaluate(fn, arg);
  await page.reload();
  await page.waitForSelector('body[data-view]');
}

/** Gespeicherten Zustand lesen. */
export async function stored(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('wochentisch:data') || 'null'));
}

/** Vorbedingung «KW 50 mit Vorlage Beispielwoche» über die Oberfläche. */
export async function applySample(page) {
  await weekAction(page, 'Vorlage anwenden');
  const d = dialog(page, 'Vorlage anwenden');
  await d.getByRole('button', { name: /Beispielwoche/ }).click();
  await d.waitFor({ state: 'detached' });
}

export async function noHorizontalScroll(page) {
  const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, msw: document.getElementById('main').scrollWidth, mcw: document.getElementById('main').clientWidth }));
  assert.ok(r.sw <= r.cw && r.msw <= r.mcw, `horizontales Scrollen: ${JSON.stringify(r)}`);
}

/** NFR-16: alle sichtbaren Bedienelemente ≥ 44×44 CSS-px. */
export async function touchTargets(page, scope = 'body') {
  const small = await page.evaluate((scope) => {
    const out = [];
    for (const el of document.querySelectorAll(`${scope} button, ${scope} a, ${scope} [role=button], ${scope} [role=radio], ${scope} input:not([type=hidden])`)) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const st = getComputedStyle(el);
      if (st.visibility === 'hidden' || el.closest('[hidden], [inert]')) continue;
      let w = r.width;
      let h = r.height;
      if (el.matches('input[type=radio], input[type=checkbox]')) {
        const l = el.closest('label');
        if (l) {
          const lr = l.getBoundingClientRect();
          w = lr.width;
          h = lr.height;
        }
      }
      if (el.closest('.prose, .foot') && el.tagName === 'A') continue; // Textlinks im Fliesstext (WCAG 2.5.8 Ausnahme «inline»)
      if (w < 43.5 || h < 43.5) out.push(`${el.tagName} «${el.getAttribute('aria-label') || el.textContent.trim().slice(0, 30)}» ${Math.round(w)}×${Math.round(h)}`);
    }
    return out;
  }, scope);
  assert.deepEqual(small, [], 'Touch-Ziele < 44 px');
}

export async function screenshot(page, name) {
  fs.mkdirSync(OUT, { recursive: true });
  await page.screenshot({ path: path.join(OUT, name + '.png') });
}

/** Wählt eine Datei über einen Knopf, der die Dateiauswahl öffnet. */
export async function chooseFile(page, buttonName, file) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), btn(page, buttonName).click()]);
  await chooser.setFiles(file);
}

export const fixture = (n) => path.join(FIXTURES, n);

/**
 * Vorbedingung herstellen (S0 + Operationen), ohne Oberfläche. ops:
 * ['add', date, meal, name] · ['template', name, start] · ['dish', name, cat] · ['blanks', n] · ['setting', key, value] · ['saveTemplate', name, start]
 */
export async function seedState(page, ops, prefs = { welcomeDone: true, installHintUntil: '2099-01-01', guidePrintSeen: true, guideScanSeen: true }) {
  await page.evaluate(
    async ({ ops, prefs }) => {
      const model = await import('/js/model.js');
      const St = await import('/js/store.js');
      const s = model.sampleState();
      const id = (n) => s.dishes.find((d) => d.name === n).id;
      for (const [op, ...a] of ops) {
        if (op === 'add') St.addToMeal(s, a[0], a[1], id(a[2]));
        else if (op === 'template') St.applyTemplate(s, s.templates.find((t) => t.name === a[0]).id, a[1], 'replace');
        else if (op === 'dish') St.createDish(s, { name: a[0], cat: a[1] });
        else if (op === 'blanks') St.reserveBlanks(s, a[0]);
        else if (op === 'setting') St.updateSettings(s, { [a[0]]: a[1] });
        else if (op === 'saveTemplate') St.saveTemplate(s, a[0], St.getPeriodItems(s, a[1]));
      }
      localStorage.setItem('wochentisch:data', JSON.stringify(s));
      localStorage.setItem('wochentisch:ui', JSON.stringify(prefs));
    },
    { ops, prefs },
  );
  await page.reload();
  await page.waitForSelector('body[data-view]');
}

/** Namen aller belegten Felder der angezeigten Woche { 'Montag Mittag': [...] } */
export async function weekContent(page) {
  return page.evaluate(() => {
    const out = {};
    for (const f of document.querySelectorAll('[data-field]')) {
      const names = [...f.querySelectorAll('li.chip .nm')].map((e) => (e.firstChild ? e.firstChild.textContent : e.textContent).trim());
      if (names.length) out[f.getAttribute('aria-label')] = names;
    }
    return out;
  });
}
