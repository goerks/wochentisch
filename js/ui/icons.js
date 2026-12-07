// Symbole aus dem Sprite in index.html (immer aria-hidden, Name kommt vom Knopf).
import { esc, raw } from '../html.js';
import { CATEGORY_KEYS } from '../categories.js';

// R-09: auch feste Werte werden escaped, damit raw() nie ungeprüfte Daten enthält
export const ic = (id, cls = '') => raw(`<svg class="ic${cls ? ' ' + esc(cls) : ''}" aria-hidden="true" focusable="false"><use href="#${esc(id)}"/></svg>`);
/** Kategorie-Symbol; nur bekannte Schlüssel (sonst «haupt»). */
export const glyph = (cat, cls = 's') => ic('g-' + (cat === 'blank' || CATEGORY_KEYS.includes(cat) ? cat : 'haupt'), `${cls} g`);
