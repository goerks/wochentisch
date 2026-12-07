// Reine Rechenfunktionen ohne DOM (auch in Node testbar).
import { CORNER_IDS, RASTER, cellAt } from './layout.js';

/** Löst A·x = b (n×n) mit Gauss-Elimination und Pivotsuche. */
export function solve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

/** Homographie H (3×3, h33 = 1), die vier Quellpunkte auf vier Zielpunkte abbildet. */
export function homography(src, dst) {
  const A = [];
  const b = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i];
    const { x: u, y: v } = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  const h = solve(A, b);
  if (!h) return null;
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}

export function project(H, p) {
  const w = H[6] * p.x + H[7] * p.y + H[8];
  return { x: (H[0] * p.x + H[1] * p.y + H[2]) / w, y: (H[3] * p.x + H[4] * p.y + H[5]) / w };
}

export function center(corners) {
  const s = corners.reduce((a, c) => ({ x: a.x + c.x, y: a.y + c.y }), { x: 0, y: 0 });
  return { x: s.x / corners.length, y: s.y / corners.length };
}

/**
 * Ordnet erkannte Marker den Feldern des Rasters zu.
 * markers: [{ id, corners: [{x,y}×4] }] in Bildkoordinaten.
 * Ergebnis: { ok, missingCorners, H, slots: { '0M': [cardId…] }, placed: [...], outside: [...] }
 */
export function mapMarkers(markers) {
  const byId = new Map();
  for (const m of markers) {
    if (CORNER_IDS.includes(m.id) && !byId.has(m.id)) byId.set(m.id, m);
  }
  const missingCorners = CORNER_IDS.filter((id) => !byId.has(id));
  if (missingCorners.length) return { ok: false, missingCorners, slots: {}, placed: [], outside: [] };

  const src = CORNER_IDS.map((id) => center(byId.get(id).corners));
  const H = homography(src, RASTER.corners);
  if (!H) return { ok: false, missingCorners: [], slots: {}, placed: [], outside: [] };

  const placed = [];
  const outside = [];
  for (const m of markers) {
    if (CORNER_IDS.includes(m.id)) continue;
    const c = center(m.corners);
    const mm = project(H, c);
    const cell = cellAt(mm.x, mm.y);
    const item = { id: m.id, img: c, mm, cell };
    (cell ? placed : outside).push(item);
  }
  // Gleiche Karte zweimal an fast derselben Stelle (Doppelerkennung) nur einmal zählen
  const unique = [];
  for (const p of placed) {
    if (!unique.some((q) => q.id === p.id && Math.hypot(q.mm.x - p.mm.x, q.mm.y - p.mm.y) < 4)) unique.push(p);
  }
  unique.sort((a, b) => a.mm.y - b.mm.y);
  const slots = {};
  for (const p of unique) {
    const key = p.cell.day + p.cell.meal;
    (slots[key] ||= []).push(p.id);
  }
  return { ok: true, missingCorners: [], H, slots, placed: unique, outside };
}
