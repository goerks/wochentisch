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

// Raster: A4 quer, Druckvariante B, Iteration 5 «ganze Breite»: 7 Spalten von Sicherheitsrand zu Sicherheitsrand
// (Beschriftungsspalte 4,5 mm + Felder bis 8 mm vor dem rechten Rand). Eckmarker in Kopf- und Fusszone, oben 8 mm,
// unten 10 mm vom Papierrand (iOS-Fusszeile); Ruhezone 3 mm um jeden Marker bleibt frei.
export const RASTER = {
  w: 297,
  h: 210,
  marker: 16, // Kantenlänge eines Eckmarkers inkl. weissem Rand
  // Mittelpunkte der Eckmarker (Reihenfolge wie CORNER_IDS); Box oben y 8–24, unten y 184–200 (10 mm Rand)
  corners: [
    { x: 16, y: 16 },
    { x: 281, y: 16 },
    { x: 16, y: 192 },
    { x: 281, y: 192 },
  ],
  labelX: 8, // Beschriftungsspalte Mittag/Abend (gedreht), 8–12,5 mm
  gridX: 14.5, // linke Kante der ersten Spalte
  gridRight: 289, // rechte Kante der letzten Spalte (8 mm Rand)
  headTop: 27, // Tagesnamen (unter der Ruhezone der oberen Marker)
  headH: 4.5,
  rowTop: [32, 107.25], // Mittag, Abend
  rowH: 73.75, // Felder enden bei 181 (Ruhezone der unteren Marker ab 181)
  gap: 1.2, // Abstand zwischen zwei Feldern
  rowSplit: 106.5, // Trennlinie Mittag/Abend für die Zuordnung (Mitte der Lücke)
  tol: 4, // Toleranz der Zuordnung in mm
  perField: 3, // Kärtchen pro Feld
  title: { x: 27, y: 8, w: 120, h: 10 },
  weekField: { x: 150, y: 9.5, w: 120, h: 7 },
  legend: { x: 27, y: 184.5, w: 243, h: 5 },
  guides: [23.6, 46.4], // Legehilfen ab Feldoberkante (zwischen den drei Kärtchenplätzen)
  guideInset: 2,
  slotTop: 0.8, // erster Kärtchenplatz ab Feldoberkante
  slotPitch: 22.8, // Kärtchenhöhe + 0,8 mm Abstand
  // Visuelle Hilfen (visuelle-hilfen.md § 1.6), nur bei Wochenbeginn ≠ Montag Mittag
  cut: { y: 105.9, h: 1.2, arrow: { x: 12.3, y: 105.1 }, label: { x: 8, y: 91, w: 4.5, h: 31 } },
  shop: { x: 150, y: 18, w: 120, h: 4.2 },
  readHint: { x: 27, y: 189.8, w: 243, h: 4.2 },
};
RASTER.colW = (RASTER.gridRight - RASTER.gridX) / 7; // 39,21 mm

// Kärtchen (Iteration 5, ganze Breite): Breite = Feld − 2 × 0,8 mm Luft, Höhe 22 mm (3 pro Feld + 4,6 mm für die
// Start-/Ende-Marke). Name oben über die volle Breite (Zeile 1), weitere Zeilen rechts vom Code; Code 13 mm unten links
// (≥ 0,8 mm zur Schnittkante), «Nr.» und Symbol unten rechts.
export const CARD = {
  w: 36.4,
  h: 22,
  band: 1.8,
  marker: 13,
  markerX: 0.9,
  markerY: 8.2,
  name: { x: 1.2, y: 2.1, w: 34.9, h: 16.3, indent: 13.0 }, // Folgezeilen ab x 14,2 (rechts vom Code inkl. Ruhezone)
  no: { x: 14.2, y: 18.6, w: 21.8, h: 2.8 },
  line: { x: 14.2, y: 15.8, w: 21.6 },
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

// Kärtchen-Bogen: A4 quer, so viele Spalten wie in die Breite passen (7 × 36,4 = 254,8 mm), 8 Zeilen = 56 Kärtchen;
// gleich grosse Kärtchen wie im Raster, Rest als Rand (≥ 8 mm)
export const SHEET = { w: 297, h: 210, margin: 8, head: 6 };
SHEET.cols = Math.floor((SHEET.w - 2 * SHEET.margin) / CARD.w); // 7
SHEET.rows = Math.floor((SHEET.h - 2 * SHEET.margin - SHEET.head - 8) / CARD.h); // 8 (darunter Kontrolllinie)
SHEET.x0 = (SHEET.w - SHEET.cols * CARD.w) / 2; // 21,1
SHEET.y0 = SHEET.margin + SHEET.head; // 14 → Kärtchen bis y 190
SHEET.perPage = SHEET.rows * SHEET.cols; // 56
SHEET.headBox = { x: SHEET.x0, y: SHEET.margin, w: SHEET.cols * CARD.w, h: 5 };

// Wochenübersicht: A4 quer
export const OVERVIEW = { top: 12, side: 14, rowH: 70, labelW: 16 };

// 100-mm-Kontrolllinie (NFR-20): linke obere Ecke der Linie
export const CONTROL = {
  land: { x: 27, y: 195.3 },
  port: { x: 17.5, y: 283 },
  sheet: { x: 21.1, y: 193 }, // Kärtchen-Bogen A4 quer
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
