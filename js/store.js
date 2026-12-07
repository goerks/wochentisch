// Operationen auf dem Zustand (Architektur 3.2). Alle Funktionen mutieren s; gespeichert wird in ui/state.commit().
// Rein, ohne DOM.
import { CARD_ID_MAX } from './layout.js';
import { CATEGORY_KEYS, isCategory } from './categories.js';
import { cleanName, DEFAULT_SETTINGS, uid } from './model.js';
import { validDuration, validTime } from './ics.js';

export const clone = (o) => structuredClone(o);
const lower = (s) => s.toLocaleLowerCase('de-CH');
const collator = new Intl.Collator('de-CH', { sensitivity: 'base' });

// ---------- Gerichte ----------

export const dishById = (s, id) => s.dishes.find((d) => d.id === id);
export const dishByCard = (s, card) => s.dishes.find((d) => d.card === card);
export function findDishByName(s, name, exceptId = null) {
  const n = lower(cleanName(name, 80));
  return s.dishes.find((d) => d.id !== exceptId && lower(d.name) === n);
}

/** Alle belegten Nummern: Gerichte, leere Kärtchen, stillgelegte Nummern. */
export function takenCards(s) {
  const t = new Set(s.blanks);
  for (const r of s.retired) t.add(r);
  for (const d of s.dishes) if (d.card !== null) t.add(d.card);
  return t;
}

/** Nächste freie Nummer (E-03): kleinste unbenutzte, sonst älteste stillgelegte; null wenn keine. Ändert nichts. */
export function nextFreeCard(s, taken = takenCards(s)) {
  for (let i = 0; i <= CARD_ID_MAX; i++) if (!taken.has(i)) return i;
  return s.retired.find((r) => !s.dishes.some((d) => d.card === r) && !s.blanks.includes(r)) ?? null;
}

/** Nummer belegen: aus blanks/retired entfernen. */
function claim(s, card) {
  s.blanks = s.blanks.filter((b) => b !== card);
  s.retired = s.retired.filter((r) => r !== card);
}

function retire(s, card) {
  if (card === null || card === undefined) return;
  if (!s.retired.includes(card) && !s.dishes.some((d) => d.card === card) && !s.blanks.includes(card)) s.retired.push(card);
}

/**
 * Neues Gericht (US-04/13). card: undefined = nächste freie Nummer, null = ohne Nr., Zahl = diese Nummer.
 * → { dish } | { error: 'empty' | 'duplicate' | 'card-taken', existing? }
 */
export function createDish(s, { name, cat = 'haupt', card } = {}) {
  const n = cleanName(name, 80);
  if (!n) return { error: 'empty' };
  const existing = findDishByName(s, n);
  if (existing) return { error: 'duplicate', existing };
  let no = null;
  if (card === undefined) {
    no = nextFreeCard(s);
  } else if (card !== null) {
    if (!Number.isInteger(card) || card < 0 || card > CARD_ID_MAX) return { error: 'card-taken' };
    const owner = dishByCard(s, card);
    if (owner) return { error: 'card-taken', existing: owner };
    no = card;
  }
  if (no !== null) claim(s, no);
  const dish = { id: uid('d'), name: n, cat: isCategory(cat) ? cat : 'haupt', card: no };
  s.dishes.push(dish);
  return { dish };
}

export function renameDish(s, id, name) {
  const d = dishById(s, id);
  if (!d) return { error: 'missing' };
  const n = cleanName(name, 80);
  if (!n) return { error: 'empty' };
  const existing = findDishByName(s, n, id);
  if (existing) return { error: 'duplicate', existing };
  d.name = n;
  return { ok: true };
}

export function setDishCategory(s, id, cat) {
  const d = dishById(s, id);
  if (!d || !isCategory(cat)) return false;
  d.cat = cat;
  return true;
}

function stripSlots(slots, pred) {
  for (const k of Object.keys(slots)) {
    slots[k] = slots[k].filter((x) => !pred(x));
    if (!slots[k].length) delete slots[k];
  }
}

/** Löschen: aus Wochen und Vorlagen entfernen, Nummer stilllegen (S-04, US-15). */
export function deleteDish(s, id) {
  const d = dishById(s, id);
  if (!d) return false;
  s.dishes = s.dishes.filter((x) => x.id !== id);
  retire(s, d.card);
  Object.values(s.weeks).forEach((w) => stripSlots(w.slots, (x) => x === id));
  s.templates.forEach((t) => stripSlots(t.slots, (x) => x === id));
  pruneEmptyWeeks(s);
  return true;
}

