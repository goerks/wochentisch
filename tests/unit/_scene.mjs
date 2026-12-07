// Konstruierte Marker für Tests der Auswertung (ohne Bilder).
import { CARD, RASTER, CORNER_IDS, MARKER_BLACK } from '../../js/layout.js';
import { homography, project } from '../../js/geometry.js';

/** Kamera: Homographie mm → Bildpixel (perspektivisch). */
export function camera({ scale = 10, persp = 0.0004, rot = 0.15, ox = 300, oy = 200 } = {}) {
  const src = [{ x: 0, y: 0 }, { x: 297, y: 0 }, { x: 297, y: 210 }, { x: 0, y: 210 }];
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const dst = src.map((p) => {
    const k = 1 + persp * p.y * 3; // oben weiter weg
    const x = (p.x - 148) * scale / k;
    const y = (p.y - 105) * scale / k;
    return { x: ox + 1500 + c * x - s * y, y: oy + 1100 + s * x + c * y };
  });
  return homography(src, dst);
}

/** Quadrat (Mittelpunkt, Kante, Drehung in Grad) in mm → 4 Ecken (gedruckte Reihenfolge oben links im Uhrzeigersinn). */
function square(cx, cy, size, deg = 0) {
  const a = (deg * Math.PI) / 180;
  const h = size / 2;
  return [
    [-h, -h],
    [h, -h],
    [h, h],
    [-h, h],
  ].map(([x, y]) => ({ x: cx + x * Math.cos(a) - y * Math.sin(a), y: cy + x * Math.sin(a) + y * Math.cos(a) }));
}

export function cornerMarkers(H, ids = CORNER_IDS) {
  return CORNER_IDS.map((id, i) => ({ id, c: RASTER.corners[i] }))
    .filter((m) => ids.includes(m.id))
    .map(({ id, c }) => ({ id, corners: square(c.x, c.y, MARKER_BLACK.corner).map((p) => project(H, p)), hammingDistance: 0 }));
}

/** Kärtchen mit linker oberer Ecke (x, y) mm, Drehung um den Kärtchen-Mittelpunkt. */
export function cardMarker(H, id, x, y, deg = 0, blackScale = 1) {
  const cx = x + CARD.w / 2;
  const cy = y + CARD.h / 2;
  const mx = x + CARD.markerX + CARD.marker / 2;
  const my = y + CARD.markerY + CARD.marker / 2;
  const a = (deg * Math.PI) / 180;
  const rx = cx + (mx - cx) * Math.cos(a) - (my - cy) * Math.sin(a);
  const ry = cy + (mx - cx) * Math.sin(a) + (my - cy) * Math.cos(a);
  return { id, corners: square(rx, ry, MARKER_BLACK.card * blackScale, deg).map((p) => project(H, p)), hammingDistance: 0 };
}
