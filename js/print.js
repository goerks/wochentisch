// Druckseiten als HTML (Masse ausschliesslich aus layout.js, Typografie in css/print.css).
// Alle Nutzertexte werden mit esc() escaped (NFR-33).
import { CARD, CONTROL, CORNER_IDS, MEALS, OVERVIEW, RASTER, SHEET } from './layout.js';
import { markerSvg } from './markers.js';
import { BLANK, CATEGORIES, cat } from './categories.js';
import { esc } from './html.js';
import { T } from './texts.js';
import { columnWeekdays, datesLabel, DEFAULT_WEEK_START, MEAL_LABEL, gridCells, isDefaultWeekStart, periodLabel, weekStartLabel, WEEKDAYS, WEEKDAYS_SHORT, dateLabel } from './planweek.js';

const r2 = (v) => Math.round(v * 1000) / 1000;
const at = (x, y, w, h) => `left:${r2(x)}mm;top:${r2(y)}mm;width:${r2(w)}mm;height:${r2(h)}mm`;

/** Kategorie-Symbol für den Druck (Strich schwarz). */
export function glyph(key, cls = 'gl') {
  const c = key === 'blank' ? BLANK : cat(key);
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${c.symbol}</svg>`;
}

/** 100-mm-Kontrolllinie (NFR-20, P-03). pos: { x, y } oder 'land' | 'port' | 'sheet' | 'overview'. */
export function controlLine(pos, text = T.pControl) {
  const p = typeof pos === 'string' ? CONTROL[pos] : pos;
  return (
    `<div class="ab ctrl" style="left:${p.x}mm;top:${p.y}mm;height:${CONTROL.h}mm">` +
    `<span class="bar" style="width:${CONTROL.len}mm;height:${CONTROL.h}mm"></span><span class="ctrl-t">${esc(text)}</span></div>`
  );
}

/**
 * Leeres Wochenraster; Spalten beginnen beim Wochentag des Wochenbeginns (setting).
 * opts.shop: Text des Einkaufszeitpunkts («Freitag Nachmittag») oder null (visuelle-hilfen.md § 1.6, § 3).
 * Bei Montag Mittag bleibt die Seite unverändert (keine neuen Elemente).
 */
export function rasterPage(setting = DEFAULT_WEEK_START, { shop = null } = {}) {
  const R = RASTER;
  const cols = columnWeekdays(setting);
  const custom = !isDefaultWeekStart(setting);
  const evening = custom && setting.meal === 'A';
  const tag = WEEKDAYS[setting.day];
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
      // Ende-Feld bei Beginn Abend: hellgrau getönt (#EBEBEB, keine Schraffur – Linienmuster stören die Erkennung)
      h += `<div class="ab r-cell${isStart ? ' start' : ''}${isEnd && evening ? ' wrap-end' : ''}" data-slot="${d}${m.key}" style="${at(x, top, w, R.rowH)}"></div>`;
      if (isStart) h += `<div class="ab r-mark" style="${at(x, top + R.rowH - 4.6, w, 4)}">${esc(T.pStartAt(tag, MEAL_LABEL[setting.meal]))}</div>`;
      if (isEnd) h += `<div class="ab r-mark" style="${at(x, top + R.rowH - 4.6, w, 4)}">${esc(evening ? T.pEndNext(tag) : T.pEnd)}</div>`;
      for (const g of R.guides) {
        h += `<div class="ab r-guide" style="${at(x + R.guideInset, top + g, w - 2 * R.guideInset, 0)}"></div>`;
      }
    }
  });
  if (evening) {
    // Schnitt «Wochenwechsel» in der Zeilenlücke der Umlauf-Spalte (berührt keinen Feldrahmen)
    const C = R.cut;
    h += `<div class="ab r-cut" style="${at(R.gridX + R.gap / 2, C.y, R.colW - R.gap, C.h)}"></div>`;
    h += `<svg class="ab r-cut-arrow" viewBox="0 0 2 2.8" style="${at(C.arrow.x, C.arrow.y, 2, 2.8)}" aria-hidden="true"><path d="M0 0L2 1.4L0 2.8z"/></svg>`;
    h += `<div class="ab r-cut-t" style="${at(C.label.x, C.label.y, C.label.w, C.label.h)}"><span>${esc(T.pWbCut)}</span></div>`;
  }
  // Einkauf im Kopf (absolut positioniert); im DOM nach dem Raster, damit die Lesereihenfolge Titel → Tage → Felder bleibt
  if (shop) {
    const S = R.shop;
    h += `<div class="ab r-shop" style="${at(S.x, S.y, S.w, S.h)}">${bagSvg()}<span>${esc(T.pShop)} <b>${esc(shop)}</b></span></div>`;
  }
  const L = R.legend;
  h += `<div class="ab r-legend" style="${at(L.x, L.y, L.w, L.h)}">`;
  h += CATEGORIES.map((c) => `<span><i style="background:${c.tint};border-top-color:${c.color}"></i>${glyph(c.key)}${esc(c.label)}</span>`).join('');
  h += `<b>${esc(T.pLegendHint)}</b></div>`;
  if (custom) {
    // Leseanleitung «So lesen» (§ 2.1) zwischen den unteren Markern, über der Kontrolllinie
    const H = R.readHint;
    const lastDay = WEEKDAYS[(setting.day + 6) % 7];
    const parts = evening ? T.pReadEvening(tag) : T.pReadLunch(tag, lastDay);
    const text = parts.map((t, i) => (i % 2 ? `<b>${esc(t)}</b>` : esc(t))).join('');
    h += `<div class="ab r-read${parts.join('').length > 150 ? ' tight' : ''}" style="${at(H.x, H.y, H.w, H.h)}">${miniGrid(evening)}<span><b>${esc(T.pReadLead)}</b> ${text}</span></div>`;
  }
  h += controlLine('land', T.pControlRaster);
  return h + `</section>`;
}

/** Einkaufstasche (i-einkauf), Strich schwarz */
function bagSvg(cls = 'gl r-bag') {
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/></svg>`;
}