/** Verwendung (E-04): fields = (Woche, Feld)-Paare, templates = Vorlagen mit dem Gericht. */
export function usage(s, id) {
  let fields = 0;
  for (const w of Object.values(s.weeks)) for (const v of Object.values(w.slots)) if (v.includes(id)) fields++;
  const templates = s.templates.filter((t) => Object.values(t.slots).some((v) => v.includes(id))).length;
  return { fields, templates };
}

/** Nummer einem Gericht geben; bisherige Nummer wird stillgelegt (S-04, S-10). */
export function assignCard(s, dishId, card) {
  const d = dishById(s, dishId);
  if (!d || !Number.isInteger(card) || card < 0 || card > CARD_ID_MAX) return false;
  if (d.card === card) return true;
  const other = dishByCard(s, card);
  if (other) other.card = null;
  const old = d.card;
  claim(s, card);
  d.card = card;
  retire(s, old);
  return true;
}

/** n Nummern für leere Kärtchen reservieren (US-18, E-03). */
export function reserveBlanks(s, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = nextFreeCard(s);
    if (c === null) break;
    claim(s, c);
    s.blanks.push(c);
    out.push(c);
  }
  s.blanks.sort((a, b) => a - b);
  return out;
}

/** Wie viele Nummern könnten noch vergeben werden (inkl. stillgelegter)? */
export function freeCardCount(s) {
  const taken = takenCards(s);
  let n = 0;
  for (let i = 0; i <= CARD_ID_MAX; i++) if (!taken.has(i)) n++;
  return n + s.retired.length;
}

/** Vorschau der nächsten n Nummern, ohne etwas zu ändern. */
export function previewBlanks(s, n) {
  const c = clone({ dishes: s.dishes, blanks: s.blanks, retired: s.retired });
  return reserveBlanks(c, n);
}

export function releaseBlank(s, card) {
  if (!s.blanks.includes(card)) return false;
  s.blanks = s.blanks.filter((b) => b !== card);
  retire(s, card);
  return true;
}

/** Leeres Kärtchen benennen (US-24 AK1): neues Gericht mit genau dieser Nummer. */
export function nameBlank(s, card, { name, cat }) {
  if (!s.blanks.includes(card)) return { error: 'not-blank' };
  return createDish(s, { name, cat, card });
}

const catIndex = (k) => CATEGORY_KEYS.indexOf(k);

export function sortedDishes(s, list = s.dishes) {
  return [...list].sort((a, b) => catIndex(a.cat) - catIndex(b.cat) || collator.compare(a.name, b.name));
}

/** Teilstring, ohne Gross-/Kleinschreibung, Umlaute exakt (US-03 AK2). */
export function searchDishes(s, query, catKey = null) {
  const qy = lower(String(query ?? '').trim());
  return sortedDishes(
    s,
    s.dishes.filter((d) => (!catKey || d.cat === catKey) && (!qy || lower(d.name).includes(qy))),
  );
}

// ---------- Wochen ----------

const EMPTY = Object.freeze({});

/** Nur lesen (S-07): legt keine Woche an. */
export function getSlots(s, iso) {
  return s.weeks[iso]?.slots ?? EMPTY;
}

export function isWeekEmpty(s, iso) {
  return filledFieldCount(getSlots(s, iso)) === 0;
}

function week(s, iso) {
  return (s.weeks[iso] ||= { slots: {} });
}

export function addToSlot(s, iso, key, dishId) {
  if (!dishById(s, dishId)) return false;
  (week(s, iso).slots[key] ||= []).push(dishId);
  return true;
}

export function removeFromSlot(s, iso, key, index) {
  const list = s.weeks[iso]?.slots[key];
  if (!list || index < 0 || index >= list.length) return null;
  const [id] = list.splice(index, 1);
  if (!list.length) delete s.weeks[iso].slots[key];
  pruneEmptyWeeks(s);
  return id;
}

export function moveInSlot(s, iso, key, from, to) {
  const list = s.weeks[iso]?.slots[key];
  if (!list || from < 0 || from >= list.length) return false;
  const t = Math.max(0, Math.min(list.length - 1, to));
  const [id] = list.splice(from, 1);
  list.splice(t, 0, id);
  return true;
}

export function moveBetweenSlots(s, iso, fromKey, fromIndex, toKey, toIndex) {
  if (fromKey === toKey) return moveInSlot(s, iso, fromKey, fromIndex, toIndex);
  const src = s.weeks[iso]?.slots[fromKey];
  if (!src || fromIndex < 0 || fromIndex >= src.length) return false;
  const [id] = src.splice(fromIndex, 1);
  if (!src.length) delete s.weeks[iso].slots[fromKey];
  const dst = (week(s, iso).slots[toKey] ||= []);
  dst.splice(Math.max(0, Math.min(dst.length, toIndex)), 0, id);
  return true;
}

