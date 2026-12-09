import test from 'node:test';
import assert from 'node:assert/strict';
import { CARD, CARD_CENTER_FROM_MARKER, CARD_MARKER_CENTER, CONTROL, MARKER_BLACK, OVERVIEW, RASTER, SHEET, cellAt, cardSlotPosition } from '../../js/layout.js';

test('Masse US-16/17 und L-01 (Iteration 5: Druckvariante B, ganze Breite)', () => {
  assert.deepEqual(RASTER.corners, [{ x: 16, y: 16 }, { x: 281, y: 16 }, { x: 16, y: 192 }, { x: 281, y: 192 }]);
  assert.equal(RASTER.marker, 16);
  assert.ok(RASTER.corners[2].y + RASTER.marker / 2 <= 200, 'untere Marker ≥ 10 mm vom Rand (iOS-Fusszeile)');
  assert.equal(RASTER.gridRight, 289, 'bis 8 mm vor den rechten Rand');
  assert.ok(RASTER.gridX - RASTER.labelX <= 6.5, 'Beschriftungsspalte schmal');
  assert.ok(RASTER.colW >= 39, 'Spaltenbreite ≥ 39 mm: ' + RASTER.colW);
  assert.ok(Math.abs(RASTER.colW - RASTER.gap - 2 * 0.8 - CARD.w) < 0.05, 'Kärtchen = Feld − 2 × 0,8 mm');
  // Raster unter/über den Ruhezonen der Eckmarker (Marker liegen in Kopf- und Fusszone)
  assert.ok(RASTER.headTop >= RASTER.corners[0].y + 8 + 3);
  assert.ok(RASTER.rowTop[1] + RASTER.rowH <= RASTER.corners[2].y - 8 - 3);
  assert.equal(CARD.h, 22);
  assert.equal(CARD.marker, 13);
  assert.equal(SHEET.cols, 7);
  assert.equal(SHEET.rows * SHEET.cols, 56);
  assert.equal(SHEET.w, 297);
  assert.ok(SHEET.x0 >= 8 && SHEET.y0 + SHEET.rows * CARD.h <= 190.01);
  assert.ok(Math.abs(CARD_MARKER_CENTER.x - 7.4) < 1e-9 && Math.abs(CARD_MARKER_CENTER.y - 14.7) < 1e-9);
  assert.ok(Math.abs(CARD_CENTER_FROM_MARKER.dx - (CARD.w / 2 - 7.4)) < 1e-9 && Math.abs(CARD_CENTER_FROM_MARKER.dy + 3.7) < 1e-9);
  assert.ok(CARD.name.y + 4.3 <= CARD.markerY, 'Zeile 1 (11 pt) über dem Code');
  assert.ok(CARD.name.x + CARD.name.indent >= CARD.markerX + CARD.marker, 'Folgezeilen rechts vom Code inkl. Ruhezone');
  assert.ok(Math.abs(MARKER_BLACK.card - 10.4) < 1e-9 && Math.abs(MARKER_BLACK.corner - 12.8) < 1e-9);
  const last = cardSlotPosition(0, 'M', RASTER.perField - 1);
  assert.ok(RASTER.rowTop[0] + RASTER.rowH - (last.y + CARD.h) >= 4, 'unten ≥ 4 mm für die Start-/Ende-Marke');
  assert.ok(CARD.markerX >= 0.8 && CARD.markerY + CARD.marker <= CARD.h - 0.8);
});

