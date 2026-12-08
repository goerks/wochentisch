// QA-Hilfen des Testers (unabhängig von tests/e2e/helpers.mjs).
// Server wie anforderungen.md 5.1: python3 -m http.server im Projektordner.
// Prüfungen sind «weich»: jede Abweichung wird protokolliert, der Flow läuft weiter.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const SHOTS = path.join(ROOT, 'tests/qa/out/shots'); // erzeugte Screenshots (ignoriert); ausgewählte liegen in docs/qa/
export const TMP = path.join(ROOT, 'tests/qa/out');
export const FIX = (n) => path.join(ROOT, 'tests/fixtures', n);
export const QFIX = (n) => path.join(ROOT, 'tests/qa/fixtures', n);
fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const req = createRequire('/opt/npm-tools/node_modules/');
export const pw = req('playwright');
export const NOW = '2026-12-09T10:00:00+01:00';

const IOS_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
const IPAD_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';

export const VPS = {
  V1: { key: 'V1', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: IOS_UA },
  V2: { key: 'V2', viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true, userAgent: IPAD_UA },
  V3: { key: 'V3', viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, hasTouch: true, userAgent: IPAD_UA },
};

// ---------- Ergebnisprotokoll ----------
export const results = [];
let current = null;
export function begin(flow, variant) {
  current = { flow, variant, checks: [], notes: [] };
  results.push(current);
  return current;
}
export function check(ok, what, detail) {
  if (!current) begin("Allgemein", "-");
  current.checks.push({ ok: !!ok, what, detail: ok ? undefined : detail });
  if (!ok) console.log(`  FEHLER [${current.flow} ${current.variant}] ${what}${detail !== undefined ? ' → ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''}`);
  return !!ok;
}
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);
export const eq = (a, b, what) => check(JSON.stringify(canon(a)) === JSON.stringify(canon(b)), what, { erwartet: b, tatsaechlich: a });
export const note = (s) => current.notes.push(s);
export async function step(what, fn) {
  try {
    return await fn();
  } catch (e) {
    check(false, what + ' (Ausnahme)', String(e.message || e).split('\n')[0].slice(0, 300));
    return undefined;
  }
}
export function saveResults(name) {
  fs.writeFileSync(path.join(TMP, name + '.json'), JSON.stringify(results, null, 1));
  let bad = 0;
  for (const r of results) {
    const f = r.checks.filter((c) => !c.ok).length;
    bad += f;
    console.log(`${f ? 'FEHLER' : 'OK    '} ${r.flow} ${r.variant}: ${r.checks.length - f}/${r.checks.length}`);
  }
  return bad;
}

// ---------- Server / Browser ----------
async function freePort() {
  return new Promise((res) => {
    const s = net.createServer();
    s.listen(0, () => {
      const p = s.address().port;
      s.close(() => res(p));
    });
  });
}
export async function startServer() {
  const port = await freePort();
  const proc = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  process.on('exit', () => proc.kill());
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(130));
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/index.html`);
      if (r.ok) break;
    } catch {
      /* warten */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  return { url: `http://localhost:${port}`, close: () => proc.kill() };
}

export async function launch() {
  return pw.chromium.launch({ executablePath: '/usr/bin/google-chrome' });
}

/**
 * Neuer Kontext = neues Gerät. opts: { scheme, sw, now, standalone, init(localStorage), reduced }
 */
