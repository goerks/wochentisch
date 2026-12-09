// Erzeugt tests/tools/scenes.json: Szenen für F5/F6 und den Fixture-Satz NFR-07 (fester Seed).
// Positionen aus js/layout.js (cardSlotPosition), damit Layout-Änderungen einfliessen.
// Aufruf: node tests/tools/make-scenes.mjs
// Schreibt zusätzlich scenes-toenung.json: Prüfsatz «getöntes Ende-Feld» (visuelle-hilfen.md § 1.6), Ausgabe tests/fixtures/toenung/.
import fs from 'node:fs';
import { cardSlotPosition, cellAt, CARD, RASTER } from '../../js/layout.js';
import { SAMPLE } from '../../js/model.js';

const NAMES = Object.entries(SAMPLE).flatMap(([cat, names]) => names.map((name) => ({ name, cat })));
const dish = (id) => NAMES[id] || { name: 'Gericht ' + id, cat: 'spezial' };
const r2 = (v) => Math.round(v * 100) / 100;
const at = (id, d, m, k, extra = {}) => {
  const p = cardSlotPosition(d, m, k);
  return { id, x: r2(p.x), y: r2(p.y), ...dish(id), ...extra };
};

const F5 = [
  at(0, 0, 'M', 0), at(22, 0, 'M', 1),
  at(10, 1, 'A', 0), at(21, 1, 'A', 1),
  at(7, 2, 'M', 0), at(17, 2, 'M', 1), at(23, 2, 'M', 2),
  at(36, 3, 'M', 0, { blank: true }),
  at(3, 4, 'A', 0),
  at(200, 5, 'M', 0, { name: 'Gemüsestrudel', cat: 'haupt' }),
  at(32, 6, 'A', 0, { rot: 180 }),
  { id: 25, x: 160, y: 1, ...dish(25) }, // ausserhalb der Felder (Iteration 5: im Kopf zwischen den Eckmarkern)
];
/** weisse Scheibe über Eckmarker i (Mittelpunkt aus layout.js) */
const corner = (i) => ({ x: RASTER.corners[i].x - 13, y: RASTER.corners[i].y - 13, w: 26, h: 26, color: '#ffffff' });
const F5_EXPECT = { '0M': [0, 22], '1A': [10, 21], '2M': [7, 17, 23], '3M': [36], '4A': [3], '5M': [200], '6A': [32] };

const scenes = [
  { name: 'scan-schraeg', tilt: 25, rotate: 10, width: 70, outsideCount: 1, seed: 11, cards: F5, expect: F5_EXPECT },
  { name: 'scan-hochkant-exif', size: [3000, 4000], width: 92, rotate: 100, tilt: 20, exifOrientation: 6, outsideCount: 1, seed: 12, cards: F5, expect: F5_EXPECT },
  { name: 'scan-grau', tilt: 20, rotate: -6, width: 72, gray: true, outsideCount: 1, seed: 13, cards: F5, expect: F5_EXPECT },
  // Iteration 5 (robuster Scan): Eckmarker «nicht gedruckt» = weisse Scheibe über dem Marker (Drucker-Rand, iOS-Fusszeile).
  // Ab 2 Eckmarkern wird ausgewertet; scan-ecke-fehlt hat nur noch 1 Eckmarker (Fehler mit Ecken-Skizze).
  { name: 'scan-ecke-fehlt', tilt: 20, rotate: -5, width: 70, missingCorners: [244, 245, 247], seed: 14, occlude: [corner(0), corner(1), corner(3)], cards: F5 },
  { name: 'scan-zwei-ecken', tilt: 15, rotate: 3, width: 80, missingCorners: [246, 247], seed: 15, occlude: [corner(2), corner(3)], cards: F5, expect: F5_EXPECT },
  { name: 'scan-unten-ab-25', tilt: 25, rotate: 9, width: 74, missingCorners: [246, 247], seed: 19, occlude: [corner(2), corner(3)], cards: F5, expect: F5_EXPECT },
  { name: 'scan-drei-ecken-25', tilt: 25, rotate: -12, width: 72, missingCorners: [247], seed: 21, occlude: [corner(3)], cards: F5, expect: F5_EXPECT },
  { name: 'scan-zwei-ecken-grau', tilt: 22, rotate: 4, width: 76, gray: true, missingCorners: [246, 247], seed: 22, occlude: [corner(2), corner(3)], cards: F5, expect: F5_EXPECT },
  {
    name: 'scan-ohne-raster', noRaster: true, tilt: 15, rotate: 8, width: 70, seed: 16, missingCorners: [244, 245, 246, 247],
    cards: [at(0, 1, 'M', 0), at(3, 2, 'M', 1), at(7, 3, 'A', 0), at(10, 4, 'M', 2), at(22, 5, 'A', 1), at(28, 2, 'A', 0)],
  },
  { name: 'scan-leer', tilt: 18, rotate: 4, width: 75, seed: 17, cards: [] },
  {
    // F12: Raster gedruckt für Wochenbeginn Freitag Abend (Spalte 0 = Freitag), Tageslicht
    name: 'scan-fr-abend', weekStart: { day: 4, meal: 'A' }, tilt: 15, rotate: -4, width: 76, light: [1, 1, 0.97], seed: 18,
    cards: [at(3, 0, 'A', 0), at(0, 3, 'M', 0), at(22, 3, 'M', 1), at(22, 5, 'A', 0), at(10, 0, 'M', 0)],
    expect: { '0A': [3], '0M': [10], '3M': [0, 22], '5A': [22] },
  },
];

