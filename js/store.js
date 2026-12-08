// Operationen auf dem Zustand (Architektur 3.2). Alle Funktionen mutieren s; gespeichert wird in ui/state.commit().
// Rein, ohne DOM.
import { CARD_ID_MAX } from './layout.js';
import { CATEGORY_KEYS, isCategory } from './categories.js';
import { cleanName, DEFAULT_SETTINGS, uid } from './model.js';
import { validDuration, validTime } from './ics.js';
import { addDaysIso, isValidShopping, isValidWeekStart, periodMeals, PERIOD_LENGTH } from './planweek.js';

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

/** Löschen: aus allen Mahlzeiten und Vorlagen entfernen, Nummer stilllegen (S-04, US-15). */
export function deleteDish(s, id) {
  const d = dishById(s, id);
  if (!d) return false;
  s.dishes = s.dishes.filter((x) => x.id !== id);
  retire(s, d.card);
  forEachStoredList(s, (l) => {
    for (let i = l.length - 1; i >= 0; i--) if (l[i] === id) l.splice(i, 1);
  });
  pruneEmpty(s);
  return true;
}

/** Verwendung (E-04): fields = Mahlzeiten (Datum + Mittag/Abend) mit dem Gericht, templates = Vorlagen. */
export function usage(s, id) {
  let fields = 0;
  const tpl = new Set();
  forEachStoredList(s, (l, where) => {
    if (!l.includes(id)) return;
    if (where.kind === 'meal') fields++;
    else tpl.add(where.template);
  });
  return { fields, templates: tpl.size };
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

// ---------- Suche (design.md § 12.3, V-03q) ----------
// Ohne Gross-/Kleinschreibung und ohne diakritische Zeichen («alpler» → «Älplermagronen»); «ae/oe/ue» = «ä/ö/ü».
// Reihenfolge: Name beginnt mit dem Suchtext → ein Wort beginnt damit → enthält ihn; innerhalb alphabetisch.

const MARKS = /\p{M}/gu;
/** Zeichenweise falten (gleiche Länge wie das Original, damit sich die Trefferstelle markieren lässt). */
export function foldText(t) {
  return Array.from(String(t))
    .map((c) => {
      const f = c.normalize('NFD').replace(MARKS, '').toLocaleLowerCase('de-CH');
      return f.length === 1 ? f : c.toLocaleLowerCase('de-CH').slice(0, 1) || ' ';
    })
    .join('');
}
const expandUmlauts = (t) => String(t).toLocaleLowerCase('de-CH').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue');

/** Trefferstelle im Namen: { start, end, rank } (rank 0 Anfang, 1 Wortanfang, 2 enthalten) oder null. */
export function matchDish(name, query) {
  const qy = String(query ?? '').trim();
  if (!qy) return { start: 0, end: 0, rank: 3 };
  const f = foldText(name);
  const variants = [...new Set([foldText(qy), foldText(qy.replace(/ae/gi, 'ä').replace(/oe/gi, 'ö').replace(/ue/gi, 'ü'))])];
  let best = null;
  for (const v of variants) {
    let i = f.indexOf(v);
    while (i >= 0) {
      const rank = i === 0 ? 0 : /[\s\-/«„"(]/.test(f[i - 1]) ? 1 : 2;
      if (!best || rank < best.rank) best = { start: i, end: i + v.length, rank };
      i = f.indexOf(v, i + 1);
    }
  }
  if (best) return best;
  // «roesti» im Namen «Rösti»: Vergleich mit ausgeschriebenen Umlauten (ohne Markierung)
  const e = foldText(expandUmlauts(name));
  const eq = foldText(expandUmlauts(qy));
  const j = e.indexOf(eq);
  if (j >= 0) return { start: -1, end: -1, rank: j === 0 ? 0 : /[\s\-/«„"(]/.test(e[j - 1]) ? 1 : 2 };
  return null;
}

/** Ohne Suchtext: nach Kategorie und Name; mit Suchtext: nach Rang und Name (eine Trefferliste). */
export function searchDishes(s, query, catKey = null) {
  const qy = String(query ?? '').trim();
  const pool = s.dishes.filter((d) => !catKey || d.cat === catKey);
  if (!qy) return sortedDishes(s, pool);
  return pool
    .map((d) => ({ d, m: matchDish(d.name, qy) }))
    .filter((x) => x.m)
    .sort((a, b) => a.m.rank - b.m.rank || collator.compare(a.d.name, b.d.name))
    .map((x) => x.d);
}

/**
 * Vorschläge für ein Feld (V-12): zuerst Gerichte, die in den letzten 4 Wochen am selben Wochentag zur selben
 * Mahlzeit standen (neueste zuerst), dann die häufigsten der letzten 8 Wochen; ohne Gerichte im Feld.
 * → [{ dish, weeksAgo }] (weeksAgo 1–4) bzw. { dish, often: true }
 */
export function suggestions(s, date, meal, n = 6) {
  const out = [];
  const seen = new Set(effectiveMeal(s, date, meal));
  for (let k = 1; k <= 4 && out.length < n; k++) {
    for (const id of effectiveMeal(s, addDaysIso(date, -7 * k), meal)) {
      const dish = dishById(s, id);
      if (!dish || seen.has(id)) continue;
      seen.add(id);
      out.push({ dish, weeksAgo: k });
      if (out.length >= n) break;
    }
  }
  if (out.length < n) {
    const count = new Map();
    for (let dd = 1; dd <= 56; dd++) {
      const day = addDaysIso(date, -dd);
      for (const m of ['M', 'A']) for (const id of effectiveMeal(s, day, m)) count.set(id, (count.get(id) || 0) + 1);
    }
    const often = [...count.entries()]
      .filter(([id]) => !seen.has(id) && dishById(s, id))
      .sort((a, b) => b[1] - a[1] || collator.compare(dishById(s, a[0]).name, dishById(s, b[0]).name));
    for (const [id] of often.slice(0, n - out.length)) out.push({ dish: dishById(s, id), often: true });
  }
  return out;
}

// ---------- Mahlzeiten und Planwochen ----------
// Gespeichert wird pro Datum: s.meals['2026-12-07'] = { M: [ids], A: [ids] }.
// Eine Planwoche ist ein Fenster von 14 Mahlzeiten ab dem Wochenbeginn (planweek.js).

const EMPTY_LIST = Object.freeze([]);

/** Nur lesen (S-07): legt nichts an. */
export function getMeal(s, date, meal) {
  return s.meals[date]?.[meal] ?? EMPTY_LIST;
}

/**
 * Angezeigter Inhalt einer Mahlzeit. Heute = gespeicherte Liste. Vorbereitet für spätere Ebenen
 * (feste Menüs, Standardwochen im Zyklus, Überschreibungen pro Feld): Ansichten lesen nur hierüber.
 */
export function effectiveMeal(s, date, meal) {
  const day = s.meals[date];
  if (day && Object.hasOwn(day, meal)) return day[meal];
  return (inherited && inherited(s, date, meal)) || EMPTY_LIST;
}

// R-06: Vorbereitung der Ebenen. Festlegung für Schema 3: Schlüssel fehlt = erbt aus der Ebene darunter,
// [] = bewusst leer. Heute gibt es keine Ebene darunter (inherited = null) und leere Listen werden entfernt.
let inherited = null;

/** Nur für Tests und künftige Ebenen: Lieferant der geerbten Liste (s, date, meal) → Array | null. */
export function setInheritedResolver(fn) {
  inherited = fn;
}

/**
 * Einzige Schreibstelle für Änderungen an einer Mahlzeit (R-06): liefert die gespeicherte, veränderbare Liste.
 * Fehlt sie, wird die effektive Liste kopiert («copy on write»). Indizes sind damit immer Indizes der Anzeige.
 */
export function editMeal(s, date, meal) {
  const day = (s.meals[date] ||= {});
  if (!Object.hasOwn(day, meal)) day[meal] = [...effectiveMeal(s, date, meal)];
  return day[meal];
}

/** Zweite Schreibstelle: Liste setzen. Heute entfernt [] den Schlüssel; mit Ebenen speichert es [] («bewusst leer»). */
export function setMeal(s, date, meal, ids) {
  if (ids.length) {
    (s.meals[date] ||= {})[meal] = [...ids];
    return;
  }
  if (s.meals[date]) {
    delete s.meals[date][meal];
    if (!Object.keys(s.meals[date]).length) delete s.meals[date];
  }
}

/** Alle gespeicherten Listen (Mahlzeiten, Vorlagen) durchgehen; fn(list, { kind: 'meal', date, meal } | { kind: 'template', template, index }). */
export function forEachStoredList(s, fn) {
  for (const [date, day] of Object.entries(s.meals)) for (const [meal, l] of Object.entries(day)) fn(l, { kind: 'meal', date, meal });
  for (const t of s.templates) t.meals.forEach((l, index) => fn(l, { kind: 'template', template: t, index }));
}

const ws = (s) => s.settings.weekStart;

/** Inhalte der Planwoche als 14 Listen (Positionen 0–13), Kopien. */
export function getPeriodItems(s, start) {
  return periodMeals(start, ws(s)).map((m) => [...effectiveMeal(s, m.date, m.meal)]);
}

export function isPeriodEmpty(s, start) {
  return periodMeals(start, ws(s)).every((m) => effectiveMeal(s, m.date, m.meal).length === 0);
}

export function filledCount(lists) {
  return lists.filter((l) => l && l.length).length;
}

export function entryCount(lists) {
  return lists.reduce((n, l) => n + (l ? l.length : 0), 0);
}

export function addToMeal(s, date, meal, dishId) {
  if (!dishById(s, dishId)) return false;
  editMeal(s, date, meal).push(dishId);
  return true;
}

export function removeFromMeal(s, date, meal, index) {
  if (index < 0 || index >= effectiveMeal(s, date, meal).length) return null;
  const [id] = editMeal(s, date, meal).splice(index, 1);
  pruneEmpty(s);
  return id;
}

export function moveInMeal(s, date, meal, from, to) {
  if (from < 0 || from >= effectiveMeal(s, date, meal).length) return false;
  const l = editMeal(s, date, meal);
  const t = Math.max(0, Math.min(l.length - 1, to));
  const [id] = l.splice(from, 1);
  l.splice(t, 0, id);
  return true;
}

/** Verschieben zwischen zwei Mahlzeiten (Ziehen in ein anderes Feld, US-06 AK4). */
export function moveBetweenMeals(s, from, fromIndex, to, toIndex) {
  if (from.date === to.date && from.meal === to.meal) return moveInMeal(s, from.date, from.meal, fromIndex, toIndex);
  if (fromIndex < 0 || fromIndex >= effectiveMeal(s, from.date, from.meal).length) return false;
  const [id] = editMeal(s, from.date, from.meal).splice(fromIndex, 1);
  const dst = editMeal(s, to.date, to.meal);
  dst.splice(Math.max(0, Math.min(dst.length, toIndex)), 0, id);
  pruneEmpty(s);
  return true;
}

/** Planwoche leeren (US-07). */
export function clearPeriod(s, start) {
  for (const m of periodMeals(start, ws(s))) setMeal(s, m.date, m.meal, []);
}

/** 14 Listen in die Planwoche schreiben; mode 'replace' (vorher leeren) | 'append'. Unbekannte IDs werden übersprungen. */
export function setPeriodItems(s, start, lists, mode = 'replace') {
  const meals = periodMeals(start, ws(s));
  meals.forEach((m, i) => {
    const add = (lists[i] || []).filter((id) => dishById(s, id));
    if (mode === 'replace') setMeal(s, m.date, m.meal, add);
    else if (add.length) editMeal(s, m.date, m.meal).push(...add);
  });
  pruneEmpty(s);
}

export function copyPeriod(s, fromStart, toStart, mode = 'replace') {
  setPeriodItems(s, toStart, getPeriodItems(s, fromStart), mode);
}

export function pruneEmpty(s) {
  for (const [k, day] of Object.entries(s.meals)) {
    for (const m of Object.keys(day)) if (!day[m] || !day[m].length) delete day[m];
    if (!Object.keys(day).length) delete s.meals[k];
  }
}

// ---------- Vorlagen ----------

export const templateById = (s, id) => s.templates.find((t) => t.id === id);
const templateByName = (s, name, exceptId) => s.templates.find((t) => t.id !== exceptId && lower(t.name) === lower(name));
const norm14 = (lists) => Array.from({ length: PERIOD_LENGTH }, (_, i) => [...((lists && lists[i]) || [])]);

/** lists: 14 Listen (Positionen ab Wochenbeginn). → { template } | { error: 'empty'|'name'|'exists', existing? } */
export function saveTemplate(s, name, lists, { overwrite = false } = {}) {
  const n = cleanName(name, 60);
  if (!n) return { error: 'name' };
  if (!filledCount(lists)) return { error: 'empty' };
  const copy = norm14(lists);
  const existing = templateByName(s, n);
  if (existing) {
    if (!overwrite) return { error: 'exists', existing };
    existing.meals = copy;
    existing.name = n;
    return { template: existing };
  }
  const template = { id: uid('t'), name: n, meals: copy };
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
export function applyTemplate(s, templateId, start, mode = 'replace') {
  const t = templateById(s, templateId);
  if (!t) return false;
  setPeriodItems(s, start, t.meals, mode);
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
    } else if (k === 'weekStart') {
      if (isValidWeekStart(v)) value[k] = { day: v.day, meal: v.meal };
      else errors[k] = 'weekStart';
    } else if (k === 'shopping') {
      // Einkauf für die nächste Woche (visuelle-hilfen.md § 3.2)
      if (isValidShopping(v)) value[k] = typeof v === 'object' ? { day: v.day, part: v.part } : v;
      else errors[k] = 'shopping';
    } else if (k === 'calName') {
      // US-28 AK1/AK2: «Name in der Datei (optional)»; leer ist kein Fehler und ergibt die Vorgabe «Wochentisch»
      const n = typeof v === 'string' ? cleanName(v, 41) : '';
      if (!n) value[k] = DEFAULT_SETTINGS.calName;
      else if (Array.from(n).length <= 40) value[k] = n;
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

// ---------- Gerichteliste abgleichen (US-44, T-15, Entscheid PL / O-16) ----------

/**
 * Gleicht die Gerichteliste mit einem Text «Nur Gerichte» ab; Planung, Vorlagen und Einstellungen bleiben unverändert.
 * Zuordnung nur über den Namen (getrimmt, ohne Gross-/Kleinschreibung); IDs im Text werden nicht verwendet.
 * Der Text gewinnt: Name, Kategorie und Nummer (falls angegeben) kommen aus dem Text. Trägt ein anderes Gericht eine
 * Nummer, die der Text beansprucht, erhält es die kleinste freie Nummer (nicht reserviert, nicht stillgelegt, nicht im
 * Text), sonst «ohne Nr.». Gerichte, die im Text fehlen, bleiben. Reservierungen/Stilllegungen aus dem Text werden
 * nicht übernommen; beansprucht der Text eine hier reservierte oder stillgelegte Nummer, wird diese aufgehoben.
 * incoming: [{ name, cat, card }] (bereits geprüft). → { added, changed, unchanged, cleaned, conflicts: [...] }
 * conflicts: { kind: 'displaced', card, name, to, by } | { kind: 'renumber', name, from, to } | { kind: 'reserved', card, by }
 */
export function mergeDishes(s, incoming) {
  const out = { added: 0, changed: 0, unchanged: 0, cleaned: 0, conflicts: [] };
  // Text bereinigen: doppelte Namen und Nummern (erster Eintrag gilt)
  const seenNames = new Set();
  const seenCards = new Set();
  const text = [];
  for (const t of incoming) {
    const name = cleanName(t.name, 80);
    if (!name || seenNames.has(lower(name))) {
      out.cleaned++;
      continue;
    }
    seenNames.add(lower(name));
    let card = Number.isInteger(t.card) && t.card >= 0 && t.card <= CARD_ID_MAX ? t.card : null;
    if (card !== null && seenCards.has(card)) {
      out.cleaned++;
      card = null;
    }
    if (card !== null) seenCards.add(card);
    text.push({ name, cat: isCategory(t.cat) ? t.cat : 'haupt', card, local: findDishByName(s, name) });
  }
  const matched = new Set(text.filter((t) => t.local).map((t) => t.local.id));
  // Zielnummer jedes Textgerichts (null = später: eigene Nummer behalten bzw. kleinste freie)
  const claimedBy = new Map(text.filter((t) => t.card !== null).map((t) => [t.card, t]));
  // Verdrängte Gerichte des Zielgeräts: tragen eine Nummer, die ein ANDERES Textgericht beansprucht
  const displaced = s.dishes
    .filter((d) => d.card !== null && claimedBy.has(d.card) && claimedBy.get(d.card).local !== d)
    .filter((d) => !(matched.has(d.id) && text.find((t) => t.local === d).card !== null))
    .sort((a, b) => a.card - b.card);
  const reservedClaims = text.filter((t) => t.card !== null && (s.blanks.includes(t.card) || s.retired.includes(t.card)));
  // Nummern nach dem Abgleich bestimmen
  const finalCard = new Map(); // dish (lokal) oder Textgericht → Nummer
  for (const d of s.dishes) finalCard.set(d, d.card);
  for (const t of text) if (t.local && t.card !== null) finalCard.set(t.local, t.card);
  const used = () => {
    const u = new Set([...seenCards, ...s.blanks, ...s.retired]);
    for (const [, c] of finalCard) if (c !== null) u.add(c);
    return u;
  };
  const smallestFree = () => {
    const u = used();
    for (let i = 0; i <= CARD_ID_MAX; i++) if (!u.has(i)) return i;
    return null;
  };
  for (const d of displaced) {
    finalCard.set(d, null);
    const to = smallestFree();
    finalCard.set(d, to);
    out.conflicts.push({ kind: 'displaced', card: d.card, name: d.name, to, by: claimedBy.get(d.card).name });
  }
  for (const t of text) {
    if (t.local && t.card !== null && t.local.card !== null && t.local.card !== t.card) out.conflicts.push({ kind: 'renumber', name: t.name, from: t.local.card, to: t.card });
  }
  for (const r of reservedClaims) out.conflicts.push({ kind: 'reserved', card: r.card, by: r.name });
  // Anwenden
  s.blanks = s.blanks.filter((b) => !seenCards.has(b));
  s.retired = s.retired.filter((b) => !seenCards.has(b));
  const freed = [];
  for (const d of displaced) {
    d.card = finalCard.get(d);
    out.changed++;
  }
  for (const t of text) {
    if (!t.local) continue;
    const d = t.local;
    const before = [d.name, d.cat, d.card];
    d.name = t.name;
    d.cat = t.cat;
    if (t.card !== null) {
      if (d.card !== null && d.card !== t.card) freed.push(d.card);
      d.card = t.card;
    }
    if (before[0] === d.name && before[1] === d.cat && before[2] === d.card) out.unchanged++;
    else if (!displaced.includes(d)) out.changed++;
  }
  for (const t of text) {
    if (t.local) continue;
    const card = t.card !== null ? t.card : smallestFree();
    const dish = { id: uid('d'), name: t.name, cat: t.cat, card };
    s.dishes.push(dish);
    finalCard.set(dish, card);
    out.added++;
  }
  // Frei gewordene Nummern (z. B. Lasagne 12 → 40) werden stillgelegt, wenn kein Gericht sie trägt (S-04)
  for (const c of freed) retire(s, c);
  return out;
}
