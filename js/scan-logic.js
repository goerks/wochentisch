// Auswertung der Marker-Erkennung (Architektur 3.10): Zusammenführen, Raster finden, Kärtchen zuordnen,
// Prüfansicht aufbauen und übernehmen. Rein, ohne DOM.
import { CARD, CARD_ID_MAX, CORNER_IDS, MARKER_BLACK, OLD_CORNER_IDS, RASTER, VALID_ID_MAX, cellAt, slotKey } from './layout.js';
import { cardCenter, homographyLS, invert, isConvexClockwise, markerFrame, polygonArea, project, quadCenter, quadSide } from './geometry.js';
import { T, cornerList } from './texts.js';
import { assignCard, createDish, dishByCard, dishById, findDishByName, nameBlank, setPeriodItems } from './store.js';
import { cellToMeal, PERIOD_LENGTH } from './planweek.js';

export const SCAN_LEVELS = [1600, 2400, 1100]; // lange Bildseite in px; 1100 nur bei fehlender Ecke
export const DISPLAY_MAX = 1600;
export const SIZE_TOL = 0.25; // Markerkante ± 25 %
export const ANGLE_TOL = 15; // Grad
export const MIN_AREA = 0.02; // Anteil der Bildfläche (ganzes Blatt)
export const MIN_CORNERS = 2; // Iteration 5: ab 2 erkannten Eckmarkern auswerten (8 Punkte)

/**
 * levels: [{ level, markers: [{ id, corners (Originalpixel), hammingDistance }] }]
 * → Marker[] ohne Doppelte (gleiche ID, Mittelpunkt näher als ½ Kante); Kopien an anderer Stelle bleiben.
 */
export function mergeDetections(levels) {
  const out = [];
  for (const lv of levels || []) {
    for (const m of lv.markers || []) {
      if (!Number.isInteger(m.id) || m.id < 0 || m.id > VALID_ID_MAX) continue; // G-02
      const c = quadCenter(m.corners);
      const side = quadSide(m.corners);
      const cand = { id: m.id, corners: m.corners, hammingDistance: m.hammingDistance ?? 0, level: lv.level, c, side };
      const i = out.findIndex((o) => o.id === m.id && Math.hypot(o.c.x - c.x, o.c.y - c.y) < Math.max(o.side, side) / 2);
      if (i < 0) out.push(cand);
      else {
        const o = out[i];
        if (cand.hammingDistance < o.hammingDistance || (cand.hammingDistance === o.hammingDistance && cand.level > o.level)) out[i] = cand;
      }
    }
  }
  return out.map(({ id, corners, hammingDistance, level }) => ({ id, corners, hammingDistance, level }));
}

/**
 * Eckmarker finden, Plausibilität prüfen (G-03, G-04), Homographie Bild → mm.
 * size: { width, height } des Bildes (für die Mindestfläche), optional.
 */
