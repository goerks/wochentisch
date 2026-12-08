// Datenmodell: Schema, Beispieldaten, Normalisierung, Migration, Import und Export (S-01, S-03).
// Rein, ohne DOM.
import { isoDate, isValidIsoDate, isWeekKey } from './dates.js';
import { addDaysIso, DEFAULT_WEEK_START, isValidShopping, isValidWeekStart, periodStart, PERIOD_LENGTH } from './planweek.js';
import { CARD_ID_MAX } from './layout.js';
import { isCategory } from './categories.js';
import { SAMPLE_TEMPLATE_NAME } from './texts.js';

export const APP_ID = 'wochentisch';
export const SCHEMA = 2;
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
/** Position 0–13 eines alten Wochenfeldes '3A' bei Beginn Montag Mittag. */
export const slotIndex = (key) => Number(key[0]) * 2 + (key[1] === 'A' ? 1 : 0);

/**
 * Migrationen { [von]: (raw) => raw der Version von+1 } (NFR-26). Reine Funktionen, nichts wird verworfen;
 * nicht umwandelbare Einträge werden im Zähler counter.dropped gezählt (R-05: nie aus den Eingabedaten gelesen).
 */
export const MIGRATIONS = {
  // Schema 1 → 2: Wochen { Montag: { slots: { '0M': [...] } } } → Mahlzeiten pro Datum; Vorlagen → Positionen 0–13.
  1: (raw, counter = { dropped: 0 }) => {
    const out = { ...raw };
    let dropped = 0;
    if (own(raw, 'meals')) dropped++; // R-05: Feld aus Schema 2 in Schema-1-Daten wird ersetzt und gezählt
    const meals = {};
    const weeks = raw.weeks && typeof raw.weeks === 'object' && !Array.isArray(raw.weeks) ? raw.weeks : {};
    for (const k of Object.keys(weeks)) {
      const w = weeks[k];
      if (!isWeekKey(k) || !w || typeof w !== 'object' || Array.isArray(w)) {
        dropped++;
        continue;
      }
      const slots = w.slots && typeof w.slots === 'object' ? w.slots : {};
      for (const sk of Object.keys(slots)) {
        if (!SLOT_RE.test(sk) || !Array.isArray(slots[sk])) {
          dropped++; // T-20: ungültiger Feldschlüssel
          continue;
        }
        const date = addDaysIso(k, Number(sk[0]));
        (meals[date] ||= {})[sk[1]] = [...((meals[date] || {})[sk[1]] || []), ...slots[sk]];
      }
    }
    delete out.weeks;
    out.meals = meals;
    if (Array.isArray(raw.templates)) {
      out.templates = raw.templates.map((t) => {
        if (!t || typeof t !== 'object' || Array.isArray(t)) return t;
        const list = Array.from({ length: PERIOD_LENGTH }, () => []);
        const slots = t.slots && typeof t.slots === 'object' ? t.slots : {};
        for (const sk of Object.keys(slots)) {
          if (SLOT_RE.test(sk) && Array.isArray(slots[sk])) list[slotIndex(sk)] = slots[sk];
          else dropped++; // T-20
        }
        const { slots: _s, ...rest } = t;
        return { ...rest, meals: list };
      });
    }
    out.settings = { ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}), weekStart: { ...DEFAULT_WEEK_START } };
    counter.dropped += dropped;
    return out;
  },
};

export const DEFAULT_SETTINGS = Object.freeze({ lunch: '12:00', dinner: '18:30', duration: 45, calName: 'Wochentisch', weekStart: DEFAULT_WEEK_START });
export const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
export const SLOT_RE = /^[0-6][MA]$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const MEAL_KEYS = ['M', 'A'];

let counter = 0;
export function uid(prefix = 'x') {
  counter = (counter + 1) % 1296;
  return prefix + '_' + Math.random().toString(36).slice(2, 9) + counter.toString(36).padStart(2, '0');
}

