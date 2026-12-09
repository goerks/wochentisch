import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeDetections, locateGrid, mapCards, analyze, slotsFromPlaced, buildReview, applyReview, errorMessage, toResolveOf, cardKind } from '../../js/scan-logic.js';
import { cardSlotPosition, OLD_CORNER_IDS, RASTER } from '../../js/layout.js';
import { sampleState } from '../../js/model.js';
import * as St from '../../js/store.js';
import { camera, cornerMarkers, cardMarker } from './_scene.mjs';
import { project } from '../../js/geometry.js';
import { checkInvariants } from './_invariants.mjs';

const H = camera({ persp: 0.001, rot: 0.17 });
const pos = (d, m, k) => cardSlotPosition(d, m, k);
const card = (id, d, m, k, deg = 0) => {
  const p = pos(d, m, k);
  return cardMarker(H, id, p.x, p.y, deg);
};

/** F5-Szene als konstruierte Marker */
function f5Markers() {
  return [
    ...cornerMarkers(H),
    card(0, 0, 'M', 0), card(22, 0, 'M', 1),
    card(10, 1, 'A', 0), card(21, 1, 'A', 1),
    card(7, 2, 'M', 0), card(17, 2, 'M', 1), card(23, 2, 'M', 2),
    card(36, 3, 'M', 0), card(3, 4, 'A', 0), card(200, 5, 'M', 0), card(32, 6, 'A', 0, 180),
    cardMarker(H, 25, 160, 1) /* ausserhalb: im Kopf zwischen den Eckmarkern (Iteration 5) */,
  ];
}

test('mergeDetections: Doppelte über Stufen, Kopien bleiben, IDs > 247 verworfen (G-02, Iteration 5: Ecken 244–247)', () => {
  const a = card(5, 0, 'M', 0);
  const b = card(5, 3, 'A', 1); // Kopie an anderer Stelle
  const shift = { ...a, corners: a.corners.map((p) => ({ x: p.x + 1, y: p.y })), hammingDistance: 1 };
  const out = mergeDetections([
    { level: 1600, markers: [a, b, { ...a, id: 248 }] },
    { level: 2400, markers: [shift, { ...a, id: 249 }] },
  ]);
  assert.equal(out.length, 2);
  assert.equal(out[0].level, 1600); // kleinster hammingDistance gewinnt
  const out2 = mergeDetections([{ level: 1600, markers: [a] }, { level: 2400, markers: [a] }]);
  assert.equal(out2.length, 1);
  assert.equal(out2[0].level, 2400); // bei Gleichstand höhere Stufe
});

test('locateGrid (Iteration 5): ab 2 Eckmarkern auswerten, missing gemeldet; 1 → missing-corners; 0 → no-grid', () => {
  const cards = [card(1, 0, 'M', 0), card(2, 1, 'M', 0)];
  let r = locateGrid([...cornerMarkers(H, [244, 245, 246]), ...cards]);
  assert.deepEqual([r.ok, r.missing], [true, [247]]);
  r = locateGrid([...cornerMarkers(H, [244, 245]), ...cards]);
  assert.deepEqual([r.ok, r.missing], [true, [246, 247]]);
  r = locateGrid([...cornerMarkers(H, [246]), ...cards]);
  assert.deepEqual([r.ok, r.code, r.missing], [false, 'missing-corners', [244, 245, 247]]);
  r = locateGrid(cards);
  assert.deepEqual([r.code, r.cardsSeen], ['no-grid', 2]);
  assert.equal(locateGrid([]).cardsSeen, 0);
  assert.deepEqual(locateGrid(cornerMarkers(H)).missing, []);
});

test('Homographie aus allen Eckpunkten: Fehler < 1 mm im Rasterbereich bei 25° Neigung mit 2, 3 und 4 Markern', () => {
  const tilt = camera({ persp: 0.0025, rot: 0.44 }); // starke Perspektive (≈ 25° geneigt) und gedreht
  const pts = [];
  for (let x = RASTER.gridX; x <= RASTER.gridRight; x += 20) for (let y = RASTER.rowTop[0]; y <= RASTER.rowTop[1] + RASTER.rowH; y += 15) pts.push({ x, y });
  for (const ids of [[244, 245, 246, 247], [244, 245, 246], [244, 245], [246, 247], [244, 247]]) {
    const g = locateGrid(cornerMarkers(tilt, ids));
    assert.ok(g.ok, ids.join(','));
    let max = 0;
    for (const p of pts) {
      const q = project(g.H, project(tilt, p));
      max = Math.max(max, Math.hypot(q.x - p.x, q.y - p.y));
    }
    assert.ok(max < 1, `${ids.length} Marker (${ids}): max. Fehler ${max.toFixed(3)} mm`);
  }
  // mit Eckpunkt-Rauschen (±0,3 px) bleibt der Fehler mit 4 Markern klein, mit 2 benachbarten ≤ 1,5 mm
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff - 0.5) * 0.6;
  const noisy = (ms) => ms.map((m) => ({ ...m, corners: m.corners.map((p) => ({ x: p.x + rnd(), y: p.y + rnd() })) }));
  for (const [ids, lim] of [[[244, 245, 246, 247], 0.6], [[244, 245], 1.5]]) {
    const g = locateGrid(noisy(cornerMarkers(tilt, ids)));
    let max = 0;
    for (const p of pts) {
      const q = project(g.H, project(tilt, p));
      max = Math.max(max, Math.hypot(q.x - p.x, q.y - p.y));
    }
    assert.ok(max < lim, `Rauschen, ${ids.length} Marker: ${max.toFixed(2)} mm`);
  }
});