export function clearWeek(s, iso) {
  delete s.weeks[iso];
}

/** mode: 'replace' (Ziel zuerst leeren) | 'append' (anhängen). Unbekannte IDs werden übersprungen. */
export function setWeekSlots(s, iso, slots, mode = 'replace') {
  const w = week(s, iso);
  if (mode === 'replace') w.slots = {};
  for (const [k, v] of Object.entries(slots || {})) {
    const list = (v || []).filter((id) => dishById(s, id));
    if (!list.length) continue;
    w.slots[k] = [...(mode === 'append' ? w.slots[k] || [] : []), ...list];
  }
  pruneEmptyWeeks(s);
}

export function copyWeek(s, fromIso, toIso, mode = 'replace') {
  setWeekSlots(s, toIso, clone(getSlots(s, fromIso)), mode);
}

export function pruneEmptyWeeks(s) {
  for (const [k, w] of Object.entries(s.weeks)) {
    for (const sk of Object.keys(w.slots)) if (!w.slots[sk].length) delete w.slots[sk];
    if (!Object.keys(w.slots).length) delete s.weeks[k];
  }
}

export function filledFieldCount(slots) {
  return Object.values(slots || {}).filter((v) => v && v.length).length;
}

export function entryCount(slots) {
  return Object.values(slots || {}).reduce((n, v) => n + v.length, 0);
}

// ---------- Vorlagen ----------

export const templateById = (s, id) => s.templates.find((t) => t.id === id);
const templateByName = (s, name, exceptId) => s.templates.find((t) => t.id !== exceptId && lower(t.name) === lower(name));

/** → { template } | { error: 'empty'|'name'|'exists', existing? } */
export function saveTemplate(s, name, slots, { overwrite = false } = {}) {
  const n = cleanName(name, 60);
  if (!n) return { error: 'name' };
  if (!filledFieldCount(slots)) return { error: 'empty' };
  const copy = clone(slots);
  const existing = templateByName(s, n);
  if (existing) {
    if (!overwrite) return { error: 'exists', existing };
    existing.slots = copy;
    existing.name = n;
    return { template: existing };
  }
  const template = { id: uid('t'), name: n, slots: copy };
  s.templates.push(template);
  return { template };
}

export function renameTemplate(s, id, name, { overwrite = false } = {}) {
  const t = templateById(s, id);
  if (!t) return { error: 'missing' };
  const n = cleanName(name, 60);
  if (!n) return { error: 'name' };
  const existing = templateByName(s, n, id);
  if (existing) {
    if (!overwrite) return { error: 'exists', existing };
    s.templates = s.templates.filter((x) => x !== existing);
  }
  t.name = n;
  return { template: t };
}

export function deleteTemplate(s, id) {
  const before = s.templates.length;
  s.templates = s.templates.filter((t) => t.id !== id);
  return s.templates.length < before;
}

/** Gelöschte Gerichte sind bereits aus Vorlagen entfernt (US-10 AK4). */
export function applyTemplate(s, templateId, iso, mode = 'replace') {
  const t = templateById(s, templateId);
  if (!t) return false;
  setWeekSlots(s, iso, clone(t.slots), mode);
  return true;
}

// ---------- Einstellungen ----------

/** Prüft Einstellungen (US-28). input darf unvollständig sein. */
export function validateSettings(input) {
  const errors = {};
  const value = {};
  for (const k of Object.keys(input || {})) {
    let v = input[k];
    if (k === 'lunch' || k === 'dinner') {
      if (validTime(v)) value[k] = v;
      else errors[k] = 'time';
    } else if (k === 'duration') {
      if (typeof v === 'string' && /^\d+$/.test(v.trim())) v = Number(v.trim());
      if (validDuration(v)) value[k] = v;
      else errors[k] = 'duration';
    } else if (k === 'calName') {
      const n = cleanName(v, 41);
      if (n && Array.from(n).length <= 40) value[k] = n;
      else errors[k] = 'calName';
    }
  }
  return Object.keys(errors).length ? { ok: false, errors, value } : { ok: true, value };
}

/** Übernimmt nur gültige Werte. → errors */
export function updateSettings(s, input) {
  const r = validateSettings(input);
  s.settings = { ...DEFAULT_SETTINGS, ...s.settings, ...r.value };
  return r.ok ? {} : r.errors;
}