export function locateGrid(markers, size = null) {
  const cardsSeen = markers.filter((m) => m.id <= CARD_ID_MAX).length;
  const byId = new Map();
  let ambiguous = false;
  for (const id of CORNER_IDS) {
    const list = markers.filter((m) => m.id === id);
    if (!list.length) continue;
    list.sort((a, b) => a.hammingDistance - b.hammingDistance);
    if (list.length > 1 && list[0].hammingDistance === list[1].hammingDistance) ambiguous = true;
    byId.set(id, list[0]);
  }
  const missing = CORNER_IDS.filter((id) => !byId.has(id));
  // Iteration 5: Raster mit den Eck-Nummern bis Iteration 4 (240–243) → «veraltet, bitte neu drucken»
  if (missing.length === 4 && markers.some((m) => OLD_CORNER_IDS.includes(m.id))) return { ok: false, code: 'old-grid', missing, cardsSeen };
  if (missing.length === 4) return { ok: false, code: 'no-grid', missing, cardsSeen };
  // Iteration 5 (robuster Scan): ab 2 Eckmarkern auswerten; Homographie aus allen Eckpunkten aller Eckmarker
  if (missing.length > 4 - MIN_CORNERS) return { ok: false, code: 'missing-corners', missing, cardsSeen };
  if (ambiguous) return { ok: false, code: 'degenerate', missing: [], cardsSeen };

  const found = CORNER_IDS.map((id, i) => ({ id, i, m: byId.get(id) })).filter((f) => f.m);
  const cornerQuads = found.map((f) => f.m.corners);
  // jeder Eckmarker muss im Bild im Uhrzeigersinn liegen (gespiegelt/verdreht → degenerate, G-03)
  if (!cornerQuads.every((q) => isConvexClockwise(q))) return { ok: false, code: 'degenerate', missing: [], cardsSeen };
  if (found.length === 4) {
    const centers = cornerQuads.map(quadCenter);
    // Reihenfolge TL, TR, BR, BL (CORNER_IDS: TL, TR, BL, BR)
    if (!isConvexClockwise([centers[0], centers[1], centers[3], centers[2]])) return { ok: false, code: 'degenerate', missing: [], cardsSeen };
  }
  const img = [];
  const mm = [];
  for (const f of found) {
    const c = RASTER.corners[f.i];
    const h = MARKER_BLACK.corner / 2;
    const sq = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy }));
    f.m.corners.forEach((p, k) => {
      img.push(p);
      mm.push(sq[k]);
    });
  }
  const H = homographyLS(img, mm);
  const Hinv = H && invert(H);
  if (!H || !Hinv) return { ok: false, code: 'degenerate', missing: [], cardsSeen };
  // Passgenauigkeit: Eckpunkte zurückprojiziert höchstens 1,5 mm daneben (vertauschte Ecken → degenerate)
  const resid = Math.sqrt(img.reduce((a, p, k) => {
    const q = project(H, p);
    return a + (q.x - mm[k].x) ** 2 + (q.y - mm[k].y) ** 2;
  }, 0) / img.length);
  if (!(resid <= 1.5)) return { ok: false, code: 'degenerate', missing: [], cardsSeen };
  // Mindestgrösse: das ganze Blatt im Bild ≥ MIN_AREA der Bildfläche
  const sheet = [{ x: 0, y: 0 }, { x: RASTER.w, y: 0 }, { x: RASTER.w, y: RASTER.h }, { x: 0, y: RASTER.h }].map((p) => project(Hinv, p));
  if (size && Math.abs(polygonArea(sheet)) < MIN_AREA * size.width * size.height) return { ok: false, code: 'degenerate', missing: [], cardsSeen };
  for (const q of cornerQuads) {
    const f = markerFrame(H, q, MARKER_BLACK.corner);
    const okSide = Math.abs(f.side / MARKER_BLACK.corner - 1) <= SIZE_TOL;
    const okAngle = f.angles.every((a) => Math.abs(a - 90) <= ANGLE_TOL);
    if (!okSide || !okAngle) return { ok: false, code: 'degenerate', missing: [], cardsSeen };
  }
  return { ok: true, H, Hinv, cornerQuads, cardsSeen, missing, residualMm: resid };
}

/** Kärtchen zuordnen (E-05): → { placed, outside, rejected } */
export function mapCards(markers, H) {
  const placed = [];
  const outside = [];
  const rejected = [];
  for (const m of markers) {
    if (m.id > CARD_ID_MAX) continue;
    const frame = markerFrame(H, m.corners, MARKER_BLACK.card);
    if (Math.abs(frame.side / MARKER_BLACK.card - 1) > SIZE_TOL) {
      rejected.push({ id: m.id, reason: 'size' });
      continue;
    }
    const mm = cardCenter(frame);
    const cell = cellAt(mm.x, mm.y);
    const item = { id: m.id, mm, frame, quad: m.corners };
    if (cell) placed.push({ ...item, slot: slotKey(cell.day, cell.meal) });
    else outside.push(item);
  }
  return { placed, outside, rejected };
}

/** Reihenfolge im Feld nach Höhe (oben zuerst), bei Δy < 5 mm nach x. → { '0M': [id…] }
 * Schlüssel = Rasterfeld (Spalte 0–6 + Mahlzeit); die Zuordnung zu Datum und Mahlzeit macht cellToMeal(). */
