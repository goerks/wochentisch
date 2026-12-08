// Geometrie der Druckvorlagen und der Erkennung in Millimetern.
// Einzige Quelle aller Druck- und Erkennungsmasse (NFR-29): print.js, scan-logic.js
// und die Fixture-Erzeugung lesen ausschliesslich diese Werte.

export const MEALS = [
  { key: 'M', label: 'Mittag' },
  { key: 'A', label: 'Abend' },
];

// Marker-Wörterbuch ARUCO_MIP_36h12: 250 Codes (0–249).
// 0–239 Kärtchen, 240–243 Ecken des Rasters, 244–249 werden verworfen (G-02).
export const CARD_ID_MAX = 239;
export const VALID_ID_MAX = 243;
export const CORNER_IDS = [240, 241, 242, 243]; // oben links, oben rechts, unten links, unten rechts

// Aufbau eines Markers als Anteil der Kantenlänge: 1/10 weisser Rand, 1/10 schwarzer Rahmen, 6×6 Bits.
export const MARKER = { quiet: 0.1, border: 0.1, bits: 6 };

// Raster: A4 quer
export const RASTER = {
  w: 297,
  h: 210,
  marker: 16, // Kantenlänge eines Eckmarkers inkl. weissem Rand
  // Mittelpunkte der Eckmarker (Reihenfolge wie CORNER_IDS)
  corners: [
    { x: 20, y: 20 },
    { x: 277, y: 20 },
    { x: 20, y: 190 },
    { x: 277, y: 190 },
  ],
  labelX: 31, // linke Kante der Beschriftungsspalte (Mittag/Abend, vertikal)
  gridX: 41, // linke Kante Montag (L-01: vorher 51)
  gridRight: 266, // rechte Kante Sonntag
  headTop: 31, // Tagesnamen
  headH: 6,
  rowTop: [38, 111], // Mittag, Abend
  rowH: 71,
  gap: 1.5, // Abstand zwischen zwei Feldern
  rowSplit: 110, // Trennlinie Mittag/Abend für die Zuordnung (Mitte der Lücke)
  tol: 4, // Toleranz der Zuordnung in mm
  title: { x: 31, y: 11, w: 120, h: 12 },
  weekField: { x: 156, y: 15, w: 110, h: 8 },
  legend: { x: 31, y: 186, w: 235, h: 8 },
  guides: [18.5, 35, 51.5], // Legehilfen ab Feldoberkante
  guideInset: 2,
  // Visuelle Hilfen (visuelle-hilfen.md § 1.6), nur bei Wochenbeginn ≠ Montag Mittag; Feldgeometrie unverändert
  cut: { y: 109.4, h: 1.2, arrow: { x: 38.9, y: 108.6 }, label: { x: 31, y: 95, w: 7.6, h: 30 } },
  shop: { x: 151, y: 24, w: 115, h: 4.2 },
  readHint: { x: 31, y: 195.2, w: 235, h: 4.6 },
};
RASTER.colW = (RASTER.gridRight - RASTER.gridX) / 7;

// Kärtchen (Innengeometrie relativ zur linken oberen Ecke)
export const CARD = {
  w: 29,
  h: 14,
  band: 1.6,
  marker: 10,
  markerX: 0.7,
  markerY: 2.3,
  name: { x: 11.4, y: 2.2, w: 17, h: 8.6 },
  no: { x: 11.4, y: 10.9, w: 16.8, h: 2.6 },
  line: { x: 11.6, y: 9.4, w: 16.4 },
  glyph: 2.2,
};

// Schwarzes Quadrat eines Markers (Erkennung liefert dessen Ecken)
export const MARKER_BLACK = {
  card: CARD.marker * (1 - 2 * MARKER.quiet), // 8 mm
  corner: RASTER.marker * (1 - 2 * MARKER.quiet), // 12.8 mm
};
export const CARD_MARKER_CENTER = { x: CARD.markerX + CARD.marker / 2, y: CARD.markerY + CARD.marker / 2 }; // 5.7 | 7.3
export const CARD_CENTER_FROM_MARKER = {
  dx: CARD.w / 2 - CARD_MARKER_CENTER.x, // 8.8
  dy: CARD.h / 2 - CARD_MARKER_CENTER.y, // -0.3
};

// Kärtchen-Bogen: A4 hoch
export const SHEET = { w: 210, h: 297, margin: 10, head: 12, cols: 6 };
SHEET.rows = Math.floor((SHEET.h - 2 * SHEET.margin - SHEET.head) / CARD.h); // 18 → Kärtchen bis y 274, darunter Kontrolllinie
SHEET.x0 = (SHEET.w - SHEET.cols * CARD.w) / 2; // 18
SHEET.y0 = SHEET.margin + SHEET.head; // 22
SHEET.perPage = SHEET.rows * SHEET.cols; // 108
SHEET.headBox = { x: SHEET.x0, y: SHEET.margin, w: SHEET.cols * CARD.w, h: 8 };

// Wochenübersicht: A4 quer
export const OVERVIEW = { top: 12, side: 14, rowH: 70, labelW: 16 };

// 100-mm-Kontrolllinie (NFR-20): linke obere Ecke der Linie
export const CONTROL = {
  land: { x: 41, y: 201 },
  port: { x: 18, y: 281 },
  overview: { x: 14, y: 199 },
  len: 100,
  h: 2,
};


export const slotKey = (day, meal) => `${day}${meal}`;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/**
 * Feld (Tag, Mahlzeit) zu einem Punkt in Raster-Millimetern, sonst null (L-02).
 * Toleranz tol um das Raster herum; Zeilen werden bei RASTER.rowSplit getrennt.
 */
export function cellAt(x, y, tol = RASTER.tol) {
  const R = RASTER;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  if (x < R.gridX - tol || x > R.gridRight + tol) return null;
  const day = clamp(Math.floor((x - R.gridX) / R.colW), 0, 6);
  if (y >= R.rowTop[0] - tol && y < R.rowSplit) return { day, meal: 'M' };
  if (y >= R.rowSplit && y <= R.rowTop[1] + R.rowH + tol) return { day, meal: 'A' };
  return null;
}

/** Linke obere Ecke für ein Kärtchen an Position pos (0–3) im Feld (Hilfe für Szenen und Vorschau). */
export function cardSlotPosition(day, meal, pos) {
  const R = RASTER;
  return {
    x: R.gridX + day * R.colW + (R.colW - CARD.w) / 2,
    y: R.rowTop[meal === 'M' ? 0 : 1] + 2.5 + pos * 16.5, // unter den Legehilfen (RASTER.guides)
  };
}