/** Piktogramm 15 × 4,5 mm: 7 × 2 Mini-Felder; Beginn Abend: Spalte 0 oben grau, unten dick, Balken dazwischen. */
function miniGrid(evening) {
  let s = `<svg class="r-mini" viewBox="0 0 15 4.5" aria-hidden="true">`;
  for (let c = 0; c < 7; c++) {
    for (let r = 0; r < 2; r++) {
      const x = c * 2.1 + 0.15;
      const y = r * 2.4 + 0.1;
      const grey = evening && c === 0 && r === 0;
      const thick = c === 0 && r === (evening ? 1 : 0);
      s += `<rect x="${x}" y="${y}" width="1.8" height="1.9" rx="0.2" fill="${grey ? '#bdbdbd' : '#fff'}" stroke="#000" stroke-width="${thick ? 0.45 : 0.15}"/>`;
    }
  }
  if (evening) s += `<rect x="0.1" y="2.07" width="1.9" height="0.3" fill="#000"/>`;
  return s + `</svg>`;
}

// ---------- Erklärblatt «So liest du unseren Wochenplan» (visuelle-hilfen.md § 2.2), A4 quer (Iteration 5) ----------

const rich = (parts) => parts.map((t, i) => (i % 2 ? `<b>${esc(t)}</b>` : esc(t))).join('');