export function slotsFromPlaced(placed) {
  const by = {};
  for (const p of placed) (by[p.slot] ||= []).push(p);
  const out = {};
  for (const k of Object.keys(by).sort()) {
    out[k] = by[k].sort((a, b) => (Math.abs(a.mm.y - b.mm.y) < 5 ? a.mm.x - b.mm.x : a.mm.y - b.mm.y)).map((p) => p.id);
  }
  return out;
}

/** locateGrid + mapCards + Fehler 'no-cards' (US-22 AK3). */
export function analyze(markers, size = null) {
  const grid = locateGrid(markers, size);
  if (!grid.ok) return grid;
  const m = mapCards(markers, grid.H);
  if (!m.placed.length) return { ok: false, code: 'no-cards', missing: [], cardsSeen: grid.cardsSeen };
  return { ok: true, ...grid, ...m, slots: slotsFromPlaced(m.placed) };
}

/** Art einer Nummer im aktuellen Zustand. */
export function cardKind(state, card) {
  if (dishByCard(state, card)) return 'known';
  if (state.blanks.includes(card)) return 'blank';
  if (state.retired.includes(card)) return 'retired';
  return 'unknown';
}

/** Offene Nummern aus den (ggf. bearbeiteten) Feldern, jede nur einmal (US-24 AK4). */
export function toResolveOf(slots) {
  const out = [];
  for (const k of Object.keys(slots)) for (const e of slots[k]) if (e.kind !== 'known' && !out.includes(e.card)) out.push(e.card);
  return out;
}

/** → { slots: { '0M': [{ card, dishId|null, kind }] }, toResolve, outsideCount, total } */
export function buildReview(analysis, state) {
  const slots = {};
  let total = 0;
  for (const [k, ids] of Object.entries(analysis.slots)) {
    slots[k] = ids.map((card) => {
      total++;
      const kind = cardKind(state, card);
      return { card, dishId: kind === 'known' ? dishByCard(state, card).id : null, kind };
    });
  }
  return { slots, toResolve: toResolveOf(slots), outsideCount: analysis.outside.length, total };
}

/** Ist eine Auflösung vollständig? */
export function resolutionComplete(r) {
  if (!r) return false;
  if (r.type === 'ignore') return true;
  if (r.type === 'assign') return !!r.dishId;
  if (r.type === 'name' || r.type === 'new') return !!String(r.name || '').trim();
  return false;
}

/**
 * Übernimmt die Prüfansicht in die Planwoche ab start (mutiert state).
 * Rasterfeld → Datum + Mahlzeit über cellToMeal() mit dem eingestellten Wochenbeginn.
 * resolutions: { [card]: { type: 'name'|'assign'|'new'|'ignore', … } }
 * → { added, ok } – ok=false, wenn noch Auflösungen fehlen (nichts geändert).
 */
export function applyReview(state, review, resolutions, { start, mode = 'replace' }) {
  const pending = toResolveOf(review.slots);
  if (!pending.every((c) => resolutionComplete(resolutions[c]))) return { ok: false, added: 0 };
  const map = new Map();
  for (const card of pending) {
    const r = resolutions[card];
    if (r.type === 'ignore') continue;
    if (r.type === 'assign') {
      if (dishById(state, r.dishId) && assignCard(state, r.dishId, card)) map.set(card, r.dishId);
      continue;
    }
    // name (leeres Kärtchen) oder new (unbekannte Nummer)
    const existing = findDishByName(state, r.name);
    if (existing) {
      map.set(card, existing.id);
      continue;
    }
    const res = state.blanks.includes(card) ? nameBlank(state, card, r) : createDish(state, { name: r.name, cat: r.cat, card });
    if (res.dish) map.set(card, res.dish.id);
  }
  const lists = Array.from({ length: PERIOD_LENGTH }, () => []);
  let added = 0;
  for (const [k, entries] of Object.entries(review.slots)) {
    const target = cellToMeal(Number(k[0]), k[1], start, state.settings.weekStart);
    if (!target) continue;
    const ids = entries.map((e) => (e.kind === 'known' ? e.dishId : map.get(e.card))).filter((id) => id && dishById(state, id));
    lists[target.index].push(...ids);
    added += ids.length;
  }
  setPeriodItems(state, start, lists, mode);
  return { ok: true, added };
}

