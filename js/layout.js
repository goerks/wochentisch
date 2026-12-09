// Geometrie der Druckvorlagen und der Erkennung in Millimetern.
// Einzige Quelle aller Druck- und Erkennungsmasse (NFR-29): print.js, scan-logic.js
// und die Fixture-Erzeugung lesen ausschliesslich diese Werte.

export const MEALS = [
  { key: 'M', label: 'Mittag' },
  { key: 'A', label: 'Abend' },
];

// Marker-Wörterbuch ARUCO_MIP_36h12: 250 Codes (0–249).
// 0–239 Kärtchen. Ecken des Rasters seit Iteration 5 (Druckvariante B): 244–247; 240–243 = Raster bis Iteration 4
// (veraltet, die App meldet «bitte neu drucken»); 248–249 werden verworfen (G-02).
export const CARD_ID_MAX = 239;
export const VALID_ID_MAX = 247;
export const CORNER_IDS = [244, 245, 246, 247]; // oben links, oben rechts, unten links, unten rechts
export const OLD_CORNER_IDS = [240, 241, 242, 243];

// Aufbau eines Markers als Anteil der Kantenlänge: 1/10 weisser Rand, 1/10 schwarzer Rahmen, 6×6 Bits.
export const MARKER = { quiet: 0.1, border: 0.1, bits: 6 };

// Raster: A4 quer, Druckvariante B (docs/design/druck-alternativen.md): Felder bis an die Eckmarker,
// alles ≥ 8 mm vom Papierrand (Sicherheitsrand für Druckerränder; Kopf-/Fusszeilen siehe E-D58).
export const RASTER = {
  w: 297,
  h: 210,
  marker: 16, // Kantenlänge eines Eckmarkers inkl. weissem Rand
  // Mittelpunkte der Eckmarker (Reihenfolge wie CORNER_IDS); Box 8–24 mm vom Rand
  corners: [
    { x: 16, y: 16 },
    { x: 281, y: 16 },
    { x: 16, y: 194 },
    { x: 281, y: 194 },
  ],
  labelX: 8, // linke Kante der Beschriftungsspalte (Mittag/Abend, vertikal), bis gridX − 1,5
  gridX: 19, // linke Kante der ersten Spalte
  gridRight: 288, // rechte Kante der letzten Spalte
  headTop: 27, // Tagesnamen
  headH: 6,
  rowTop: [34, 109.5], // Mittag, Abend
  rowH: 73.5,
  gap: 1.5, // Abstand zwischen zwei Feldern
  rowSplit: 108.5, // Trennlinie Mittag/Abend für die Zuordnung (Mitte der Lücke)
  tol: 4, // Toleranz der Zuordnung in mm
  perField: 3, // Kärtchen pro Feld (Iteration 5: 3 statt 4)
  title: { x: 28, y: 8, w: 120, h: 11 },
  weekField: { x: 156, y: 11, w: 113, h: 8 },
  legend: { x: 28, y: 185.5, w: 241, h: 6 },
  guides: [23.5, 46.5], // Legehilfen ab Feldoberkante (zwischen den drei Kärtchenplätzen)
  guideInset: 2,
  slotTop: 1, // erster Kärtchenplatz ab Feldoberkante
  slotPitch: 23, // Kärtchenhöhe + 1 mm Abstand
  // Visuelle Hilfen (visuelle-hilfen.md § 1.6), nur bei Wochenbeginn ≠ Montag Mittag; Lage im Rand bzw. in der Zeilenlücke
  cut: { y: 107.9, h: 1.2, arrow: { x: 17, y: 107.1 }, label: { x: 8, y: 93, w: 9.5, h: 31 } },
  shop: { x: 154, y: 20, w: 115, h: 4.2 },
  readHint: { x: 28, y: 192, w: 241, h: 4.6 },
};
RASTER.colW = (RASTER.gridRight - RASTER.gridX) / 7;

// Kärtchen 35 × 22 mm (Druckvariante B). Iteration 5, Lesbarkeit: Name oben über die volle Breite (1. Zeile), weitere
// Zeilen rechts neben dem Code; Code 13 mm unten links (≥ 0,8 mm zur Schnittkante), «Nr.» und Symbol unten rechts.
export const CARD = {
  w: 35,
  h: 22,
  band: 1.8,
  marker: 13,
  markerX: 0.9,
  markerY: 8.2,
  name: { x: 1.2, y: 2.1, w: 33.5, h: 16.3, indent: 13.0 }, // Folgezeilen ab x 14,2 (rechts vom Code inkl. Ruhezone)
  no: { x: 14.2, y: 18.6, w: 20.4, h: 2.8 },
  line: { x: 14.2, y: 15.8, w: 20.2 },
  glyph: 3,
};

// Schwarzes Quadrat eines Markers (Erkennung liefert dessen Ecken)
export const MARKER_BLACK = {
  card: CARD.marker * (1 - 2 * MARKER.quiet), // 10,4 mm
  corner: RASTER.marker * (1 - 2 * MARKER.quiet), // 12.8 mm
};
export const CARD_MARKER_CENTER = { x: CARD.markerX + CARD.marker / 2, y: CARD.markerY + CARD.marker / 2 }; // 7,4 | 11,9
export const CARD_CENTER_FROM_MARKER = {
  dx: CARD.w / 2 - CARD_MARKER_CENTER.x, // 10,1
  dy: CARD.h / 2 - CARD_MARKER_CENTER.y, // -0,9
};

// Kärtchen-Bogen: A4 quer (Nachtrag Iteration 5: alle Druckarten quer), 8 × 8 = 64 Kärtchen, alles ≥ 8 mm vom Rand
export const SHEET = { w: 297, h: 210, margin: 8, head: 6, cols: 8, rows: 8 };
SHEET.x0 = (SHEET.w - SHEET.cols * CARD.w) / 2; // 8,5
SHEET.y0 = SHEET.margin + SHEET.head; // 14 → Kärtchen bis y 190, darunter Kontrolllinie (y 193)
SHEET.perPage = SHEET.rows * SHEET.cols; // 64
SHEET.headBox = { x: SHEET.x0, y: SHEET.margin, w: SHEET.cols * CARD.w, h: 5 };

// Wochenübersicht: A4 quer
export const OVERVIEW = { top: 12, side: 14, rowH: 70, labelW: 16 };

// 100-mm-Kontrolllinie (NFR-20): linke obere Ecke der Linie
export const CONTROL = {
  land: { x: 28, y: 198 },
  port: { x: 17.5, y: 283 },
  sheet: { x: 8.5, y: 193 }, // Kärtchen-Bogen A4 quer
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
    y: R.rowTop[meal === 'M' ? 0 : 1] + R.slotTop + pos * R.slotPitch, // Plätze 0–2 zwischen den Legehilfen
  };
}
