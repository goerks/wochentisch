// Druckseiten als HTML (Masse in Millimetern).
import { CARD, CORNER_IDS, DAYS, MEALS, RASTER, SHEET } from './layout.js';
import { markerSvg } from './markers.js';
import { CATEGORIES, cat } from './store.js';

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const at = (x, y, w, h) => `left:${x}mm;top:${y}mm;width:${w}mm;height:${h}mm`;

export function rasterPage() {
  const R = RASTER;
  let h = `<section class="pg land">`;
  R.corners.forEach((c, i) => {
    h += `<div class="ab" style="${at(c.x - R.marker / 2, c.y - R.marker / 2, R.marker, R.marker)}">${markerSvg(CORNER_IDS[i], R.marker + 'mm')}</div>`;
  });
  h += `<div class="ab r-title" style="${at(R.labelX, 11, 120, 12)}">Wochentisch</div>`;
  h += `<div class="ab r-week" style="${at(R.gridRight - 110, 15, 110, 8)}">Woche vom ______________</div>`;
  DAYS.forEach((d, i) => {
    h += `<div class="ab r-day" style="${at(R.gridX + i * R.colW, R.headTop, R.colW, 6)}">${d}</div>`;
  });
  MEALS.forEach((m, r) => {
    const top = R.rowTop[r];
    h += `<div class="ab r-meal" style="${at(R.labelX, top, R.gridX - R.labelX - 2, R.rowH)}">${m.label}</div>`;
    for (let d = 0; d < 7; d++) {
      h += `<div class="ab r-cell" style="${at(R.gridX + d * R.colW + R.gap / 2, top, R.colW - R.gap, R.rowH)}"></div>`;
    }
  });
  h += `<div class="ab r-legend" style="${at(R.labelX, 186, R.gridRight - R.labelX, 8)}">`;
  h += CATEGORIES.map((c) => `<span><i style="background:${c.color}"></i>${esc(c.label)}</span>`).join('');
  h += `<b>Kärtchen ins Feld legen · Foto in der App importieren</b></div>`;
  return h + `</section>`;
}

function cardHtml(item, x, y) {
  const c = cat(item.cat || 'spezial');
  const band = item.blank ? '#9a948b' : c.color;
  const bg = item.blank ? '#fff' : c.tint;
  return (
    `<div class="ab card" style="${at(x, y, CARD.w, CARD.h)};background:${bg}">` +
    `<div class="c-band" style="height:${CARD.band}mm;background:${band}"></div>` +
    `<div class="ab" style="${at(0.7, 2.3, CARD.marker, CARD.marker)}">${markerSvg(item.card, CARD.marker + 'mm')}</div>` +
    (item.blank
      ? `<div class="ab c-line" style="${at(11.6, 9.4, 16.4, 0.1)}"></div>`
      : `<div class="ab c-name" style="${at(11.4, 2.2, 17, 8.6)}"><span>${esc(item.name)}</span></div>`) +
    `<div class="ab c-no" style="${at(11.4, 10.9, 16.8, 2.6)}">Nr. ${item.card}</div>` +
    `</div>`
  );
}

/** items: [{ card, name, cat } | { card, blank: true }] */
export function cardPages(items) {
  const per = SHEET.rows * SHEET.cols;
  const x0 = (SHEET.w - SHEET.cols * CARD.w) / 2;
  const y0 = SHEET.margin + SHEET.head;
  const pages = [];
  for (let p = 0; p * per < items.length || (p === 0 && !items.length); p++) {
    const chunk = items.slice(p * per, (p + 1) * per);
    let h = `<section class="pg port">`;
    h += `<div class="ab s-head" style="${at(x0, SHEET.margin, SHEET.cols * CARD.w, 8)}"><b>Wochentisch · Kärtchen</b><span>Entlang der Linien ausschneiden${pages.length || items.length > per ? ` · Seite ${p + 1}` : ''}</span></div>`;
    chunk.forEach((it, i) => {
      h += cardHtml(it, x0 + (i % SHEET.cols) * CARD.w, y0 + Math.floor(i / SHEET.cols) * CARD.h);
    });
    pages.push(h + `</section>`);
  }
  return pages;
}

/** Ausgefüllte Woche als Übersicht zum Aufhängen (ohne Codes). */
export function weekOverviewPage(title, columns) {
  // columns: [{ day: 'Montag 7. Dez.', M: [{name,cat}], A: [...] }]
  let h = `<section class="pg land ov"><h1>${esc(title)}</h1><table><thead><tr><th></th>`;
  h += columns.map((c) => `<th>${esc(c.day)}</th>`).join('') + `</tr></thead><tbody>`;
  for (const m of MEALS) {
    h += `<tr><th>${m.label}</th>`;
    h += columns
      .map(
        (c) =>
          `<td>${(c[m.key] || [])
            .map((d) => `<div class="ov-d" style="border-color:${cat(d.cat).color};background:${cat(d.cat).tint}">${esc(d.name)}</div>`)
            .join('')}</td>`,
      )
      .join('');
    h += `</tr>`;
  }
  return h + `</tbody></table></section>`;
}