/** Name bereinigen: Steuerzeichen entfernen, trimmen, auf max Codepoints kürzen (S-06). */
export function cleanName(v, max) {
  const s = String(v ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .trim();
  const cps = Array.from(s);
  return cps.length > max ? cps.slice(0, max).join('').trim() : s;
}

// Allgemeine Beispiel-Gerichte, frei erfunden. Reihenfolge = Kärtchen-Nummer 0–35.
export const SAMPLE = {
  haupt: ['Spaghetti Bolognese', 'Gemüsecurry', 'Älplermagronen', 'Pizza', 'Gemüsewähe', 'Pilzrisotto', 'Fischfilet', 'Ofenpoulet', 'Linsen-Dal', 'Omelette', 'Tomatensuppe', 'Wraps', 'Lasagne', 'Chili sin Carne', 'Pfannkuchen', 'Gschwellti mit Käse'],
  beilage: ['Reis', 'Salzkartoffeln', 'Nudeln', 'Couscous', 'Polenta', 'Brot'],
  gemuese: ['Gemischter Salat', 'Ofengemüse', 'Rüebli', 'Gurkensalat', 'Erbsen', 'Blattspinat'],
  kalt: ['Brot & Käse', 'Birchermüesli', 'Joghurt & Früchte', 'Sandwiches'],
  spezial: ['Resteessen', 'Auswärts', 'Bestellen', 'Freie Wahl'],
};

export const SAMPLE_WEEK = {
  '0M': ['Spaghetti Bolognese', 'Gemischter Salat'],
  '0A': ['Brot & Käse', 'Gurkensalat'],
  '1M': ['Gemüsecurry', 'Reis'],
  '1A': ['Tomatensuppe', 'Brot'],
  '2M': ['Ofenpoulet', 'Salzkartoffeln', 'Ofengemüse'],
  '2A': ['Birchermüesli'],
  '3M': ['Linsen-Dal', 'Reis'],
  '3A': ['Omelette', 'Blattspinat'],
  '4M': ['Fischfilet', 'Couscous', 'Rüebli'],
  '4A': ['Pizza'],
  '5M': ['Älplermagronen', 'Gemischter Salat'],
  '5A': ['Freie Wahl'],
  '6M': ['Gschwellti mit Käse', 'Gurkensalat'],
  '6A': ['Resteessen'],
};

export function emptyState() {
  return {
    app: APP_ID,
    schema: SCHEMA,
    dishes: [],
    meals: {},
    templates: [],
    blanks: [],
    retired: [],
    settings: { ...DEFAULT_SETTINGS, weekStart: { ...DEFAULT_WEEK_START } },
  };
}

export function sampleState() {
  const s = emptyState();
  let card = 0;
  for (const [k, names] of Object.entries(SAMPLE)) {
    for (const name of names) s.dishes.push({ id: uid('d'), name, cat: k, card: card++ });
  }
  const by = (n) => s.dishes.find((d) => d.name === n).id;
  const meals = Array.from({ length: PERIOD_LENGTH }, () => []);
  for (const [k, names] of Object.entries(SAMPLE_WEEK)) meals[slotIndex(k)] = names.map(by);
  s.templates.push({ id: uid('t'), name: SAMPLE_TEMPLATE_NAME, meals });
  return s;
}

/** Wendet Migrationen schema … SCHEMA−1 an (NFR-26); wirft bei fehlender Migration. */
export function migrate(raw, migrations = MIGRATIONS, target = SCHEMA, counter = { dropped: 0 }) {
  let cur = raw;
  let v = Number.isInteger(raw.schema) ? raw.schema : 1;
  while (v < target) {
    const m = migrations[v];
    if (typeof m !== 'function') throw new Error(`Keine Migration von Schema ${v}`);
    cur = m(cur, counter);
    v += 1;
    cur = { ...cur, schema: v };
  }
  return cur;
}

/**
 * Rohdaten (Schema 1 … SCHEMA) → { state, cleaned } (R-05). Ein Feld _dropped in den Eingabedaten wird ignoriert;
 * cleaned = bei der Migration verworfene + bei normalize bereinigte Einträge.
 */
export function upgrade(raw, schema) {
  const { _dropped, ...rest } = raw;
  void _dropped;
  const counter = { dropped: 0 };
  const migrated = migrate({ ...rest, schema }, MIGRATIONS, SCHEMA, counter);
  const { state, cleaned } = normalize(migrated);
  return { state, cleaned: cleaned + counter.dropped };
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/**
 * Macht aus Rohdaten einen gültigen Zustand (Regeln: Architektur 4.2).
 * → { state, cleaned } – cleaned zählt verworfene bzw. korrigierte Einträge.
 */
export function normalize(raw) {
  const s = emptyState();
  let cleaned = 0;
  if (!isObj(raw)) return { state: s, cleaned };

  // Gerichte
  const idMap = new Map(); // alte ID → neue ID (erste gewinnt)
  const ids = new Set();
  const cards = new Set();
  for (const d of Array.isArray(raw.dishes) ? raw.dishes : []) {
    const name = isObj(d) ? cleanName(d.name, 80) : '';
    if (!name) {
      cleaned++;
      continue;
    }
    let id = typeof d.id === 'string' ? d.id : '';
    const oldId = id;
    if (!ID_RE.test(id) || ids.has(id)) id = uid('d');
    ids.add(id);
    if (oldId && !idMap.has(oldId)) idMap.set(oldId, id);
    let card = null;
    if (d.card !== null && d.card !== undefined) {
      if (Number.isInteger(d.card) && d.card >= 0 && d.card <= CARD_ID_MAX) {
        if (cards.has(d.card)) cleaned++;
        else {
          card = d.card;
          cards.add(card);
        }
      } else cleaned++;
    }
    s.dishes.push({ id, name, cat: isCategory(d.cat) ? d.cat : 'haupt', card });
  }

  // T-20: Verweise auf unbekannte Gerichte und Nicht-Listen zählen als bereinigt
  const cleanList = (v) => {
    if (v === undefined) return [];
    if (!Array.isArray(v)) {
      cleaned++;
      return [];
    }
    const ok = v.filter((x) => typeof x === 'string' && idMap.has(x));
    cleaned += v.length - ok.length;
    return ok.map((x) => idMap.get(x));
  };

  // Mahlzeiten pro Datum
  if (isObj(raw.meals)) {
    for (const k of Object.keys(raw.meals)) {
      const day = raw.meals[k];
      if (!isValidIsoDate(k) || !isObj(day)) {
        cleaned++;
        continue;
      }
      const out = {};
      for (const m of Object.keys(day)) if (!MEAL_KEYS.includes(m)) cleaned++; // T-20: ungültiger Mahlzeitschlüssel
      for (const m of MEAL_KEYS) {
        const list = cleanList(day[m]);
        if (list.length) out[m] = list;
      }
      if (Object.keys(out).length) s.meals[k] = out;
    }
  }
  if (own(raw, 'weeks')) cleaned++; // R-05: Schema-1-Feld in Schema-2-Daten

  // Vorlagen (Positionen 0–13 ab Wochenbeginn)
  const tids = new Set();
  for (const t of Array.isArray(raw.templates) ? raw.templates : []) {
    const name = isObj(t) ? cleanName(t.name, 60) : '';
    if (!name) {
      cleaned++;
      continue;
    }
    let id = typeof t.id === 'string' ? t.id : '';
    if (!ID_RE.test(id) || tids.has(id)) id = uid('t');
    tids.add(id);
    const src = Array.isArray(t.meals) ? t.meals : [];
    s.templates.push({ id, name, meals: Array.from({ length: PERIOD_LENGTH }, (_, i) => cleanList(src[i])) });
  }

  // Leere Kärtchen und stillgelegte Nummern (E-03)
  const taken = new Set(cards);
  const numList = (arr) => {
    const out = [];
    for (const n of Array.isArray(arr) ? arr : []) {
      if (Number.isInteger(n) && n >= 0 && n <= CARD_ID_MAX && !taken.has(n)) {
        taken.add(n);
        out.push(n);
      } else cleaned++;
    }
    return out;
  };
  s.blanks = numList(raw.blanks).sort((a, b) => a - b);
  s.retired = numList(raw.retired);

  // Einstellungen
  const st = isObj(raw.settings) ? raw.settings : {};
  const field = (key, ok) => {
    if (!own(st, key) || st[key] === undefined) return DEFAULT_SETTINGS[key];
    if (ok(st[key])) return st[key];
    cleaned++;
    return DEFAULT_SETTINGS[key];
  };
  s.settings = {
    lunch: field('lunch', (v) => typeof v === 'string' && TIME_RE.test(v)),
    dinner: field('dinner', (v) => typeof v === 'string' && TIME_RE.test(v)),
    duration: field('duration', (v) => Number.isInteger(v) && v >= 5 && v <= 240),
    calName: field('calName', (v) => typeof v === 'string' && cleanName(v, 40).length > 0 && Array.from(v.trim()).length <= 40),
    weekStart: (({ day, meal }) => ({ day, meal }))(field('weekStart', isValidWeekStart)),
  };
  if (s.settings.calName !== DEFAULT_SETTINGS.calName) s.settings.calName = cleanName(s.settings.calName, 40);
  // Einkauf (visuelle-hilfen.md § 3.2): nur gespeichert, wenn gewählt; sonst gilt die Vorgabe aus dem Wochenbeginn
  if (own(st, 'shopping') && st.shopping !== undefined) {
    if (isValidShopping(st.shopping)) s.settings.shopping = typeof st.shopping === 'object' ? { day: st.shopping.day, part: st.shopping.part } : st.shopping;
    else cleaned++;
  }
  return { state: s, cleaned };
}

/** Zusammenfassung für den Importdialog. */
export function summarize(state) {
  const ws = state.settings.weekStart;
  const periods = new Set();
  for (const [date, day] of Object.entries(state.meals)) for (const m of Object.keys(day)) periods.add(periodStart(date, ws, m));
  return { dishes: state.dishes.length, weeks: periods.size, templates: state.templates.length };
}

/**
 * Prüft und liest eine Importdatei (Architektur 4.3).
 * → { ok: true, state, cleaned, summary } | { ok: false, code: 'unreadable'|'foreign'|'newer' }
 */
export function parseImport(text) {
  if (typeof text !== 'string' || text.length > MAX_IMPORT_BYTES) return { ok: false, code: 'unreadable' };
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, code: 'unreadable' };
  }
  if (!isObj(raw)) return { ok: false, code: 'unreadable' };
  if (own(raw, 'app') && raw.app !== APP_ID) return { ok: false, code: 'foreign' };
  if (!Array.isArray(raw.dishes)) return { ok: false, code: 'foreign' };
  const schema = own(raw, 'schema') ? raw.schema : 1;
  if (!Number.isInteger(schema) || schema < 1) return { ok: false, code: 'foreign' };
  if (schema > SCHEMA) return { ok: false, code: 'newer' };
  // US-30 AK6 / T-19: ohne App-Kennung nur mit mindestens einem gültigen Gericht (z. B. «{"dishes":[]}» ist fremd)
  if (!own(raw, 'app') && !raw.dishes.some((d) => isObj(d) && cleanName(d.name, 80))) return { ok: false, code: 'foreign' };
  // «Nur Gerichte» braucht mindestens ein gültiges Gericht
  if (raw.scope === 'dishes' && !raw.dishes.some((d) => isObj(d) && cleanName(d.name, 80))) return { ok: false, code: 'foreign' };
  let up;
  try {
    up = upgrade(raw, schema);
  } catch {
    return { ok: false, code: 'unreadable' };
  }
  // T-15: Text «Nur Gerichte» wird abgeglichen statt ersetzt
  const scope = raw.scope === 'dishes' ? 'dishes' : 'all';
  return { ok: true, state: up.state, cleaned: up.cleaned, summary: summarize(up.state), scope };
}