/** Schema 7 × 2 mit Zeitfolge 1–14 als SVG (Masse in mm, Breite 178 mm). */
function guideSchema(setting, widthMm = 178) {
  const evening = setting.meal === 'A';
  const cols = columnWeekdays(setting);
  const labW = 20;
  const colW = (178 - labW) / 7;
  const top = 7;
  const rowH = 24;
  const gap = 1.6;
  const num = (c, r) => (evening ? (c === 0 ? (r === 0 ? 14 : 1) : 2 * c + r) : 2 * c + r + 1);
  const center = (c, r) => ({ x: labW + c * colW + colW / 2, y: top + r * (rowH + gap) + rowH / 2 });
  let s = `<svg class="g-schema" viewBox="0 0 178 66" style="width:${r2(widthMm)}mm;height:${r2((widthMm * 66) / 178)}mm" aria-hidden="true">`;
  s += `<defs><marker id="g-ar" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0L6 3L0 6z" fill="#555"/></marker></defs>`;
  cols.forEach((wd, c) => {
    s += `<text x="${labW + c * colW + colW / 2}" y="4.6" text-anchor="middle" font-size="3.6" font-weight="700">${esc(WEEKDAYS[wd])}</text>`;
  });
  ['Mittag', 'Abend'].forEach((l, r) => {
    s += `<text x="${labW - 3}" y="${top + r * (rowH + gap) + rowH / 2 + 1.3}" text-anchor="end" font-size="3.6" font-weight="700">${l}</text>`;
  });
  for (let c = 0; c < 7; c++) {
    for (let r = 0; r < 2; r++) {
      const n = num(c, r);
      const x = labW + c * colW + 0.6;
      const y = top + r * (rowH + gap);
      const grey = evening && n === 14;
      const thick = n === 1;
      s += `<rect x="${x}" y="${y}" width="${colW - 1.2}" height="${rowH}" rx="1.2" fill="${grey ? '#EBEBEB' : '#fff'}" stroke="#000" stroke-width="${thick ? 0.9 : 0.3}"/>`;
    }
  }
  if (evening) s += `<rect x="${labW + 0.6}" y="${top + rowH + 0.25}" width="${colW - 1.2}" height="1.1" fill="#000"/>`;
  // Pfeile der Zeitfolge
  const pos = {};
  for (let c = 0; c < 7; c++) for (let r = 0; r < 2; r++) pos[num(c, r)] = center(c, r);
  for (let n = 1; n < 14; n++) {
    const a = pos[n];
    const b = pos[n + 1];
    if (evening && n === 13) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const k = 4.4 / len;
    s += `<line x1="${r2(a.x + dx * k)}" y1="${r2(a.y + dy * k)}" x2="${r2(b.x - dx * k)}" y2="${r2(b.y - dy * k)}" stroke="#555" stroke-width="0.35" marker-end="url(#g-ar)"/>`;
  }
  if (evening) {
    const a = pos[13];
    const yb = top + 2 * rowH + gap + 3;
    s += `<path d="M${a.x} ${top + 2 * rowH + gap} V${yb} H${labW - 1.5} V${top + 2} H${labW + 0.2}" fill="none" stroke="#000" stroke-width="0.35" stroke-dasharray="1.2 0.9" marker-end="url(#g-ar)"/>`;
  }
  for (let n = 1; n <= 14; n++) {
    const p = pos[n];
    const big = n === 1 || n === 14;
    const rad = big ? 4.2 : 3.4;
    s += `<circle cx="${p.x}" cy="${p.y}" r="${rad}" fill="${big ? '#000' : '#fff'}" stroke="#000" stroke-width="0.4"/>`;
    s += `<text x="${p.x}" y="${p.y + 1.35}" text-anchor="middle" font-size="${big ? 4 : 3.6}" font-weight="700" fill="${big ? '#fff' : '#000'}">${n}</text>`;
    if (big) s += `<text x="${p.x}" y="${p.y + 8.6}" text-anchor="middle" font-size="3.2" font-weight="700">${n === 1 ? '▶ Start' : '■ Ende'}</text>`;
  }
  return s + `</svg>`;
}

export function guidePage(setting = DEFAULT_WEEK_START, { shop = null, sample = null } = {}) {
  const evening = setting.meal === 'A';
  const tag = WEEKDAYS[setting.day];
  const last = WEEKDAYS[(setting.day + 6) % 7];
  const short = WEEKDAYS_SHORT[setting.day];
  // A4 quer: links Schema und die drei Schritte, rechts Kärtchen und Einkauf, unten «Welcher Freitag …»;
  // Ränder wie das Raster (≥ 12 mm seitlich/oben, unten ≥ 20 mm frei)
  const X = 14;
  const W = 269;
  const LW = 150; // linke Spalte
  const RX = X + LW + 5;
  const RW = W - LW - 5;
  let h = `<section class="pg land guide">`;
  h += `<div class="ab g-title" style="${at(X, 12, W, 9)}">${esc(T.gTitle)}</div>`;
  h += `<p class="ab g-intro" style="${at(X, 22, W, 6)}">${rich(T.gIntro(weekStartLabel(setting), evening ? T.gEndNext(tag) : `${last} Abend`))}</p>`;
  h += `<div class="ab" style="${at(X, 30, LW, 56)}">${guideSchema(setting, LW)}</div>`;
  if (evening) h += `<p class="ab g-cap" style="${at(X, 86, LW, 4.5)}">${esc(T.gBack(WEEKDAYS[(setting.day + 6) % 7], tag))}</p>`;
  const bw = (LW - 8) / 3;
  const boxes = [
    [1, T.gStartT, evening ? T.gStartEvening(tag) : T.gStartLunch(tag)],
    [2, T.gNextT, T.gNext],
    [14, T.gEndT, evening ? T.gEndEvening(tag) : T.gEndLunch(last)],
  ];
  boxes.forEach(([n, t, body], i) => {
    h += `<div class="ab g-box g-small" style="${at(X + i * (bw + 4), 92, bw, 36)}"><h3><i class="g-n${n === 2 ? '' : ' f'}">${n}</i>${esc(t)}</h3><p>${rich(body)}</p></div>`;
  });
  // rechts: Kärtchen, Einkauf
  const ch = shop ? 60 : 98;
  h += `<div class="ab g-box g-cards" style="${at(RX, 30, RW, ch)}"><h3>${esc(T.gCardsT)}</h3>`;
  h += cardHtml(sample && Number.isInteger(sample.card) ? sample : { card: 4, name: T.gSample, cat: 'haupt' }, 4, 11, 'g-card'); // U-21
  h += `<ul style="left:4mm;top:35mm;font-size:10pt">${T.gCards.map((c) => `<li>${rich(c)}</li>`).join('')}</ul></div>`;
  if (shop) h += `<div class="ab g-box g-shop" style="${at(RX, 94, RW, 34)}">${bagSvg('gl g-bag')}<div><h3>${esc(T.gShopT)}</h3><p>${rich(T.gShop(shop))}</p></div></div>`;
  // unten: Welcher Freitag ist welcher? bzw. Wann kommt das neue Blatt?
  h += `<div class="ab g-box" style="${at(X, 132, W, evening ? 36 : 20)}">`;
  if (evening) {
    h += `<h3>${esc(T.gWhichT(tag))}</h3><div class="g-strip">`;
    const cells = [[short, T.gOnlyEvening, 'start']];
    for (let c = 1; c < 7; c++) cells.push([WEEKDAYS_SHORT[(setting.day + c) % 7], T.gBoth, '']);
    cells.push([short, T.gOnlyLunch, 'end'], [short, T.gNewSheet, 'next']);
    h += cells.map(([d, t, k]) => `<span class="${k}"><b>${esc(d)}</b>${esc(t)}</span>`).join('');
    h += `</div><p>${rich(T.gWhich(tag))}</p>`;
  } else {
    h += `<h3>${esc(T.gNewT)}</h3><p>${esc(T.gNew(last, tag))}</p>`;
  }
  h += `</div>`;
  h += `<div class="ab g-foot" style="${at(X, 172, W, 5)}"><span>${esc(T.gFootL(weekStartLabel(setting)))}</span><span>${esc(T.gFootR)}</span></div>`;
  h += controlLine({ x: X, y: 180 });
  return h + `</section>`;
}

