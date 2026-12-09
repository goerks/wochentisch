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

// Raster: A4 quer, Druckvariante B. Iteration 5 (Gerätetest: untere Marker abgeschnitten): Eckmarker inkl. weissem Rand
// ≥ 12 mm von links/rechts/oben und ≥ 20 mm vom unteren Papierrand; unten nichts Wichtiges näher als 12 mm am Rand.
// 7 Spalten über die Breite (Beschriftung 9–12,5 mm, Felder 14,5–287 mm), Felder zwischen Kopf- und Fussmarkern.
export const RASTER = {
  w: 297,
  h: 210,
  marker: 16, // Kantenlänge eines Eckmarkers inkl. weissem Rand
  // Mittelpunkte der Eckmarker (Reihenfolge wie CORNER_IDS); Box oben y 12–28, unten y 174–190 (20 mm Rand)
  corners: [
    { x: 20, y: 20 },
    { x: 277, y: 20 },
    { x: 20, y: 182 },
    { x: 277, y: 182 },
  ],
  labelX: 9, // Beschriftungsspalte Mittag/Abend (gedreht), 9–12,5 mm
  gridX: 14.5, // linke Kante der ersten Spalte
  gridRight: 287, // rechte Kante der letzten Spalte (10 mm Rand)
  headTop: 29.5, // Tagesnamen (1,5 mm unter den oberen Markern)
  headH: 4,
  rowTop: [34, 103.7], // Mittag, Abend
  rowH: 68.5, // 3 Kärtchen à 22 mm + Luft; Felder enden bei 172,2 (1,8 mm über den unteren Markern)
  gap: 1.2, // Abstand zwischen zwei Feldern
  rowSplit: 103.1, // Trennlinie Mittag/Abend für die Zuordnung (Mitte der Lücke)
  tol: 4, // Toleranz der Zuordnung in mm
  perField: 3, // Kärtchen pro Feld
  title: { x: 31, y: 12, w: 115, h: 9 },
  weekField: { x: 150, y: 13, w: 116, h: 7 },
  legend: { x: 31, y: 174.5, w: 235, h: 5 },
  guides: [23.2, 46.0], // Legehilfen ab Feldoberkante (zwischen den drei Kärtchenplätzen)
  guideInset: 2,
  slotTop: 0.4, // erster Kärtchenplatz ab Feldoberkante
  slotPitch: 22.8, // Kärtchenhöhe + 0,8 mm Abstand → 3. Kärtchen endet 68 mm unter der Feldoberkante
  // Visuelle Hilfen (visuelle-hilfen.md § 1.6), nur bei Wochenbeginn ≠ Montag Mittag
  cut: { y: 102.5, h: 1.2, arrow: { x: 12.3, y: 101.7 }, label: { x: 9, y: 87.5, w: 3.5, h: 31 } },
  shop: { x: 150, y: 21, w: 116, h: 4.2 },
  readHint: { x: 31, y: 180, w: 235, h: 4.2 },
};
RASTER.colW = (RASTER.gridRight - RASTER.gridX) / 7; // 38,93 mm

// Kärtchen: Breite = Feld − 2 × 0,8 mm Luft, Höhe 22 mm (3 pro Feld). Name oben über die volle Breite (Zeile 1), weitere
// Zeilen rechts vom Code; Code 13 mm unten links (≥ 0,8 mm zur Schnittkante), «Nr.» und Symbol unten rechts.
export const CARD = {
  w: 36.1,
  h: 22,
  band: 1.8,
  marker: 13,
  markerX: 0.9,
  markerY: 8.2,
  name: { x: 1.2, y: 2.1, w: 34.6, h: 16.3, indent: 13.0 }, // Folgezeilen ab x 14,2 (rechts vom Code inkl. Ruhezone)
  no: { x: 14.2, y: 18.6, w: 21.5, h: 2.8 },
  line: { x: 14.2, y: 15.8, w: 21.3 },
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

// Kärtchen-Bogen: A4 quer, gleiche Ränder wie das Raster (≥ 12 mm seitlich/oben, Kärtchen enden ≥ 20 mm über dem
// unteren Rand): 7 × 7 = 49 Kärtchen in Rastergrösse, Rest als Rand
export const SHEET = { w: 297, h: 210, margin: 12, head: 6, bottom: 20 };
SHEET.cols = Math.floor((SHEET.w - 2 * SHEET.margin) / CARD.w); // 7
SHEET.rows = Math.floor((SHEET.h - SHEET.bottom - SHEET.margin - SHEET.head) / CARD.h); // 7
SHEET.x0 = (SHEET.w - SHEET.cols * CARD.w) / 2; // 22,15
SHEET.y0 = SHEET.margin + SHEET.head; // 18 → Kärtchen bis y 172, darunter Kontrolllinie
SHEET.perPage = SHEET.rows * SHEET.cols; // 49
SHEET.headBox = { x: SHEET.x0, y: SHEET.margin, w: SHEET.cols * CARD.w, h: 5 };

// Wochenübersicht: A4 quer
export const OVERVIEW = { top: 12, side: 14, rowH: 70, labelW: 16 };

// 100-mm-Kontrolllinie (NFR-20): linke obere Ecke der Linie
export const CONTROL = {
  land: { x: 31, y: 186 }, // ≥ 20 mm über dem unteren Rand
  port: { x: 17.5, y: 283 },
  sheet: { x: 22.15, y: 176 }, // Kärtchen-Bogen A4 quer
  overview: { x: 14, y: 188 },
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