/** Fehlermeldung (US-22): → { title, text, extra? } */
export function errorMessage(err) {
  switch (err.code) {
    case 'not-image':
    case 'decode':
      return { title: T.notImage, text: T.notImageHint };
    case 'unreadable':
      return { title: T.unreadableImage, text: T.unreadableImageHint };
    case 'no-grid':
      return { title: T.noGrid, text: T.noGridHint, extra: err.cardsSeen > 0 ? T.cardsNoGrid : '' };
    case 'old-grid':
      return { title: T.oldGrid, text: T.oldGridHint };
    case 'missing-corners':
      return { title: T.missingCorners(cornerList(err.missing), err.missing.length), text: T.missingCornersHint };
    case 'degenerate':
      return { title: T.degenerate, text: T.degenerateHint };
    case 'no-cards':
      return { title: T.noCards, text: T.noCardsHint };
    default:
      return { title: T.unknownError, text: '' };
  }
}

/** Projizierte Kärtchen-Umrisse in mm (für das Overlay). */
export function cardOutlineMm(frame) {
  const c = cardCenter(frame);
  const { ex, ey } = frame;
  const hw = CARD.w / 2;
  const hh = CARD.h / 2;
  return [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
  ].map(([a, b]) => ({ x: c.x + a * ex.x + b * ey.x, y: c.y + a * ex.y + b * ey.y }));
}

// ---------- Bildgrösse aus dem Dateikopf (R-07) ----------

/**
 * Breite und Höhe eines JPEG (SOF) oder PNG (IHDR) aus den ersten Bytes, mit EXIF-Ausrichtung
 * (5–8 vertauscht Breite und Höhe). → { width, height, orientation } | null
 */
export function imageSize(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const u16 = (i, le = false) => (le ? b[i] | (b[i + 1] << 8) : (b[i] << 8) | b[i + 1]);
  const u32 = (i, le = false) => (le ? (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16)) + b[i + 3] * 0x1000000 : b[i] * 0x1000000 + ((b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]));
  if (b.length >= 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    return { width: u32(16), height: u32(20), orientation: 1 };
  }
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  let orientation = 1;
  let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    if (marker === 0xff) {
      i++;
      continue;
    }
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      i += 2;
      continue;
    }
    const len = u16(i + 2);
    const seg = i + 4;
    if (marker === 0xe1 && b[seg] === 0x45 && b[seg + 1] === 0x78 && b[seg + 2] === 0x69 && b[seg + 3] === 0x66) {
      const t = seg + 6;
      const le = b[t] === 0x49;
      const ifd = t + u32(t + 4, le);
      const n = ifd + 2 <= b.length ? u16(ifd, le) : 0;
      for (let k = 0; k < n; k++) {
        const e = ifd + 2 + k * 12;
        if (e + 12 > b.length) break;
        if (u16(e, le) === 0x0112) orientation = u16(e + 8, le);
      }
    }
    // SOF0–SOF15 ohne DHT (C4), JPG (C8), DAC (CC)
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      if (seg + 5 > b.length) return null;
      const height = u16(seg + 1);
      const width = u16(seg + 3);
      return orientation >= 5 && orientation <= 8 ? { width: height, height: width, orientation } : { width, height, orientation };
    }
    i += 2 + len;
  }
  return null;
}

/** Zielbreite für das Dekodieren (R-07): lange Seite > 2 × max → auf max verkleinern, sonst null (volle Auflösung). */
export function decodeWidth(size, max = 2400) {
  if (!size || !size.width || !size.height) return null;
  const long = Math.max(size.width, size.height);
  if (long <= 2 * max) return null;
  return Math.round((size.width * max) / long);
}