/** Textbreite in mm (fett, Schrift der Druckseite). Im Browser mit OffscreenCanvas gemessen, sonst geschätzt (Unit-Tests). */
const FONT = '-apple-system, system-ui, "Helvetica Neue", Arial, sans-serif';
let ctx2d;
function textMm(text, pt) {
  if (ctx2d === undefined) {
    try {
      // OffscreenCanvas (kein DOM-Zugriff, Architektur 1.2); ohne (Node, alte Browser) geschätzt
      ctx2d = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1).getContext('2d') : null;
    } catch {
      ctx2d = null;
    }
  }
  if (ctx2d) {
    ctx2d.font = `700 ${pt}pt ${FONT}`;
    return (ctx2d.measureText(text).width * 25.4) / 96;
  }
  let em = 0;
  for (const ch of text) em += /[iljtfrI.,'!|:;]/.test(ch) ? 0.3 : /[mwMW]/.test(ch) ? 0.88 : /[A-ZÄÖÜ]/.test(ch) ? 0.7 : ch === ' ' ? 0.28 : 0.58;
  return em * pt * 0.3528;
}

/** Wort hart trennen (nur wenn es auch bei 9 pt nicht in eine Zeile passt): so viele Zeichen wie passen + «-». */
function splitWord(w, pt, width) {
  const ch = Array.from(w);
  let k = ch.length - 1;
  while (k > 2 && textMm(ch.slice(0, k).join('') + '-', pt) > width) k--; // Platz für den Trennstrich
  return [ch.slice(0, k).join('') + '\u0000', ch.slice(k).join('')]; // \u0000 = harte Trennung (Strich per CSS)
}

/**
 * Umbruch in Zeilen: Zeile 1 über die volle Breite, Folgezeilen rechts vom Code (schmaler). Umbruch nur an Leerzeichen
 * und nach «-»/«/»; ohne hard = null, wenn ein Wort nicht in seine Zeile passt. → string[] (alle Zeilen, ungekürzt)
 */
function wrapName(name, pt, hard = false) {
  const N = CARD.name;
  const widthOf = (i) => (i === 0 ? N.w : N.w - N.indent) * 0.97;
  const words = String(name).trim().split(/\s+/).flatMap((w) => w.split(/(?<=[-/])/)).filter(Boolean);
  const lines = [];
  let cur = '';
  const sep = (prev) => (prev && !/[-/]$/.test(prev) ? ' ' : '');
  for (let k = 0; k < words.length; k++) {
    const w = words[k];
    const cand = cur + sep(cur) + w;
    if (textMm(cand, pt) <= widthOf(lines.length)) {
      cur = cand;
      continue;
    }
    if (cur) {
      lines.push(cur);
      cur = '';
      k--;
      continue;
    }
    if (!hard) return null;
    const [a, b] = splitWord(w, pt, widthOf(lines.length));
    lines.push(a);
    words.splice(k + 1, 0, b);
  }
  if (cur) lines.push(cur);
  return lines;
}

