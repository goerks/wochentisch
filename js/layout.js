// Geometrie der Druckvorlagen in Millimetern.
// Druck (print.js) und Erkennung (scan.js) verwenden dieselben Werte.

export const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
export const DAYS_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export const MEALS = [
  { key: 'M', label: 'Mittag' },
  { key: 'A', label: 'Abend' },
];

// Marker-Wörterbuch ARUCO_MIP_36h12: 250 Codes (0–249).
// 0–239 Kärtchen, 240–243 Ecken des Rasters.
export const CARD_ID_MAX = 239;
export const CORNER_IDS = [240, 241, 242, 243]; // oben links, oben rechts, unten links, unten rechts

// Raster: A4 quer
export const RASTER = {
  w: 297,
  h: 210,
  marker: 16, // Kantenlänge eines Eckmarkers inkl. weissem Rand
  // Mittelpunkte der Eckmarker
  corners: [
    { x: 20, y: 20 },
    { x: 277, y: 20 },
    { x: 20, y: 190 },
    { x: 277, y: 190 },
  ],
  labelX: 31, // linke Kante der Beschriftungsspalte
  gridX: 51, // linke Kante Montag
  gridRight: 266, // rechte Kante Sonntag
  headTop: 31, // Tagesnamen
  rowTop: [38, 111], // Mittag, Abend
  rowH: 71,
  gap: 1.5,
};
RASTER.colW = (RASTER.gridRight - RASTER.gridX) / 7;

// Kärtchen
export const CARD = { w: 29, h: 14, band: 1.6, marker: 10 };

// Kärtchen-Bogen: A4 hoch
export const SHEET = { w: 210, h: 297, margin: 10, head: 12, cols: 6 };
SHEET.rows = Math.floor((SHEET.h - 2 * SHEET.margin - SHEET.head) / CARD.h);

/** Feld (Tag, Mahlzeit) zu einem Punkt in Raster-Millimetern, sonst null. */
export function cellAt(x, y) {
  if (x < RASTER.gridX || x > RASTER.gridRight) return null;
  const day = Math.floor((x - RASTER.gridX) / RASTER.colW);
  if (day < 0 || day > 6) return null;
  for (let m = 0; m < 2; m++) {
    const top = RASTER.rowTop[m];
    if (y >= top && y <= top + RASTER.rowH) return { day, meal: MEALS[m].key };
  }
  return null;
}
