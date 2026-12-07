// Symbole aus dem Sprite in index.html (immer aria-hidden, Name kommt vom Knopf).
import { raw } from '../html.js';

export const ic = (id, cls = '') => raw(`<svg class="ic${cls ? ' ' + cls : ''}" aria-hidden="true" focusable="false"><use href="#${id}"/></svg>`);
export const glyph = (cat, cls = 's') => ic('g-' + cat, `${cls} g`);