// Fixture-Satz NFR-07: 24 Bilder mit Zufallsparametern aus festem Seed
let seed = 20261209;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const pick = (a, b) => a + (b - a) * rnd();
for (let n = 1; n <= 24; n++) {
  const rotate = r2(pick(0, 360));
  const a = (rotate * Math.PI) / 180;
  const c = Math.abs(Math.cos(a));
  const s = Math.abs(Math.sin(a));
  const k = 210 / 297;
  const fit = 0.88 * Math.min(1 / (c + k * s), 0.75 / (s + k * c)); // ganzes Blatt im Bild
  const width = r2(Math.min(pick(60, 90) / 100, fit) * 100);
  const count = 12 + Math.floor(rnd() * 5);
  const used = new Set();
  const ids = new Set();
  const cards = [];
  const expect = {};
  while (cards.length < count) {
    const d = Math.floor(rnd() * 7);
    const m = rnd() < 0.5 ? 'M' : 'A';
    const kk = rnd() < 0.5 ? 0 : 2; // nicht benachbart: gedrehte Kärtchen überdecken sich nicht
    if (used.has(`${d}${m}${kk}`)) continue;
    used.add(`${d}${m}${kk}`);
    let id;
    do id = Math.floor(rnd() * 240);
    while (ids.has(id));
    ids.add(id);
    const p = cardSlotPosition(d, m, kk);
    const x = r2(p.x + pick(-2, 2));
    const y = r2(p.y + pick(-2, 2));
    const rot = r2((rnd() < 0.2 ? 180 : 0) + pick(-10, 10));
    const cell = cellAt(x + CARD.w / 2, y + CARD.h / 2, 0);
    cards.push({ id, x, y, rot, ...dish(id) });
    (expect[`${cell.day}${cell.meal}`] ||= []).push({ id, y });
  }
  const ex = {};
  for (const key of Object.keys(expect).sort()) ex[key] = expect[key].sort((p, q) => p.y - q.y).map((e) => e.id);
  scenes.push({
    name: `set/set-${String(n).padStart(2, '0')}`,
    tilt: r2(pick(0, 30)),
    rotate,
    width,
    blur: r2(pick(0.5, 2)),
    noise: r2(pick(3, 10)),
    gray: n === 7 || n === 19,
    seed: 100 + n,
    size: [3264, 2448], // 8 MP (NFR-07 Mindestgrösse), hält das Repository kleiner
    quality: 0.5, // R-04: Repository-Grösse; Erkennung unverändert (Architektur Y-9)
    cards,
    expect: ex,
  });
}

fs.writeFileSync(new URL('./scenes.json', import.meta.url), JSON.stringify(scenes, null, 1) + '\n');
console.log(scenes.length, 'Szenen,', scenes.filter((s) => s.name.startsWith('set/')).reduce((n, s) => n + s.cards.length, 0), 'Kärtchen im Satz');

