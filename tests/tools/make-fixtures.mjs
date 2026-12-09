// Erzeugt synthetische Scan-Fotos aus der echten Druckseite (js/print.js + css/print.css).
// Aufruf: node tests/tools/make-fixtures.mjs [szenen.json] [--only name]
// Ausgabe: tests/fixtures/<name>.jpg + <name>.truth.json (erwartete Felder).
// Keine echten Fotos, keine Personen, keine Wohnräume: Hintergrund ist ein CSS-Verlauf.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'tests/fixtures');
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = createRequire(process.env.PLAYWRIGHT_DIR || '/opt/npm-tools/node_modules/')('playwright'); }

const args = process.argv.slice(2);
const scenesFile = args.find((a) => a.endsWith('.json')) || path.join(ROOT, 'tests/tools/scenes.json');
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const SCENES = JSON.parse(fs.readFileSync(scenesFile, 'utf8')).filter((s) => !only || s.name === only);
fs.mkdirSync(OUT, { recursive: true });

// ---------- kleiner statischer Server (nur Projektordner + zwei Hilfsseiten) ----------
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png' };
const PAGES = { '/__scene.html': sceneHtml(), '/__warp.html': warpHtml() };
const flat = new Map();
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (PAGES[u.pathname]) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(PAGES[u.pathname]); }
  if (u.pathname.startsWith('/__flat/')) { res.writeHead(200, { 'content-type': 'image/png' }); return res.end(flat.get(path.basename(u.pathname))); }
  const f = path.join(ROOT, path.normalize(decodeURIComponent(u.pathname)));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  res.end(fs.readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const chrome = process.env.CHROME_PATH || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
const browser = await pw.chromium.launch({ executablePath: chrome });

for (const sc of SCENES) {
  // 1) Flache Seite (A4 quer) mit platzierten Kärtchen, ca. 12 px/mm
  const p1 = await browser.newPage({ viewport: { width: 1123, height: 794 }, deviceScaleFactor: 3.2 });
  await p1.goto(`${base}/__scene.html#${encodeURIComponent(JSON.stringify(sc))}`);
  await p1.waitForFunction(() => window.__ready === true);
  flat.set(sc.name.replace(/\//g, '__') + '.png', await p1.locator('#scene').screenshot({ omitBackground: !!sc.noRaster }));
  await p1.close();

  // 2) Perspektive per CSS-3D-Transform auf Holztisch-Verlauf, Ausgabe W×H Pixel
  const [W, H] = sc.size || [4000, 3000];
  const p2 = await browser.newPage({ viewport: { width: W / 4, height: H / 4 }, deviceScaleFactor: 4 });
  await p2.goto(`${base}/__warp.html#${encodeURIComponent(JSON.stringify({ ...sc, img: `/__flat/${sc.name.replace(/\//g, '__')}.png` }))}`);
  await p2.waitForFunction(() => window.__ready === true);
  const shot = await p2.screenshot({ type: 'png' });

  // 3) Licht, Rauschen, Unschärfe, Zuschnitt, Graustufen, JPEG (Canvas im Browser)
  const b64 = await p2.evaluate(postProcess, { png: shot.toString('base64'), sc });
  await p2.close();
  let jpeg = Buffer.from(b64, 'base64');
  if (sc.exifOrientation) jpeg = withExifOrientation(jpeg, sc.exifOrientation);
  fs.mkdirSync(path.dirname(path.join(OUT, sc.name)), { recursive: true });
  fs.writeFileSync(path.join(OUT, sc.name + '.jpg'), jpeg);
  fs.writeFileSync(path.join(OUT, sc.name + '.truth.json'), JSON.stringify({ expect: sc.expect ?? null, outside: sc.outsideCount ?? 0, missingCorners: sc.missingCorners ?? [] }, null, 2) + '\n');
  console.log('erzeugt', sc.name);
}
await browser.close();
server.close();

// ---------- im Browser ausgeführt ----------
async function postProcess({ png, sc }) {
  const bytes = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
  const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  const cr = sc.crop || [0, 0, bmp.width, bmp.height]; // [x, y, w, h] in Pixeln
  const c = new OffscreenCanvas(cr[2], cr[3]);
  const x = c.getContext('2d');
  x.filter = `blur(${sc.blur ?? 1.2}px)`;
  x.drawImage(bmp, -cr[0], -cr[1]);
  x.filter = 'none';
  const id = x.getImageData(0, 0, c.width, c.height);
  const d = id.data;
  const [lr, lg, lb] = sc.light || [1, 0.93, 0.8]; // warmes Licht
  const n = sc.noise ?? 6;
  let seed = sc.seed ?? 42;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < d.length; i += 4) {
    const px = (i / 4) % c.width;
    const shade = 0.8 + 0.2 * (px / c.width); // Helligkeitsverlauf
    const e = (rnd() + rnd() + rnd() - 1.5) * 2 * n;
    let r = d[i] * lr * shade + e, g = d[i + 1] * lg * shade + e, b = d[i + 2] * lb * shade + e;
    if (sc.gray) r = g = b = 0.299 * r + 0.587 * g + 0.114 * b;
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
  x.putImageData(id, 0, 0);
  let out = c;
  if (sc.exifOrientation === 6) { // gespeicherte Pixel = Anzeige 90° gegen den Uhrzeigersinn
    out = new OffscreenCanvas(c.height, c.width);
    const o = out.getContext('2d');
    o.translate(0, c.width); o.rotate(-Math.PI / 2); o.drawImage(c, 0, 0);
  }
  const blob = await out.convertToBlob({ type: 'image/jpeg', quality: sc.quality ?? 0.5 });
  const buf = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(s);
}

// ---------- Hilfsseiten ----------
function sceneHtml() {
  return `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/css/print.css">
<style>html,body{margin:0;background:#fff} #scene{position:relative;width:297mm;height:210mm;background:#fff;overflow:hidden}</style>
<script src="/vendor/js-aruco2/cv.js"></script><script src="/vendor/js-aruco2/aruco.js"></script>
<div id="scene"></div><script type="module">
import { rasterPage, cardHtml } from '/js/print.js';
const sc = JSON.parse(decodeURIComponent(location.hash.slice(1)));
const scene = document.getElementById('scene');
if (!sc.noRaster) scene.innerHTML = rasterPage(sc.weekStart);
else { scene.innerHTML = '<section class="pg land" style="background:transparent"></section>'; scene.style.background = 'transparent'; document.documentElement.style.background = document.body.style.background = 'transparent'; }
const host = scene.querySelector('section') || scene;
for (const c of sc.cards || []) {
  const t = document.createElement('div');
  t.innerHTML = cardHtml({ card: c.id, name: c.name || 'Gericht ' + c.id, cat: c.cat || 'haupt', blank: !!c.blank }, c.x, c.y);
  const el = t.firstElementChild;
  if (c.rot || c.scale) { el.style.transformOrigin = 'center'; el.style.transform = (c.rot ? 'rotate(' + c.rot + 'deg)' : '') + (c.scale ? ' scale(' + c.scale + ')' : ''); }
  host.appendChild(el);
}
if (sc.laser) { // Schwarzweiss-Laserdruck: Seite in Graustufen, Flächentönung als Punktraster (≈ 8 % Deckung)
  scene.style.filter = 'grayscale(1) contrast(1.08)';
  for (const t of scene.querySelectorAll('.r-cell.wrap-end')) t.style.background = 'radial-gradient(circle, #000 0.075mm, transparent 0.09mm) 0 0 / 0.5mm 0.5mm';
}
for (const o of sc.occlude || []) { // z. B. Teller über einer Ecke
  const d = document.createElement('div');
  Object.assign(d.style, { position: 'absolute', left: o.x + 'mm', top: o.y + 'mm', width: o.w + 'mm', height: o.h + 'mm', background: o.color || '#e8e4dc', borderRadius: '50%' });
  host.appendChild(d);
}
window.__ready = true;
</script>`;
}

function warpHtml() {
  return `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;height:100%;overflow:hidden}
body{background:linear-gradient(100deg,#8a5a32,#a0703f 40%,#7b4f2b);perspective:var(--p,1400px)}
img{position:absolute;left:50%;top:50%;width:var(--w,70vw);translate:-50% -50%;transform:var(--t);box-shadow:0 .5vw 1.5vw rgba(0,0,0,.35)}
</style><body><script type="module">
const sc = JSON.parse(decodeURIComponent(location.hash.slice(1)));
const img = new Image(); img.src = sc.img; document.body.append(img);
document.body.style.setProperty('--w', (sc.width ?? 70) + 'vw');
document.body.style.setProperty('--p', (sc.perspective ?? 1400) + 'px');
img.style.setProperty('--t', 'rotateX(' + (sc.tilt ?? 25) + 'deg) rotateZ(' + (sc.rotate ?? 10) + 'deg) translate(' + ((sc.shift || [])[0] ?? 0) + 'vw,' + ((sc.shift || [])[1] ?? 0) + 'vh)');
if (sc.noRaster) img.style.boxShadow = 'none';
await img.decode();
window.__ready = true;
</script>`;
}

/** Fügt nach dem SOI-Marker ein minimales EXIF-APP1-Segment mit Orientation ein. */
function withExifOrientation(jpeg, orientation) {
  const tiff = Buffer.from([0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0]);
  const payload = Buffer.concat([Buffer.from('Exif\0\0', 'binary'), tiff]);
  const len = payload.length + 2;
  return Buffer.concat([jpeg.subarray(0, 2), Buffer.from([0xff, 0xe1, len >> 8, len & 255]), payload, jpeg.subarray(2)]);
}
