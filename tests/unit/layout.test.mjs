import test from 'node:test';
import assert from 'node:assert/strict';
import { CARD, CARD_CENTER_FROM_MARKER, CARD_MARKER_CENTER, CONTROL, MARKER_BLACK, OVERVIEW, RASTER, SHEET, cellAt, cardSlotPosition } from '../../js/layout.js';

test('Masse US-16/17 und L-01', () => {
  assert.deepEqual(RASTER.corners, [{ x: 20, y: 20 }, { x: 277, y: 20 }, { x: 20, y: 190 }, { x: 277, y: 190 }]);
  assert.equal(RASTER.marker, 16);
  assert.equal(RASTER.rowH, 71);
  assert.equal(RASTER.gridX, 41);
  assert.ok(Math.abs(RASTER.colW - 32.142857) < 1e-5);
  assert.ok(RASTER.colW - RASTER.gap - CARD.w >= 1.5, 'Luft im Feld');
  assert.equal(CARD.w, 29);
  assert.equal(CARD.h, 14);
  assert.equal(CARD.marker, 10);
  assert.equal(SHEET.rows * SHEET.cols, 108);
  assert.equal(SHEET.x0, 18);
  assert.equal(SHEET.y0 + SHEET.rows * CARD.h, 274);
  assert.deepEqual(CARD_MARKER_CENTER, { x: 5.7, y: 7.3 });
  assert.ok(Math.abs(CARD_CENTER_FROM_MARKER.dx - 8.8) < 1e-9 && Math.abs(CARD_CENTER_FROM_MARKER.dy + 0.3) < 1e-9);
  assert.ok(Math.abs(MARKER_BLACK.card - 8) < 1e-9 && Math.abs(MARKER_BLACK.corner - 12.8) < 1e-9);
});

const box = (x, y, w, h) => ({ x, y, w, h });
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test('kein Element näher als 5 mm am Rand, keine Überlappung mit Eckmarkern (inkl. 3 mm Ruhezone)', () => {
  const R = RASTER;
  const markers = R.corners.map((c) => box(c.x - 8 - 3, c.y - 8 - 3, 22, 22));
  const elems = {
    title: box(R.title.x, R.title.y, R.title.w, R.title.h),
    week: box(R.weekField.x, R.weekField.y, R.weekField.w, R.weekField.h),
    legend: box(R.legend.x, R.legend.y, R.legend.w, R.legend.h),
    grid: box(R.gridX, R.headTop, R.gridRight - R.gridX, R.rowTop[1] + R.rowH - R.headTop - 0.01),
    labels: box(R.labelX, R.rowTop[0], R.gridX - R.labelX - 2, R.rowTop[1] + R.rowH - R.rowTop[0]),
    control: box(CONTROL.land.x, CONTROL.land.y, CONTROL.len + 60, CONTROL.h),
  };
  for (const [n, e] of Object.entries(elems)) {
    assert.ok(e.x >= 5 && e.y >= 5 && e.x + e.w <= 292 && e.y + e.h <= 205, n + ' zu nah am Rand');
    for (const m of markers) assert.ok(!overlap(e, m), n + ' überlappt Eckmarker-Zone');
  }
  for (const c of R.corners) assert.ok(c.x - 8 >= 5 && c.y - 8 >= 5 && c.x + 8 <= 292 && c.y + 8 <= 205);
  assert.ok(CONTROL.port.y + CONTROL.h <= 292 && CONTROL.port.x >= 5);
  assert.ok(OVERVIEW.top + 2 * OVERVIEW.rowH + 30 < CONTROL.overview.y);
});

test('cellAt: Spalten, Zeilen, Toleranz, Zeilensplit (L-02)', () => {
  const R = RASTER;
  assert.deepEqual(cellAt(R.gridX + 1, 50), { day: 0, meal: 'M' });
  assert.deepEqual(cellAt(R.gridX + R.colW - 0.01, 50), { day: 0, meal: 'M' });
  assert.deepEqual(cellAt(R.gridX + R.colW + 0.01, 50), { day: 1, meal: 'M' });
  assert.deepEqual(cellAt(R.gridRight - 1, 150), { day: 6, meal: 'A' });
  assert.deepEqual(cellAt(R.gridX - 3.9, 50), { day: 0, meal: 'M' });
  assert.equal(cellAt(R.gridX - 4.1, 50), null);
  assert.deepEqual(cellAt(R.gridRight + 3.9, 50), { day: 6, meal: 'M' });
  assert.equal(cellAt(R.gridRight + 4.1, 50), null);
  assert.deepEqual(cellAt(120, 109.99), { day: 2, meal: 'M' });
  assert.deepEqual(cellAt(120, 110), { day: 2, meal: 'A' });
  assert.deepEqual(cellAt(120, 34.1), { day: 2, meal: 'M' });
  assert.equal(cellAt(120, 33.9), null);
  assert.deepEqual(cellAt(120, 185.9), { day: 2, meal: 'A' });
  assert.equal(cellAt(120, 186.1), null);
  assert.equal(cellAt(NaN, 50), null);
});

test('cardSlotPosition liegt mittig im Feld', () => {
  const p = cardSlotPosition(0, 'M', 0);
  assert.ok(Math.abs(p.x - 42.571) < 0.01);
  assert.equal(p.y, 40.5);
  const q = cardSlotPosition(6, 'A', 3);
  assert.deepEqual(cellAt(q.x + 14.5, q.y + 7), { day: 6, meal: 'A' });
});