// ---------- Prüfsatz Tönung (visuelle-hilfen.md § 1.6): Wochenbeginn Abend, Kärtchen im getönten Ende-Feld ----------
// 16 Bilder: 3 Kärtchen im Ende-Feld (Spalte 0 Mittag, Iteration 5: 3 pro Feld), 2 im Start-Feld, 7 weitere; Graustufen-Foto und
// Schwarzweiss-Laserdruck (laser: Seite in Graustufen, Tönung als Punktraster) im Wechsel.
seed = 20261210;
const tint = [];
for (let n = 1; n <= 16; n++) {
  const rotate = r2(pick(-25, 25) + (n % 4 === 0 ? 180 : 0));
  const a = (rotate * Math.PI) / 180;
  const c = Math.abs(Math.cos(a));
  const s = Math.abs(Math.sin(a));
  const k = 210 / 297;
  const fit = 0.88 * Math.min(1 / (c + k * s), 0.75 / (s + k * c));
  const width = r2(Math.min(pick(62, 88) / 100, fit) * 100);
  const used = new Set();
  const ids = new Set();
  const cards = [];
  const expect = {};
  const place = (d, m, kk) => {
    let id;
    do id = Math.floor(rnd() * 240);
    while (ids.has(id));
    ids.add(id);
    const p = cardSlotPosition(d, m, kk);
    const x = r2(p.x + pick(-1.5, 1.5));
    const y = r2(p.y + pick(-1, 1));
    const rot = r2((rnd() < 0.2 ? 180 : 0) + pick(-4, 4));
    const cell = cellAt(x + CARD.w / 2, y + CARD.h / 2, 0);
    cards.push({ id, x, y, rot, ...dish(id) });
    (expect[`${cell.day}${cell.meal}`] ||= []).push({ id, y });
    used.add(`${d}${m}${kk}`);
  };
  for (let kk = 0; kk < 3; kk++) place(0, 'M', kk); // getöntes Ende-Feld, voll belegt
  place(0, 'A', 0);
  place(0, 'A', 2);
  while (cards.length < 12) {
    const d = 1 + Math.floor(rnd() * 6);
    const m = rnd() < 0.5 ? 'M' : 'A';
    const kk = rnd() < 0.5 ? 0 : 2;
    if (!used.has(`${d}${m}${kk}`)) place(d, m, kk);
  }
  const ex = {};
  for (const key of Object.keys(expect).sort()) ex[key] = expect[key].sort((p, q) => p.y - q.y).map((e) => e.id);
  tint.push({
    name: `toenung/t-${String(n).padStart(2, '0')}`,
    weekStart: n % 4 === 3 ? { day: 0, meal: 'A' } : { day: 4, meal: 'A' },
    tilt: r2(pick(0, 28)),
    rotate,
    width,
    blur: r2(pick(0.5, 2)),
    noise: r2(pick(3, 10)),
    light: n % 5 === 0 ? [0.78, 0.72, 0.62] : undefined,
    gray: n % 4 === 1,
    laser: n % 3 === 0,
    seed: 300 + n,
    size: [3264, 2448],
    quality: 0.5,
    cards,
    expect: ex,
  });
}
fs.writeFileSync(new URL('./scenes-toenung.json', import.meta.url), JSON.stringify(tint, null, 1) + '\n');
console.log(tint.length, 'Szenen Tönung,', tint.reduce((n, s) => n + s.cards.length, 0), 'Kärtchen');

// ---------- Iteration 5: Fotoabstand und alte Kärtchen (scenes-abstand.json, Ausgabe tests/fixtures/abstand/) ----------
// iPhone-Hauptkamera ≈ 26 mm KB, 4:3, 12 MP: lange Bildseite deckt ≈ 1,33 · Abstand ab → Blattbreite in % des Bildes.
// Jedes Feld voll (3 Kärtchen, 42 Codes), leicht schräg, wenig Unschärfe; Ziel: alle Codes bis mindestens 60 cm.
const dist = [];
const full = [];
const fullExpect = {};
let fid = 0;
for (let d = 0; d < 7; d++) {
  for (const m of ['M', 'A']) {
    for (let kk = 0; kk < 3; kk++) {
      const id = fid++;
      full.push(at(id, d, m, kk));
      (fullExpect[`${d}${m}`] ||= []).push(id);
    }
  }
}
for (const cm of [30, 40, 50, 60, 70, 80]) {
  dist.push({
    name: `abstand/d-${cm}`,
    tilt: 8,
    rotate: 2,
    width: r2((297 / (1.33 * cm * 10)) * 100),
    blur: 0.8,
    noise: 5,
    seed: 500 + cm,
    size: [4032, 3024],
    quality: 0.5,
    cards: full,
    expect: fullExpect,
  });
}
// Alte (kleine) Kärtchen auf dem neuen Raster: Code 10 mm statt 13 mm (Kärtchen auf 10/13 verkleinert, Mittelpunkt im Platz)
dist.push({
  name: 'abstand/alte-kaertchen',
  tilt: 12,
  rotate: -3,
  width: 74,
  seed: 590,
  size: [4032, 3024],
  quality: 0.5,
  cards: full.filter((c, i) => i % 2 === 0).map((c) => ({ ...c, scale: 10 / 13 })),
  expect: Object.fromEntries(Object.entries(fullExpect).map(([k, ids]) => [k, ids.filter((id) => id % 2 === 0)])),
});
fs.writeFileSync(new URL('./scenes-abstand.json', import.meta.url), JSON.stringify(dist, null, 1) + '\n');
console.log(dist.length, 'Szenen Abstand/alte Kärtchen');
