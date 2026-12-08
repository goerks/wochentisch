// Overlay der Prüfansicht (Architektur 3.10 Schritt 5): Canvas, Beschriftung nur mit fillText (keine Injektion).
import { RASTER } from '../layout.js';
import { T } from '../texts.js';
import { project } from '../geometry.js';
import { cardOutlineMm } from '../scan-logic.js';

const COL = { ok: '#1E8A4C', unknown: '#C2410C', outside: '#6E6860', grid: '#0E5FA8' };

/**
 * canvas: Ziel; display: ImageBitmap (max. 1600 px); size: { width, height } des Originals;
 * analysis: Ergebnis von analyze(); labelFor(id) → { text, unknown }
 */
/** → [{ id, x, y, r }] Kärtchen-Mitten in Canvas-Pixeln (B-06: Tipp zeigt den Namen). opts.fontScale: grössere Beschriftung.
 * opts.numbersOnly: nur «Nr. n» (kleines Vorschaubild, U-07). Namen werden auf die Kärtchenbreite gekürzt (keine Überlappung). */
export function drawOverlay(canvas, display, size, analysis, labelFor, opts = {}) {
  if (!display) return;
  canvas.width = display.width;
  canvas.height = display.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(display, 0, 0);
  const k = display.width / size.width;
  const lw = Math.max(2, display.width / 500);
  const P = (p) => {
    const q = project(analysis.Hinv, p);
    return { x: q.x * k, y: q.y * k };
  };
  const poly = (pts, color, { dash = null, width = lw } = {}) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.setLineDash(dash || []);
    ctx.lineWidth = width + 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.stroke();
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.setLineDash([]);
  };
  const rect = (x, y, w, h) => [P({ x, y }), P({ x: x + w, y }), P({ x: x + w, y: y + h }), P({ x, y: y + h })];
  const R = RASTER;
  // Feldgrenzen
  for (const top of R.rowTop) {
    for (let d = 0; d < 7; d++) poly(rect(R.gridX + d * R.colW + R.gap / 2, top, R.colW - R.gap, R.rowH), COL.grid, { dash: [8, 5], width: lw * 0.8 });
  }
  // Eckmarker
  analysis.cornerQuads.forEach((q) => {
    const pts = q.map((p) => ({ x: p.x * k, y: p.y * k }));
    poly(pts, COL.ok, { width: lw * 1.4 });
  });
  const font = Math.max(12, Math.round((display.width / 80) * (opts.fontScale || 1)));
  ctx.font = `700 ${font}px -apple-system, system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  const label = (text, p, color = '#111') => {
    ctx.lineWidth = Math.max(3, font / 4);
    ctx.strokeStyle = '#fff';
    ctx.strokeText(text, p.x, p.y);
    ctx.fillStyle = color;
    ctx.fillText(text, p.x, p.y);
  };
  const badge = (p) => {
    const r = font * 0.75;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = COL.unknown;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText('?', p.x, p.y + 1);
    ctx.textAlign = 'left';
  };
  const hits = [];
  for (const c of analysis.placed) {
    const out = cardOutlineMm(c.frame).map(P);
    const l = labelFor(c.id);
    poly(out, l.unknown ? COL.unknown : COL.ok);
    const mid = { x: (out[0].x + out[1].x + out[2].x + out[3].x) / 4, y: (out[0].y + out[1].y + out[2].y + out[3].y) / 4 };
    hits.push({ id: c.id, x: mid.x, y: mid.y, r: Math.hypot(out[2].x - out[0].x, out[2].y - out[0].y) / 2 });
    let t = opts.numbersOnly ? String(c.id) : l.text;
    const maxW = Math.hypot(out[1].x - out[0].x, out[1].y - out[0].y) * 0.95;
    while (t.length > 1 && ctx.measureText(t).width > maxW) t = t.slice(0, -2) + '…';
    label(t, { x: mid.x - ctx.measureText(t).width / 2, y: mid.y });
    if (l.unknown) badge(out[1]);
  }
  for (const c of analysis.outside) {
    const out = cardOutlineMm(c.frame).map(P);
    poly(out, COL.outside, { dash: [6, 4] });
    label(T.outsideShort, { x: out[3].x, y: out[3].y + font });
  }
  return hits;
}
