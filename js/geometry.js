// Reine Rechenfunktionen ohne DOM (auch in Node testbar).
import { CARD_CENTER_FROM_MARKER } from './layout.js';

/** Löst A·x = b (n×n) mit Gauss-Jordan-Elimination und Pivotsuche; null bei singulärer Matrix. */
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
      if (f === 0) continue;
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  const x = M.map((row, i) => row[n] / row[i]);
  return x.every(Number.isFinite) ? x : null;
}

/** Homographie H (3×3 zeilenweise, h33 = 1), die vier Quellpunkte auf vier Zielpunkte abbildet. */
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

/** Normalisierung (Hartley): Schwerpunkt 0, mittlerer Abstand √2. → { T, pts } */
function normalize(pts) {
  const n = pts.length;
  const cx = pts.reduce((a, p) => a + p.x, 0) / n;
  const cy = pts.reduce((a, p) => a + p.y, 0) / n;
  const d = pts.reduce((a, p) => a + Math.hypot(p.x - cx, p.y - cy), 0) / n || 1;
  const k = Math.SQRT2 / d;
  return { T: [k, 0, -k * cx, 0, k, -k * cy, 0, 0, 1], pts: pts.map((p) => ({ x: k * (p.x - cx), y: k * (p.y - cy) })) };
}

const mul3 = (A, B) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]));

/**
 * Homographie aus n ≥ 4 Punktpaaren (Iteration 5, robuster Scan): normalisierte DLT mit kleinsten Quadraten
 * (h33 = 1, Normalgleichungen). Mit genau 4 Paaren identisch mit homography(). → H (src → dst) oder null.
 */
export function homographyLS(src, dst) {
  if (src.length < 4 || src.length !== dst.length) return null;
  const a = normalize(src);
  const b = normalize(dst);
  const N = Array.from({ length: 8 }, () => new Array(8).fill(0));
  const r = new Array(8).fill(0);
  const add = (row, val) => {
    for (let i = 0; i < 8; i++) {
      r[i] += row[i] * val;
      for (let j = 0; j < 8; j++) N[i][j] += row[i] * row[j];
    }
  };
  for (let i = 0; i < src.length; i++) {
    const { x, y } = a.pts[i];
    const { x: u, y: v } = b.pts[i];
    add([x, y, 1, 0, 0, 0, -u * x, -u * y], u);
    add([0, 0, 0, x, y, 1, -v * x, -v * y], v);
  }
  const h = solve(N, r);
  if (!h) return null;
  const Hn = [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
  const Tbi = invert(b.T);
  if (!Tbi) return null;
  const H = mul3(Tbi, mul3(Hn, a.T));
  if (!H.every(Number.isFinite) || Math.abs(H[8]) < 1e-15) return null;
  return H.map((v) => v / H[8]);
}

/** Inverse einer Homographie (G-07), normiert auf h33 = 1; null bei Singularität. */
export function invert(H) {
  const [a, b, c, d, e, f, g, h, i] = H;
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C;
  if (!Number.isFinite(det) || Math.abs(det) < 1e-15) return null;
  const inv = [A, -(b * i - c * h), b * f - c * e, B, a * i - c * g, -(a * f - c * d), C, -(a * h - b * g), a * e - b * d].map(
    (v) => v / det,
  );
  const s = inv[8];
  if (Math.abs(s) < 1e-15) return inv;
  return inv.map((v) => v / s);
}

export function project(H, p) {
  const w = H[6] * p.x + H[7] * p.y + H[8];
  return { x: (H[0] * p.x + H[1] * p.y + H[2]) / w, y: (H[3] * p.x + H[4] * p.y + H[5]) / w };
}

/** Mittelpunkt eines Vierecks als Schnitt der Diagonalen (G-05); Fallback Mittelwert. */
export function quadCenter(q) {
  const [p0, p1, p2, p3] = q;
  const d1x = p2.x - p0.x;
  const d1y = p2.y - p0.y;
  const d2x = p3.x - p1.x;
  const d2y = p3.y - p1.y;
  const den = d1x * d2y - d1y * d2x;
  if (Math.abs(den) < 1e-9) {
    return { x: (p0.x + p1.x + p2.x + p3.x) / 4, y: (p0.y + p1.y + p2.y + p3.y) / 4 };
  }
  const t = ((p1.x - p0.x) * d2y - (p1.y - p0.y) * d2x) / den;
  return { x: p0.x + t * d1x, y: p0.y + t * d1y };
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Mittlere Kantenlänge eines Vierecks. */
export function quadSide(q) {
  return (dist(q[0], q[1]) + dist(q[1], q[2]) + dist(q[2], q[3]) + dist(q[3], q[0])) / 4;
}

/** Fläche (Gauss), positiv bei Uhrzeigersinn im Bildkoordinatensystem (y nach unten). */
export function polygonArea(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    s += a.x * b.y - b.x * a.y;
  }
  return s / 2;
}

/** Konvexes Viereck in der Reihenfolge TL, TR, BR, BL (im Uhrzeigersinn bei y nach unten)? */
export function isConvexClockwise(pts) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const c = pts[(i + 2) % n];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (!(cross > 0)) return false;
  }
  return true;
}

/**
 * Lage eines Markers in mm: Ecken (Bild) mit H projizieren, Einheitsvektoren je mm (G-01).
 * corners: Bildecken in der Reihenfolge der gedruckten Ecken (oben links, im Uhrzeigersinn).
 * blackSize: Kantenlänge des schwarzen Quadrats in mm.
 */
export function markerFrame(H, corners, blackSize) {
  const q = corners.map((c) => project(H, c));
  const ex = {
    x: (q[1].x - q[0].x + (q[2].x - q[3].x)) / 2 / blackSize,
    y: (q[1].y - q[0].y + (q[2].y - q[3].y)) / 2 / blackSize,
  };
  const ey = {
    x: (q[3].x - q[0].x + (q[2].x - q[1].x)) / 2 / blackSize,
    y: (q[3].y - q[0].y + (q[2].y - q[1].y)) / 2 / blackSize,
  };
  const angle = (a, b, c) => {
    const v1 = { x: a.x - b.x, y: a.y - b.y };
    const v2 = { x: c.x - b.x, y: c.y - b.y };
    const cos = (v1.x * v2.x + v1.y * v2.y) / (Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y));
    return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  };
  const angles = q.map((p, i) => angle(q[(i + 3) % 4], p, q[(i + 1) % 4]));
  return { center: quadCenter(q), ex, ey, side: quadSide(q), angles, quad: q };
}

/** Kärtchen-Mittelpunkt in mm aus der Marker-Lage (E-05). */
export function cardCenter(frame) {
  const { dx, dy } = CARD_CENTER_FROM_MARKER;
  return {
    x: frame.center.x + dx * frame.ex.x + dy * frame.ey.x,
    y: frame.center.y + dx * frame.ex.y + dy * frame.ey.y,
  };
}