test('locateGrid: vertauschte Ecken / gespiegelt / zu klein → degenerate (G-03)', () => {
  const c = cornerMarkers(H);
  const swapped = [{ ...c[0], id: 245 }, { ...c[1], id: 244 }, c[2], c[3]];
  assert.equal(locateGrid(swapped).code, 'degenerate');
  const mirror = c.map((m) => ({ ...m, corners: m.corners.map((p) => ({ x: -p.x, y: p.y })) }));
  assert.equal(locateGrid(mirror).code, 'degenerate');
  assert.equal(locateGrid(c, { width: 100000, height: 100000 }).code, 'degenerate');
  // Eckmarker mit falscher Grösse
  const big = [...c];
  const m0 = c[0];
  const ctr = { x: m0.corners.reduce((s, p) => s + p.x, 0) / 4, y: m0.corners.reduce((s, p) => s + p.y, 0) / 4 };
  big[0] = { ...m0, corners: m0.corners.map((p) => ({ x: ctr.x + (p.x - ctr.x) * 2, y: ctr.y + (p.y - ctr.y) * 2 })) };
  assert.equal(locateGrid(big).code, 'degenerate');
  // gleiche Eck-ID zweimal mit gleicher Güte
  assert.equal(locateGrid([...c, { ...c[0], corners: c[0].corners.map((p) => ({ x: p.x + 500, y: p.y })) }]).code, 'degenerate');
});

test('Überhang (X-5): Kärtchen zu 76 % im Dienstag → Dienstag', () => {
  const g = locateGrid(cornerMarkers(H));
  const x = RASTER.gridX + RASTER.colW - 35 * 0.24; // 24 % im Montag (Kärtchen 35 mm)
  const m = mapCards([cardMarker(H, 9, x, 45)], g.H);
  assert.equal(m.placed[0].slot, '1M');
  // 180° gedreht: gleicher Ort, gleiches Feld
  const m2 = mapCards([cardMarker(H, 9, x, 45, 180)], g.H);
  assert.equal(m2.placed[0].slot, '1M');
});

test('Reihenfolge nach Höhe, Δy < 5 mm nach x', () => {
  const placed = [
    { id: 1, slot: '0M', mm: { x: 50, y: 80 } },
    { id: 2, slot: '0M', mm: { x: 50, y: 45 } },
    { id: 3, slot: '0M', mm: { x: 40, y: 62 } },
    { id: 4, slot: '0M', mm: { x: 30, y: 64 } },
  ];
  assert.deepEqual(slotsFromPlaced(placed), { '0M': [2, 4, 3, 1] });
});

test('outside und rejected (Markerkante ± 25 %)', () => {
  const g = locateGrid(cornerMarkers(H));
  const p = pos(2, 'M', 0);
  const m = mapCards([cardMarker(H, 25, 160, 1) /* ausserhalb: im Kopf zwischen den Eckmarkern (Iteration 5) */, cardMarker(H, 8, p.x, p.y, 0, 1.4), cardMarker(H, 9, p.x, p.y + 15, 0, 1.2)], g.H);
  assert.equal(m.outside.length, 1);
  assert.deepEqual(m.rejected, [{ id: 8, reason: 'size' }]);
  assert.equal(m.placed.length, 1);
});

test('analyze F5: Felder wie Tabelle, 1 ausserhalb; no-cards', () => {
  const a = analyze(mergeDetections([{ level: 1600, markers: f5Markers() }]));
  assert.equal(a.ok, true);
  assert.deepEqual(a.slots, { '0M': [0, 22], '1A': [10, 21], '2M': [7, 17, 23], '3M': [36], '4A': [3], '5M': [200], '6A': [32] });
  assert.equal(a.outside.length, 1);
  assert.equal(analyze(cornerMarkers(H)).code, 'no-cards');
});