export async function openApp(browser, server, vpKey, opts = {}) {
  const vp = VPS[vpKey];
  const ctx = await browser.newContext({
    viewport: vp.viewport,
    deviceScaleFactor: vp.deviceScaleFactor,
    isMobile: !!vp.isMobile,
    hasTouch: vp.hasTouch,
    userAgent: opts.ua || vp.userAgent,
    locale: 'de-CH',
    timezoneId: 'Europe/Zurich',
    colorScheme: opts.scheme || 'light',
    reducedMotion: opts.reduced || 'no-preference',
    serviceWorkers: opts.sw ? 'allow' : 'block',
    acceptDownloads: true,
  });
  const log = { errors: [], requests: [], foreign: [], failed: [] };
  const origin = new URL(server.url).origin;
  ctx.on('request', (r) => {
    const u = r.url();
    log.requests.push(u);
    if (!u.startsWith(origin) && !/^(blob|data):/.test(u)) log.foreign.push(u);
  });
  ctx.on('requestfailed', (r) => log.failed.push(r.url() + ' ' + (r.failure()?.errorText || '')));
  await ctx.addInitScript(
    ({ standalone, init, ipad, appDefaults }) => {
      if (ipad) Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 });
      window.__prints = 0;
      window.print = () => {
        window.__prints++;
        // (Entwicklung, E-D51) Druckdialog nachbilden: «beforeprint» wie ein echter Browser (sonst erscheint nach 1,5 s der Ausweg
        // «Drucken hat nicht geklappt?»), «afterprint» sofort wie iOS-Safari/Firefox – der Druckbereich muss erhalten bleiben.
        window.dispatchEvent(new Event('beforeprint'));
        window.dispatchEvent(new Event('afterprint'));
      };
      try {
        for (const [k, v] of Object.entries(init || {})) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
      } catch {
        /* */
      }
      // (Entwicklung, Iteration 3, E-D40): bestehende Flows laufen in der Ansicht «Tage» und ohne Anleitung «In den Familienkalender».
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
        window.matchMedia = (q) => (q.includes('standalone') ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q));
        Object.defineProperty(navigator, 'standalone', { get: () => true });
      }
    },
    { standalone: !!opts.standalone, init: opts.init || {}, ipad: vpKey !== 'V1', appDefaults: !!opts.appDefaults },
  );
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', (e) => log.errors.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && log.errors.push('console: ' + m.text()));
  await page.clock.setFixedTime(new Date(opts.now || NOW));
  const a = {
    ctx,
    page,
    log,
    vp: vpKey,
    scheme: opts.scheme || 'light',
    async go(hash = '') {
      await page.goto(server.url + '/' + hash);
      await page.waitForSelector('body[data-view]');
      await page.waitForTimeout(50);
    },
    async reload() {
      await page.reload();
      await page.waitForSelector('body[data-view]');
      await page.waitForTimeout(50);
    },
    async shot(name) {
      const f = `${name}-${vpKey}${a.scheme === 'dark' ? '-dunkel' : ''}.png`;
      await page.waitForTimeout(120);
      await page.screenshot({ path: path.join(SHOTS, f) });
      return 'tests/qa/out/shots/' + f;
    },
    async close() {
      check(log.errors.length === 0, 'keine Konsolenfehler', log.errors.slice(0, 5));
      check(log.foreign.length === 0, 'keine Requests an fremde Origins', log.foreign.slice(0, 5));
      await ctx.close();
    },
  };
  return a;
}

// ---------- Bedienung über Rolle + Name ----------
export const B = (p, name, exact = true) => p.getByRole('button', { name, exact });
export const D = (p, name) => p.getByRole('dialog', { name });
export const G = (p, name) => p.getByRole('group', { name, exact: true });

export async function h1(page) {
  await page.waitForTimeout(30);
  return (await page.locator('h1').first().innerText()).replace(/\s+/g, ' ').trim();
}

export async function navTo(page, name) {
  await page.getByRole('navigation', { name: 'Hauptbereiche' }).getByRole('link', { name, exact: true }).click();
  await page.waitForTimeout(80);
}

export async function closeGuideIfOpen(page, name) {
  const d = page.getByRole('dialog', { name });
  if (await d.count()) {
    await d.getByRole('button', { name: 'Anleitung schliessen' }).first().click();
    await d.waitFor({ state: 'detached' });
  }
}

export async function closeWelcomeIfOpen(page) {
  const b = B(page, 'Willkommen schliessen');
  if (await b.count()) await b.first().click();
  await page.waitForTimeout(50);
}

/** Gerichtnamen pro Feld der angezeigten Woche (über Rolle group, Namen aus sichtbarem Text). */
export async function weekContent(page) {
  return page.evaluate(() => {
    const out = {};
    for (const g of document.querySelectorAll('[role=group][aria-label]')) {
      const names = [...g.querySelectorAll('li .nm')].map((e) => (e.firstChild ? e.firstChild.textContent : e.textContent).trim());
      if (names.length) out[g.getAttribute('aria-label')] = names;
    }
    return out;
  });
}
export async function fieldNames(page, name) {
  return (await weekContent(page))[name] || [];
}

