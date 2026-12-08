// Projektweite Prüfungen (Architektur 6.1 «Projekt»)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../../js/version.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const walk = (dir) =>
  fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

test('sw.js: VERSION wie js/version.js, BUILD-Zeile für den Deploy', () => {
  const sw = read('sw.js');
  assert.equal(sw.match(/const VERSION = '([^']+)'/)[1], VERSION);
  assert.ok(sw.includes("const BUILD = 'dev';"));
});

test('PRECACHE vollständig (NFR-11)', () => {
  const sw = read('sw.js');
  const list = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]).filter(Boolean);
  const need = [...walk('js'), ...walk('css'), ...walk('icons'), 'vendor/js-aruco2/cv.js', 'vendor/js-aruco2/aruco.js', 'index.html', 'manifest.webmanifest'].map((p) => p.split(path.sep).join('/'));
  for (const f of need) assert.ok(list.includes(f), 'fehlt in PRECACHE: ' + f);
  for (const f of list) assert.ok(fs.existsSync(path.join(ROOT, f)), 'existiert nicht: ' + f);
});

test('kein Eszett (U+00DF) in App, Tests und Dokumenten', () => {
  const files = ['index.html', 'sw.js', 'manifest.webmanifest', 'README.md', ...walk('js'), ...walk('css'), ...walk('tests').filter((f) => /\.(mjs|js|json|py|txt)$/.test(f) && !f.split(path.sep).includes('out')) /* tests/qa/out: erzeugte, ignorierte Ausgaben */, ...walk('docs').filter((f) => /\.(md|html|css)$/.test(f) && !f.endsWith('PROJEKT-BRIEF.md'))];
  const bad = files.filter((f) => fs.existsSync(path.join(ROOT, f)) && read(f).includes(String.fromCharCode(0xdf)));
  assert.deepEqual(bad, []);
});

test('vendor/js-aruco2 unverändert (SHA-256)', () => {
  const h = (f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'vendor/js-aruco2', f))).digest('hex');
  assert.deepEqual(
    { cv: h('cv.js'), aruco: h('aruco.js') },
    {
      cv: '1cb9e470388b32fbd132dc74d16ade42703126b805b044985418039b9ea8182b',
      aruco: '5fbd6344b8152de381cbe2ff64aa9c285999f15e8492cb092027542fe11d7d54',
    },
  );
});

test('CSP-Meta als erstes Element, ohne fremde Hosts; keine externen URLs im Code', () => {
  const html = read('index.html');
  const head = html.slice(html.indexOf('<head>') + 6).trim();
  assert.ok(head.startsWith('<meta http-equiv="Content-Security-Policy"'));
  const csp = head.match(/content="([^"]+)"/)[1];
  assert.ok(csp.includes("default-src 'self'") && csp.includes("script-src 'self'"));
  assert.ok(!/https?:/.test(csp));
  assert.ok(!/maximum-scale|user-scalable/.test(html));
  for (const f of [...walk('js'), ...walk('css'), 'index.html']) {
    const text = read(f).replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');
    const urls = (text.match(/https?:\/\/[^\s'"`)]+/g) || []).filter((u) => !u.startsWith('https://github.com/goerks/wochentisch'));
    assert.deepEqual(urls, [], f);
  }
  assert.ok(!/\son[a-z]+="/.test(html), 'keine Inline-Handler');
});

test('reine Module ohne DOM-Zugriff (Architektur 1.2)', () => {
  for (const f of ['layout', 'geometry', 'dates', 'ics', 'model', 'store', 'persist', 'scan-logic', 'categories', 'texts', 'html', 'print', 'planweek', 'version']) {
    const src = read(`js/${f}.js`).replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');
    assert.ok(!/\b(document|window|navigator|localStorage)\s*\./.test(src), f);
  }
});

test('Manifest: Name, display, Icons vorhanden', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.name, 'Wochentisch');
  assert.equal(m.display, 'standalone');
  for (const i of m.icons) assert.ok(fs.existsSync(path.join(ROOT, i.src)), i.src);
  const sizes = m.icons.map((i) => i.sizes);
  assert.ok(sizes.includes('192x192') && sizes.includes('512x512'));
});

test('texts.js: keine doppelten Schlüssel (ein späterer Schlüssel würde einen früheren still überschreiben)', () => {
  const keys = [...read('js/texts.js').matchAll(/^  ([A-Za-z0-9_]+):/gm)].map((m) => m[1]);
  const dup = keys.filter((k, i) => keys.indexOf(k) !== i);
  assert.deepEqual(dup, []);
});

test('NFR-34 tapguard.isSecondTap: Doppeltipp auf anderes Element verworfen, gleiches Element und getrennte Tipps erlaubt', async () => {
  const { isSecondTap } = await import('../../js/ui/tapguard.js');
  const p = { x: 100, y: 100, t: 1000, detail: 1, pointerType: 'touch', sig: 'A' };
  assert.equal(isSecondTap(p, { x: 102, y: 101, t: 1090, detail: 1, pointerType: 'touch', sig: 'B' }), true, 'Touch 90 ms, anderes Element');
  assert.equal(isSecondTap(p, { x: 102, y: 101, t: 1150, detail: 2, pointerType: 'touch', sig: 'B' }), true, 'Touch 150 ms');
  assert.equal(isSecondTap(p, { x: 100, y: 100, t: 1090, detail: 1, pointerType: 'touch', sig: 'A' }), false, 'gleiches Element');
  assert.equal(isSecondTap(p, { x: 100, y: 100, t: 1090, detail: 1, pointerType: 'touch', sig: 'B', repeat: true }), false, 'Ausnahme data-repeat (Stepper)');
  assert.equal(isSecondTap(p, { x: 100, y: 100, t: 1700, detail: 1, pointerType: 'touch', sig: 'B' }), false, 'getrennte Tipps');
  assert.equal(isSecondTap(p, { x: 200, y: 100, t: 1090, detail: 1, pointerType: 'touch', sig: 'B' }), false, 'andere Stelle');
  assert.equal(isSecondTap(p, { x: 100, y: 100, t: 1090, detail: 0, pointerType: '', sig: 'B' }), false, 'Tastatur');
  assert.equal(isSecondTap({ ...p, pointerType: 'mouse' }, { x: 100, y: 100, t: 1200, detail: 1, pointerType: 'mouse', sig: 'B' }), false, 'zwei Mausklicks ohne Doppelklick');
  assert.equal(isSecondTap({ ...p, pointerType: 'mouse' }, { x: 100, y: 100, t: 1200, detail: 2, pointerType: 'mouse', sig: 'B' }), true, 'Doppelklick');
});