test('buildReview + applyReview F5 (Ersetzen, Zuordnen, Rückgängig per Snapshot)', () => {
  const s = sampleState();
  St.reserveBlanks(s, 6);
  const a = analyze(f5Markers());
  const r = buildReview(a, s);
  assert.equal(r.total, 11);
  assert.equal(r.outsideCount, 1);
  assert.deepEqual(r.toResolve, [36, 200]);
  assert.equal(r.slots['3M'][0].kind, 'blank');
  assert.equal(r.slots['5M'][0].kind, 'unknown');
  const before = structuredClone(s);
  assert.equal(applyReview(s, r, {}, { start: '2026-12-07' }).ok, false);
  assert.deepEqual(s, before);
  const lasagne = s.dishes.find((d) => d.name === 'Lasagne').id;
  const res = applyReview(s, r, { 36: { type: 'name', name: 'Kürbissuppe', cat: 'haupt' }, 200: { type: 'assign', dishId: lasagne } }, { start: '2026-12-07', mode: 'replace' });
  assert.deepEqual(res, { ok: true, added: 11 });
  const names = (date, m) => St.getMeal(s, date, m).map((id) => St.dishById(s, id).name);
  assert.deepEqual(names('2026-12-07', 'M'), ['Spaghetti Bolognese', 'Gemischter Salat']);
  assert.deepEqual(names('2026-12-10', 'M'), ['Kürbissuppe']);
  assert.deepEqual(names('2026-12-12', 'M'), ['Lasagne']);
  assert.deepEqual(names('2026-12-13', 'A'), ['Resteessen']);
  assert.equal(St.dishById(s, lasagne).card, 200);
  assert.ok(s.retired.includes(12));
  assert.equal(s.dishes.find((d) => d.name === 'Kürbissuppe').card, 36);
  assert.ok(!s.blanks.includes(36));
  checkInvariants(s);
});

test('applyReview: neues Gericht, Ignorieren, Ergänzen, Nummer doppelt nur einmal', () => {
  const s = sampleState();
  St.addToMeal(s, '2026-12-14', 'M', s.dishes[3].id);
  const review = {
    slots: { '0M': [{ card: 200, dishId: null, kind: 'unknown' }], '1M': [{ card: 201, dishId: null, kind: 'unknown' }, { card: 200, dishId: null, kind: 'unknown' }] },
  };
  assert.deepEqual(toResolveOf(review.slots), [200, 201]);
  const res = applyReview(s, review, { 200: { type: 'new', name: 'Gemüsestrudel', cat: 'haupt' }, 201: { type: 'ignore' } }, { start: '2026-12-14', mode: 'append' });
  assert.equal(res.added, 2);
  const g = s.dishes.find((d) => d.name === 'Gemüsestrudel');
  assert.equal(g.card, 200);
  assert.deepEqual(St.getMeal(s, '2026-12-14', 'M'), [s.dishes[3].id, g.id]);
  assert.deepEqual(St.getMeal(s, '2026-12-15', 'M'), [g.id]);
  assert.equal(cardKind(s, 201), 'unknown');
  checkInvariants(s);
});

test('Wochenbeginn Freitag Abend: Rasterfeld → Datum + Mahlzeit', () => {
  const s = sampleState();
  s.settings.weekStart = { day: 4, meal: 'A' };
  const review = { slots: { '0A': [{ card: 3, dishId: s.dishes[3].id, kind: 'known' }], '0M': [{ card: 0, dishId: s.dishes[0].id, kind: 'known' }], '3M': [{ card: 16, dishId: s.dishes[16].id, kind: 'known' }] } };
  applyReview(s, review, {}, { start: '2026-12-11', mode: 'replace' });
  assert.deepEqual(St.getMeal(s, '2026-12-11', 'A'), [s.dishes[3].id]);
  assert.deepEqual(St.getMeal(s, '2026-12-18', 'M'), [s.dishes[0].id]);
  assert.deepEqual(St.getMeal(s, '2026-12-14', 'M'), [s.dishes[16].id]); // Spalte 3 = Montag
  checkInvariants(s);
});

test('retired-Nummer gilt als unbekannt', () => {
  const s = sampleState();
  St.deleteDish(s, s.dishes[5].id);
  assert.equal(cardKind(s, 5), 'retired');
});