export async function addViaPicker(page, fieldName, dishes, search = null) {
  await B(page, 'Hinzufügen: ' + fieldName).click();
  const d = D(page, fieldName);
  await d.waitFor();
  for (const n of dishes) {
    await d.getByRole('searchbox').fill(search || n);
    await d.getByRole('button', { name: n, exact: true }).first().click();
  }
  await d.getByRole('button', { name: 'Fertig' }).click();
  await d.waitFor({ state: 'detached' });
}

export async function weekAction(page, name) {
  await B(page, 'Wochenaktionen').click();
  const d = D(page, 'Wochenaktionen');
  await d.waitFor();
  await d.getByRole('button', { name, exact: true }).click();
  await page.waitForTimeout(60);
}

export async function stored(page) {
  return page.evaluate(() => localStorage.getItem('wochentisch:data'));
}

export async function noHScroll(page) {
  const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  return check(r.sw <= r.cw, 'kein horizontales Scrollen', r);
}

/** Text-Überlauf: Elemente mit abgeschnittenem Text (scrollWidth > clientWidth bei overflow hidden/ellipsis). */
export async function clippedTexts(page, scope = 'body') {
  return page.evaluate((scope) => {
    const out = [];
    for (const el of document.querySelectorAll(scope + ' *')) {
      if (!el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden') continue;
      if (el.closest('.vh, [hidden]')) continue;
      if ((st.overflowX === 'hidden' || st.textOverflow === 'ellipsis' || st.overflow === 'hidden') && el.scrollWidth > el.clientWidth + 1) out.push(el.textContent.trim().slice(0, 60));
    }
    return out;
  }, scope);
}

/** Touch-Ziele < 44 px im sichtbaren Bereich (eigene Implementierung). */
export async function smallTargets(page, scope = 'body') {
  return page.evaluate((scope) => {
    const out = [];
    for (const el of document.querySelectorAll(`${scope} button, ${scope} a[href], ${scope} [role=button], ${scope} [role=radio], ${scope} [role=link], ${scope} input:not([type=hidden]), ${scope} select, ${scope} summary`)) {
      if (el.closest('[hidden], [inert], .vh')) continue;
      const st = getComputedStyle(el);
      if (st.visibility === 'hidden' || st.display === 'none') continue;
      let r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (el.matches('input[type=radio], input[type=checkbox]')) {
        const l = el.closest('label') || (el.id && document.querySelector(`label[for="${el.id}"]`));
        if (l) r = l.getBoundingClientRect();
      }
      // Fliesstext-Links ausgenommen (WCAG 2.5.8 «inline»)
      if (el.tagName === 'A' && getComputedStyle(el).display === 'inline') continue;
      if (r.width < 44 || r.height < 44) out.push(`${el.tagName.toLowerCase()} «${(el.getAttribute('aria-label') || el.textContent || el.name || '').trim().replace(/\s+/g, ' ').slice(0, 40)}» ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
    return [...new Set(out)];
  }, scope);
}

/** Kontrast aller sichtbaren Textknoten (WCAG), Hintergrund über Vorfahren ermittelt. */
export async function contrastIssues(page, scope = 'body') {
  return page.evaluate((scope) => {
    const parse = (c) => {
      const m = c.match(/rgba?\(([^)]+)\)/);
      if (!m) {
        const cv = document.createElement('canvas').getContext('2d');
        cv.fillStyle = c;
        const s = cv.fillStyle;
        if (s.startsWith('#')) return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), 1];
        return parse(s);
      }
      const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
      return [p[0], p[1], p[2], p[3] === undefined ? 1 : p[3]];
    };
    const lum = ([r, g, b]) => {
      const f = (v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const blend = (fg, bg) => [0, 1, 2].map((i) => fg[i] * fg[3] + bg[i] * (1 - fg[3])).concat(1);
    const bgOf = (el) => {
      const stack = [];
      for (let e = el; e; e = e.parentElement) {
        const st = getComputedStyle(e);
        if (st.backgroundImage && st.backgroundImage !== 'none') return null; // unbestimmt
        const c = parse(st.backgroundColor);
        if (c[3] > 0) stack.push(c);
        if (c[3] >= 1) break;
      }
      let bg = [255, 255, 255, 1];
      if (!stack.length || stack[stack.length - 1][3] < 1) bg = parse(getComputedStyle(document.documentElement).backgroundColor)[3] ? parse(getComputedStyle(document.documentElement).backgroundColor) : bg;
      for (let i = stack.length - 1; i >= 0; i--) bg = blend(stack[i], bg);
      return bg;
    };
    const out = [];
    const walker = document.createTreeWalker(document.querySelector(scope) || document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (!n.textContent.trim()) continue;
      const el = n.parentElement;
      if (seen.has(el)) continue;
      seen.add(el);
      if (el.closest('.vh, [hidden], svg, [aria-hidden=true] .vh')) continue;
      const st = getComputedStyle(el);
      if (st.visibility === 'hidden' || st.display === 'none' || Number(st.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) continue;
      if (el.closest('button[disabled], [aria-disabled=true], :disabled')) continue; // WCAG: deaktivierte Elemente ausgenommen
      const bg = bgOf(el);
      if (!bg) continue;
      let fg = parse(st.color);
      // Opazität der Vorfahren
      let op = 1;
      for (let e = el; e; e = e.parentElement) op *= Number(getComputedStyle(e).opacity);
      fg = [fg[0], fg[1], fg[2], fg[3] * op];
      fg = blend(fg, bg);
      const L1 = lum(fg);
      const L2 = lum(bg);
      const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      const size = parseFloat(st.fontSize);
      const bold = Number(st.fontWeight) >= 700;
      const large = size >= 24 || (bold && size >= 18.66);
      const need = large ? 3 : 4.5;
      if (ratio < need) out.push({ text: n.textContent.trim().slice(0, 40), ratio: Math.round(ratio * 100) / 100, need, fg: st.color, size });
    }
    return out;
  }, scope);
}

export async function download(page, trigger) {
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), trigger()]);
  const p = path.join(TMP, dl.suggestedFilename());
  await dl.saveAs(p);
  return { name: dl.suggestedFilename(), text: fs.readFileSync(p, 'utf8'), path: p };
}

export async function chooseFile(page, buttonName, file) {
  const [ch] = await Promise.all([page.waitForEvent('filechooser', { timeout: 5000 }), B(page, buttonName).first().click()]);
  await ch.setFiles(file);
}

/** Vorbedingung über die echte Datenlogik herstellen (nur Setup, nicht Prüfgegenstand). */
export async function seed(page, ops, prefs = { welcomeDone: true, installHintUntil: '2099-01-01', guidePrintSeen: true, guideScanSeen: true }) {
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
      }
      localStorage.setItem('wochentisch:data', JSON.stringify(s));
      if (prefs) localStorage.setItem('wochentisch:ui', JSON.stringify(prefs));
    },
    { ops, prefs },
  );
  await page.reload();
  await page.waitForSelector('body[data-view]');
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function scanFile(p, file) {
  await navTo(p, 'Scannen');
  await closeGuideIfOpen(p, 'Anleitung Scannen');
  const t0 = Date.now();
  await chooseFile(p, 'Aus Fotos wählen', file);
  let sawProgress = false;
  for (let i = 0; i < 300; i++) {
    const s = await p.evaluate(() => document.body.dataset.scanState);
    if (s === 'working') sawProgress = true;
    if (s && s !== 'working' && s !== 'idle') break;
    await p.waitForTimeout(25);
  }
  return { ms: Date.now() - t0, sawProgress, state: await p.evaluate(() => document.body.dataset.scanState) };
}
/** Erkannte Woche aus der Prüfansicht (Text je Zeile der Tabelle). */
export async function reviewTable(p) {
  return p.evaluate(() => {
    const t = document.querySelector('[role=table][aria-label="Erkannte Woche"], table');
    if (!t) return null;
    const out = { cells: [] };
    for (const c of t.querySelectorAll('[role=cell], td, [role=rowheader], th')) out.cells.push({ label: c.getAttribute('aria-label') || '', text: c.innerText.replace(/\s+/g, ' ').trim() });
    out.text = t.innerText;
    return out;
  });
}