const box = (x, y, w, h) => ({ x, y, w, h });
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test('kein Element näher als 8 mm am Rand (Iteration 5), keine Überlappung mit Eckmarkern (inkl. 3 mm Ruhezone)', () => {
  const R = RASTER;
  const markers = R.corners.map((c) => box(c.x - 8 - 3, c.y - 8 - 3, 22, 22));
  const elems = {
    title: box(R.title.x, R.title.y, R.title.w, R.title.h),
    week: box(R.weekField.x, R.weekField.y, R.weekField.w, R.weekField.h),
    legend: box(R.legend.x, R.legend.y, R.legend.w, R.legend.h),
    grid: box(R.gridX, R.headTop, R.gridRight - R.gridX, R.rowTop[1] + R.rowH - R.headTop - 0.01),
    labels: box(R.labelX, R.rowTop[0], R.gridX - R.labelX - 2, R.rowTop[1] + R.rowH - R.rowTop[0]),
    shop: box(R.shop.x, R.shop.y, R.shop.w, R.shop.h),
    read: box(R.readHint.x, R.readHint.y, R.readHint.w, R.readHint.h),
    control: box(CONTROL.land.x, CONTROL.land.y, CONTROL.len + 60, CONTROL.h),
  };
  for (const [n, e] of Object.entries(elems)) {
    assert.ok(e.x >= 8 && e.y >= 8 && e.x + e.w <= 289 && e.y + e.h <= 202, n + ' im Sicherheitsrand 8 mm (E-D58)');
    for (const m of markers) assert.ok(!overlap(e, m), n + ' überlappt Eckmarker-Zone');
  }
  for (const c of R.corners) assert.ok(c.x - 8 >= 5 && c.y - 8 >= 5 && c.x + 8 <= 292 && c.y + 8 <= 205);
  assert.ok(CONTROL.port.y + CONTROL.h <= 289 && CONTROL.port.x >= 8);
  assert.ok(SHEET.y0 + SHEET.rows * CARD.h <= CONTROL.sheet.y - 1, 'Kärtchen über der Kontrolllinie');
  assert.ok(SHEET.x0 >= 8 && SHEET.y0 - SHEET.head >= 8 && CONTROL.sheet.y + CONTROL.h <= 202, 'Bogen im Sicherheitsrand');
  assert.ok(OVERVIEW.top + 2 * OVERVIEW.rowH + 30 < CONTROL.overview.y);
});

test('cellAt: Spalten, Zeilen, Toleranz, Zeilensplit (L-02)', () => {
  const R = RASTER;
  const y0 = R.rowTop[0];
  const yEnd = R.rowTop[1] + R.rowH;
  assert.deepEqual(cellAt(R.gridX + 1, 50), { day: 0, meal: 'M' });
  assert.deepEqual(cellAt(R.gridX + R.colW - 0.01, 50), { day: 0, meal: 'M' });
  assert.deepEqual(cellAt(R.gridX + R.colW + 0.01, 50), { day: 1, meal: 'M' });
  assert.deepEqual(cellAt(R.gridRight - 1, 150), { day: 6, meal: 'A' });
  assert.deepEqual(cellAt(R.gridX - 3.9, 50), { day: 0, meal: 'M' });
  assert.equal(cellAt(R.gridX - 4.1, 50), null);
  assert.deepEqual(cellAt(R.gridRight + 3.9, 50), { day: 6, meal: 'M' });
  assert.equal(cellAt(R.gridRight + 4.1, 50), null);
  assert.deepEqual(cellAt(120, R.rowSplit - 0.01), { day: 2, meal: 'M' });
  assert.deepEqual(cellAt(120, R.rowSplit), { day: 2, meal: 'A' });
  assert.deepEqual(cellAt(120, y0 - 3.9), { day: 2, meal: 'M' });
  assert.equal(cellAt(120, y0 - 4.1), null);
  assert.deepEqual(cellAt(120, yEnd + 3.9), { day: 2, meal: 'A' });
  assert.equal(cellAt(120, yEnd + 4.1), null);
  assert.equal(cellAt(NaN, 50), null);
});

test('cardSlotPosition liegt mittig im Feld, 3 Plätze', () => {
  const p = cardSlotPosition(0, 'M', 0);
  assert.ok(Math.abs(p.x + CARD.w / 2 - (RASTER.gridX + RASTER.colW / 2)) < 1e-9);
  assert.equal(p.y, RASTER.rowTop[0] + RASTER.slotTop);
  const q = cardSlotPosition(6, 'A', 2);
  assert.deepEqual(cellAt(q.x + CARD.w / 2, q.y + CARD.h / 2, 0), { day: 6, meal: 'A' });
});
