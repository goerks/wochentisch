// Druckseiten als HTML (Masse ausschliesslich aus layout.js, Typografie in css/print.css).
// Alle Nutzertexte werden mit esc() escaped (NFR-33).
import { CARD, CONTROL, CORNER_IDS, MEALS, OVERVIEW, RASTER, SHEET } from './layout.js';
import { markerSvg } from './markers.js';
import { BLANK, CATEGORIES, cat } from './categories.js';
import { esc } from './html.js';
import { T } from './texts.js';
import { columnWeekdays, datesLabel, DEFAULT_WEEK_START, gridCells, isDefaultWeekStart, periodLabel, weekStartLabel, WEEKDAYS, WEEKDAYS_SHORT, dateLabel } from './planweek.js';

const r2 = (v) => Math.round(v * 1000) / 1000;
const at = (x, y, w, h) => `left:${r2(x)}mm;top:${r2(y)}mm;width:${r2(w)}mm;height:${r2(h)}mm`;

/** Kategorie-Symbol für den Druck (Strich schwarz). */
export function glyph(key, cls = 'gl') {
  const c = key === 'blank' ? BLANK : cat(key);
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${c.symbol}</svg>`;
}

/** 100-mm-Kontrolllinie (NFR-20, P-03). pos: { x, y } oder 'land' | 'port' | 'overview'. */
export function controlLine(pos, text = T.pControl) {
  const p = typeof pos === 'string' ? CONTROL[pos] : pos;
  return (
    `<div class="ab ctrl" style="left:${p.x}mm;top:${p.y}mm;height:${CONTROL.h}mm">` +
    `<span class="bar" style="width:${CONTROL.len}mm;height:${CONTROL.h}mm"></span><span class="ctrl-t">${esc(text)}</span></div>`
  );
}

/** Leeres Wochenraster; Spalten beginnen beim Wochentag des Wochenbeginns (setting). */
export function rasterPage(setting = DEFAULT_WEEK_START) {
  const R = RASTER;
  const cols = columnWeekdays(setting);
  const custom = !isDefaultWeekStart(setting);
  let h = `<section class="pg land raster">`;
  R.corners.forEach((c, i) => {
    h += `<div class="ab mkbox" data-marker="${CORNER_IDS[i]}" style="${at(c.x - R.marker / 2, c.y - R.marker / 2, R.marker, R.marker)}">${markerSvg(CORNER_IDS[i], R.marker + 'mm')}</div>`;
  });
  h += `<div class="ab r-title" style="${at(R.title.x, R.title.y, R.title.w, R.title.h)}">${esc(T.pTitle)}</div>`;
  h += `<div class="ab r-week" style="${at(R.weekField.x, R.weekField.y, R.weekField.w, R.weekField.h)}">${esc(T.pWeekField)}</div>`;
  // D-05: Zeile «Wochenbeginn: …» immer drucken
  h += `<div class="ab r-start" style="${at(R.title.x, R.title.y + R.title.h, R.title.w, 4)}">${esc(T.pWeekStart(weekStartLabel(setting)))}</div>`;
  cols.forEach((wd, i) => {
    h += `<div class="ab r-day" style="${at(R.gridX + i * R.colW, R.headTop, R.colW, R.headH)}">${esc(WEEKDAYS[wd])}</div>`;
  });
  MEALS.forEach((m, r) => {
    const top = R.rowTop[r];
    h += `<div class="ab r-meal" style="${at(R.labelX, top, R.gridX - R.labelX - 2, R.rowH)}"><span>${esc(m.label)}</span></div>`;
    for (let d = 0; d < 7; d++) {
      const x = R.gridX + d * R.colW + R.gap / 2;
      const w = R.colW - R.gap;
      // Start-/Ende-Feld (Variante A, design.md 7.2): Position 0 = Spalte 0 beim Beginn-Mahlzeit, Position 13 = davor
      const isStart = custom && d === 0 && m.key === setting.meal;
      const isEnd = custom && (setting.meal === 'A' ? d === 0 && m.key === 'M' : d === 6 && m.key === 'A');
      h += `<div class="ab r-cell${isStart ? ' start' : ''}" data-slot="${d}${m.key}" style="${at(x, top, w, R.rowH)}"></div>`;
      if (isStart) h += `<div class="ab r-mark" style="${at(x, top + R.rowH - 4.6, w, 4)}">${esc(T.pStart)}</div>`;
      if (isEnd) h += `<div class="ab r-mark" style="${at(x, top + R.rowH - 4.6, w, 4)}">${esc(setting.meal === 'A' ? T.pEndNext(WEEKDAYS[setting.day]) : T.pEnd)}</div>`;
      for (const g of R.guides) {
        h += `<div class="ab r-guide" style="${at(x + R.guideInset, top + g, w - 2 * R.guideInset, 0)}"></div>`;
      }
    }
  });
  const L = R.legend;
  h += `<div class="ab r-legend" style="${at(L.x, L.y, L.w, L.h)}">`;
  h += CATEGORIES.map((c) => `<span><i style="background:${c.tint};border-top-color:${c.color}"></i>${glyph(c.key)}${esc(c.label)}</span>`).join('');
  h += `<b>${esc(T.pLegendHint)}</b></div>`;
  h += controlLine('land', T.pControlRaster);
  return h + `</section>`;
}

/** Schriftgrössenklasse für Kärtchen-Namen (P-05): n1 8 pt (≤ 14 Zeichen), n2 7 pt (≤ 24), n3 6 pt. */
export function nameFit(name) {
  const str = String(name);
  const n = Array.from(str).length;
  // B-01: zuerst die Schrift verkleinern, erst dann trennen – das längste Wort muss in eine Zeile passen
  // (Namensfeld 16,6 mm: etwa 10 Zeichen bei 8 pt, 12 bei 7 pt).
  const word = Math.max(0, ...str.split(/[\s\-\/]+/).map((w) => Array.from(w).length));
  const byLen = n <= 14 ? 1 : n <= 24 ? 2 : 3;
  const byWord = word <= 10 ? 1 : word <= 12 ? 2 : 3;
  return 'n' + Math.max(byLen, byWord);
}

/**
 * Ein Kärtchen an (x, y) mm. item: { card, name, cat } | { card, blank: true }
 * cls: zusätzliche Klassen (c0 = erste Spalte, r0 = erste Zeile für die Schnittlinien).
 */
export function cardHtml(item, x, y, cls = '') {
  const C = CARD;
  const c = item.blank ? BLANK : cat(item.cat);
  let h = `<div class="ab card${item.blank ? ' blank' : ''}${cls ? ' ' + cls : ''}" data-card="${Number(item.card)}" style="${at(x, y, C.w, C.h)};background:${c.tint}">`;
  h += `<div class="ab c-band" style="${at(0, 0, C.w, C.band)};background:${c.color}"></div>`;
  h += `<div class="ab c-mk" style="${at(C.markerX, C.markerY, C.marker, C.marker)}">${markerSvg(Number(item.card), C.marker + 'mm')}</div>`;
  if (item.blank) {
    h += `<div class="ab c-line" style="${at(C.line.x, C.line.y, C.line.w, 0)}"></div>`;
  } else {
    h += `<div class="ab c-name ${nameFit(item.name)}" lang="de-CH" style="${at(C.name.x, C.name.y, C.name.w, C.name.h)}"><span>${esc(item.name)}</span></div>`;
  }
  h += `<div class="ab c-no" style="${at(C.no.x, C.no.y, C.no.w, C.no.h)}"><span>Nr. ${Number(item.card)}</span>${item.blank ? '' : glyph(c.key, 'gl c-gl')}</div>`;
  return h + `</div>`;
}

export const cardPageCount = (n) => Math.ceil(n / SHEET.perPage);

/**
 * Kärtchen-Bögen (US-17/18): items → string[] (leer bei 0 Kärtchen, P-07).
 * only: nur diese Seite erzeugen, die übrigen bleiben '' (Vorschau, R-08).
 */
export function cardPages(items, { only = null } = {}) {
  const per = SHEET.perPage;
  const pages = [];
  for (let p = 0; p * per < items.length; p++) {
    if (only !== null && p !== only) {
      pages.push('');
      continue;
    }
    const chunk = items.slice(p * per, (p + 1) * per);
    const H = SHEET.headBox;
    let h = `<section class="pg port sheet">`;
    h += `<div class="ab s-head" style="${at(H.x, H.y, H.w, H.h)}"><b>${esc(T.pSheetHead)}</b><span>${esc(T.pCut)} · ${esc(T.pPage(p + 1))}</span></div>`;
    chunk.forEach((it, i) => {
      const col = i % SHEET.cols;
      const row = Math.floor(i / SHEET.cols);
      const cls = [col === 0 ? 'c0' : '', row === 0 ? 'r0' : ''].filter(Boolean).join(' ');
      h += cardHtml(it, SHEET.x0 + col * CARD.w, SHEET.y0 + row * CARD.h, cls);
    });
    h += controlLine('port');
    pages.push(h + `</section>`);
  }
  return pages;
}

/** Schriftgrösse der Wochenübersicht (P-06, US-19): 10 pt bis 4 Einträge, dann je Eintrag 1 pt kleiner, min. 7 pt. */
export function overviewFontPt(maxPerField) {
  if (maxPerField <= 4) return 10;
  return Math.max(7, 10 - (maxPerField - 4));
}

/**
 * Wochenübersicht zum Aufhängen (ohne Marker).
 * columns: [{ day: 'Montag', date: '7. Dez.', M: [{ name, cat }], A: [...], noteM?, noteA? }] (Spalten der Planwoche)
 */
export function weekOverviewPage(title, columns) {
  const O = OVERVIEW;
  const max = Math.max(0, ...columns.flatMap((c) => [c.M?.length || 0, c.A?.length || 0]));
  const pt = overviewFontPt(max);
  let h = `<section class="pg land ov${max > 4 ? ' dense' : ''}" style="--ov-pt:${pt}pt">`;
  h += `<div class="ab ov-in" style="left:${O.side}mm;top:${O.top}mm;right:${O.side}mm">`;
  h += `<h1>${esc(title)} <small>${esc(T.pTitle)}</small></h1>`;
  h += `<table><colgroup><col style="width:${O.labelW}mm">${columns.map(() => '<col>').join('')}</colgroup><thead><tr><th></th>`;
  h += columns.map((c) => `<th>${esc(c.day)}<span>${esc(c.date || '')}</span></th>`).join('') + `</tr></thead><tbody>`;
  for (const m of MEALS) {
    h += `<tr style="height:${O.rowH}mm"><th class="ov-meal"><span>${esc(m.label)}</span></th>`;
    h += columns
      .map(
        (c) =>
          `<td><div class="ov-cell" style="height:${O.rowH - 4}mm">${c['note' + m.key] ? `<div class="ov-note">${esc(c['note' + m.key])}</div>` : ''}${(c[m.key] || [])
            .map((d) => {
              const k = cat(d.cat);
              return `<div class="ov-d" style="border-top-color:${k.color};background:${k.tint}">${glyph(k.key)}<span>${esc(d.name)}</span></div>`;
            })
            .join('')}</div></td>`,
      )
      .join('');
    h += `</tr>`;
  }
  h += `</tbody></table></div>`;
  h += controlLine('overview', T.pControlShort);
  return h + `</section>`;
}

/**
 * Spalten der Wochenübersicht ausschliesslich aus gridCells() (R-01): Wochentag und Daten je Spalte,
 * Start/Ende-Zeilen bei abweichendem Wochenbeginn. lookup(date, meal) → [{ name, cat }]
 * → { title, columns }
 */
export function overviewColumns(start, setting, lookup) {
  const cells = gridCells(start, setting);
  const custom = !isDefaultWeekStart(setting);
  const columns = [];
  for (let col = 0; col < 7; col++) {
    const cc = cells.filter((x) => x.col === col);
    const c = { day: WEEKDAYS[cc[0].weekday], date: datesLabel(cc.map((x) => x.date)) };
    for (const cell of cc) {
      c[cell.meal] = lookup(cell.date, cell.meal);
      if (custom && (cell.index === 0 || cell.index === 13)) {
        const d = `${WEEKDAYS_SHORT[cell.weekday]} ${dateLabel(cell.date)}`;
        c['note' + cell.meal] = cell.index === 0 ? T.ovStart(d) : T.ovEnd(d);
      }
    }
    columns.push(c);
  }
  return { title: periodLabel(start, setting), columns };
}

/**
 * Druckauftrag (P-01, E-09): genau eine Ausrichtung.
 * kind 'raster' | 'cards' (data.items) | 'overview' (data.title, data.columns)
 */
export function printJob(kind, data = {}) {
  if (kind === 'raster') return { kind, orientation: 'landscape', pages: [rasterPage(data.weekStart)], count: 1 };
  if (kind === 'cards') {
    const items = data.items || [];
    return { kind, orientation: 'portrait', pages: cardPages(items, { only: data.only ?? null }), count: items.length };
  }
  if (kind === 'overview') return { kind, orientation: 'landscape', pages: [weekOverviewPage(data.title, data.columns)], count: 1 };
  throw new RangeError('Unbekannte Druckart ' + kind);
}