/**
 * Schrift und Zeilen für Kärtchen-Namen (Iteration 5, Lesbarkeit): grösste Stufe 11 → 9 pt (0,5-pt-Schritte), bei der
 * jedes Wort ungetrennt in seine Zeile passt und höchstens 3 Zeilen nötig sind. Passt ein Wort auch bei 9 pt nicht,
 * wird es hart getrennt (hyphen). Sehr lange Namen: 8 pt, 4 Zeilen, danach «…». → { pt, lines: string[], hyphen, cut }
 */
export function nameFit(name) {
  for (const pt of [11, 10.5, 10, 9.5, 9]) {
    const l = wrapName(name, pt);
    if (l && l.length <= 3) return { pt, lines: l, hyphen: false, cut: false };
  }
  const nine = wrapName(name, 9);
  if (!nine) {
    const l = wrapName(name, 9, true);
    if (l.length <= 3) return { pt: 9, lines: l, hyphen: true, cut: false };
  }
  const all = wrapName(name, 8, true);
  if (all.length <= 4) return { pt: 8, lines: all, hyphen: !wrapName(name, 8), cut: false };
  // Rest in der 4. Zeile; sichtbar mit «…» gekürzt (text-overflow), der Text des Kärtchens bleibt der ganze Name
  const join = (arr) => arr.reduce((acc, l, i) => (i === 0 ? l : acc.endsWith('\u0000') ? acc.slice(0, -1) + l : /[-/]$/.test(acc) ? acc + l : acc + ' ' + l), '');
  const lines = [...all.slice(0, 3), join(all.slice(3))];
  return { pt: 8, lines, hyphen: false, cut: true };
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
    const f = nameFit(item.name);
    // Zeilen als Blöcke; dazwischen ein Leerzeichen (nicht nach «-»/«/»), damit der Text des Kärtchens der Name bleibt
    // harte Trennung (\u0000): Strich nur per CSS, damit der Text des Kärtchens der Name bleibt
    const lines = f.lines
      .map((l, i) => {
        const prev = f.lines[i - 1] || '';
        const gap = i && !/[-/\u0000]$/.test(prev) ? ' ' : '';
        const br = l.endsWith('\u0000');
        const ell = f.cut && i === f.lines.length - 1;
        return gap + `<span class="${i ? 'l s' : 'l'}${br ? ' br' : ''}${ell ? ' ell' : ''}"${i ? ` style="padding-left:${CARD.name.indent}mm"` : ''}>${esc(br ? l.slice(0, -1) : l)}</span>`;
      })
      .join('');
    h += `<div class="ab c-name${f.hyphen ? ' hy' : ''}${f.cut ? ' cut' : ''}" lang="de-CH" style="${at(C.name.x, C.name.y, C.name.w, C.name.h)};font-size:${f.pt}pt">${lines}</div>`;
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
    let h = `<section class="pg land sheet">`;
    h += `<div class="ab s-head" style="${at(H.x, H.y, H.w, H.h)}"><b>${esc(T.pSheetHead)}</b><span>${esc(T.pCut)} · ${esc(T.pPage(p + 1))}</span></div>`;
    chunk.forEach((it, i) => {
      const col = i % SHEET.cols;
      const row = Math.floor(i / SHEET.cols);
      const cls = [col === 0 ? 'c0' : '', row === 0 ? 'r0' : ''].filter(Boolean).join(' ');
      h += cardHtml(it, SHEET.x0 + col * CARD.w, SHEET.y0 + row * CARD.h, cls);
    });
    h += controlLine('sheet');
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
  if (kind === 'raster') return { kind, orientation: 'landscape', pages: [rasterPage(data.weekStart, { shop: data.shop || null })], count: 1 };
  if (kind === 'guide') return { kind, orientation: 'landscape', pages: [guidePage(data.weekStart, { shop: data.shop || null, sample: data.sample || null })], count: 1 };
  if (kind === 'cards') {
    const items = data.items || [];
    return { kind, orientation: 'landscape', pages: cardPages(items, { only: data.only ?? null }), count: items.length };
  }
  if (kind === 'overview') return { kind, orientation: 'landscape', pages: [weekOverviewPage(data.title, data.columns)], count: 1 };
  throw new RangeError('Unbekannte Druckart ' + kind);
}
