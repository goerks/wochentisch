// Sicheres HTML aus Template-Strings (E-10, NFR-33): jede Interpolation wird escaped,
// ausser Ergebnissen von html`…` (auch in Arrays) und raw(…) für intern erzeugte Strings.

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export class SafeHtml {
  constructor(s) {
    this.s = s;
  }
  toString() {
    return this.s;
  }
}

function conv(v) {
  if (v === null || v === undefined || v === false) return '';
  if (v instanceof SafeHtml) return v.s;
  if (Array.isArray(v)) return v.map(conv).join('');
  return esc(v);
}

export function html(strings, ...vals) {
  let out = strings[0];
  for (let i = 0; i < vals.length; i++) out += conv(vals[i]) + strings[i + 1];
  return new SafeHtml(out);
}

/** Nur für vertrauenswürdige, intern erzeugte Strings (Marker-SVG, Druck-HTML aus print.js). */
export const raw = (s) => new SafeHtml(String(s));

/** Für innerHTML: nur Ergebnisse von html`…`/raw() werden als Markup übernommen, alles andere escaped. */
export const toMarkup = (v) => (v instanceof SafeHtml ? v.s : esc(v ?? ''));