test('errorMessage nach US-22', () => {
  assert.equal(errorMessage({ code: 'missing-corners', missing: [247] }).title, 'Ecke unten rechts nicht gefunden.');
  assert.match(errorMessage({ code: 'missing-corners', missing: [247] }).text, /Ecken nicht abdecken/);
  assert.equal(errorMessage({ code: 'missing-corners', missing: [244, 245] }).title, 'Ecken oben links und oben rechts nicht gefunden.');
  const ng = errorMessage({ code: 'no-grid', cardsSeen: 3 });
  assert.equal(ng.title + ' ' + ng.text, 'Kein Wochenraster gefunden. Bitte das ganze Raster von oben fotografieren, gut beleuchtet.');
  assert.equal(ng.extra, 'Es wurden Kärtchen erkannt, aber kein Raster.');
  assert.equal(errorMessage({ code: 'no-grid', cardsSeen: 0 }).extra, '');
  assert.equal(errorMessage({ code: 'no-cards' }).title, 'Keine Kärtchen im Raster erkannt.');
  assert.equal(errorMessage({ code: 'not-image' }).title, 'Diese Datei ist kein Bild.');
});

// ---------- R-07 Bildgrösse aus dem Dateikopf ----------
import fsR07 from 'node:fs';
import { imageSize, decodeWidth } from '../../js/scan-logic.js';

function jpegHead(w, h, orientation = null, le = false) {
  const seg = [];
  const be16 = (v) => [(v >> 8) & 255, v & 255];
  const x16 = (v) => (le ? [v & 255, (v >> 8) & 255] : be16(v));
  const x32 = (v) => (le ? [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255] : [(v >>> 24) & 255, (v >> 16) & 255, (v >> 8) & 255, v & 255]);
  seg.push(0xff, 0xd8);
  seg.push(0xff, 0xe0, ...be16(16), 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0); // JFIF
  if (orientation) {
    const tiff = [...(le ? [0x49, 0x49] : [0x4d, 0x4d]), ...x16(42), ...x32(8), ...x16(1), ...x16(0x0112), ...x16(3), ...x32(1), ...x16(orientation), 0, 0, ...x32(0)];
    const body = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
    seg.push(0xff, 0xe1, ...be16(body.length + 2), ...body);
  }
  seg.push(0xff, 0xdb, ...be16(4), 0, 0); // DQT (gekürzt)
  seg.push(0xff, 0xc4, ...be16(4), 0, 0); // DHT darf nicht als SOF gelten
  seg.push(0xff, 0xc0, ...be16(17), 8, ...be16(h), ...be16(w), 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1);
  return new Uint8Array(seg);
}

test('R-07 imageSize: JPEG mit/ohne EXIF-Ausrichtung, PNG, Unbekanntes', () => {
  assert.deepEqual(imageSize(jpegHead(8064, 6048)), { width: 8064, height: 6048, orientation: 1 });
  assert.deepEqual(imageSize(jpegHead(8064, 6048, 6)), { width: 6048, height: 8064, orientation: 6 });
  assert.deepEqual(imageSize(jpegHead(8064, 6048, 8, true)), { width: 6048, height: 8064, orientation: 8 });
  assert.deepEqual(imageSize(jpegHead(4000, 3000, 3, true)), { width: 4000, height: 3000, orientation: 3 });
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0x0f, 0xa0, 0, 0, 0x0b, 0xb8]);
  assert.deepEqual(imageSize(png), { width: 4000, height: 3000, orientation: 1 });
  assert.equal(imageSize(new Uint8Array([1, 2, 3, 4])), null);
  assert.equal(imageSize(new Uint8Array([0xff, 0xd8, 0xff])), null);
  // echte Fixtures: 12-MP-Fotos und das EXIF-gedrehte Hochformat
  const dir = new URL('../fixtures/', import.meta.url);
  for (const f of fsR07.readdirSync(dir).filter((n) => n.endsWith('.jpg'))) {
    const s = imageSize(fsR07.readFileSync(new URL(f, dir)).subarray(0, 65536));
    assert.ok(s && s.width > 1000 && s.height > 1000, f);
  }
});

test('R-07 decodeWidth: erst ab langer Seite > 4800 px verkleinern', () => {
  assert.equal(decodeWidth({ width: 4000, height: 3000 }), null);
  assert.equal(decodeWidth({ width: 8064, height: 6048 }), 2400);
  assert.equal(decodeWidth({ width: 6048, height: 8064 }), 1800);
  assert.equal(decodeWidth(null), null);
});

test('Iteration 5: altes Raster (Ecken 240–243) → «veraltet, bitte neu drucken»', () => {
  const old = cornerMarkers(H).map((m, i) => ({ ...m, id: OLD_CORNER_IDS[i] }));
  const r = locateGrid([...old, card(1, 0, 'M', 0)]);
  assert.deepEqual([r.ok, r.code], [false, 'old-grid']);
  assert.equal(errorMessage(r).title, 'Dieses Raster ist veraltet – bitte neu drucken');
  assert.equal(analyze(mergeDetections([{ level: 1600, markers: old }])).code, 'old-grid');
});