/** Nutzdaten (ohne appVersion/exportedAt) in fester Reihenfolge. */
export function payload(state) {
  return {
    app: APP_ID,
    schema: SCHEMA,
    dishes: state.dishes,
    meals: state.meals,
    templates: state.templates,
    blanks: state.blanks,
    retired: state.retired,
    settings: state.settings,
  };
}

/**
 * Text-Export (B-07): dasselbe Export-JSON, Einrückung 1 (kompakt, aber lesbar, z. B. für einen Chat).
 * scope 'dishes': nur die Gerichteliste (mit Kategorie und Kärtchen-Nummer, leeren und stillgelegten Nummern), ohne Planung.
 * Der Text lässt sich mit parseImport wieder einlesen.
 */
export function serializeText(state, { now = new Date(), appVersion = '', scope = 'all' } = {}) {
  const p = payload(state);
  const head = { app: p.app, schema: p.schema, appVersion, exportedAt: now.toISOString() };
  const data = scope === 'dishes' ? { ...head, scope: 'dishes', dishes: p.dishes, blanks: p.blanks, retired: p.retired } : { ...head, dishes: p.dishes, meals: p.meals, templates: p.templates, blanks: p.blanks, retired: p.retired, settings: p.settings };
  return JSON.stringify(data, null, 1);
}

/** Exportdatei (4.4): → { filename, text } */
export function serializeExport(state, { now = new Date(), appVersion = '' } = {}) {
  const p = payload(state);
  const data = {
    app: p.app,
    schema: p.schema,
    appVersion,
    exportedAt: now.toISOString(),
    dishes: p.dishes,
    meals: p.meals,
    templates: p.templates,
    blanks: p.blanks,
    retired: p.retired,
    settings: p.settings,
  };
  return { filename: `wochentisch-daten-${isoDate(now)}.json`, text: JSON.stringify(data, null, 2) + '\n' };
}
