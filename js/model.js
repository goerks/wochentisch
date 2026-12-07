// Datenmodell: Schema, Beispieldaten, Normalisierung, Migration, Import und Export (S-01, S-03).
// Rein, ohne DOM.
import { isoDate, isWeekKey } from './dates.js';
import { CARD_ID_MAX } from './layout.js';
import { isCategory } from './categories.js';
import { SAMPLE_TEMPLATE_NAME } from './texts.js';

export const APP_ID = 'wochentisch';
export const SCHEMA = 1;
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const MIGRATIONS = {}; // { [von]: (raw) => raw der Version von+1 }

export const DEFAULT_SETTINGS = Object.freeze({ lunch: '12:00', dinner: '18:30', duration: 45, calName: 'Wochentisch' });
export const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
export const SLOT_RE = /^[0-6][MA]$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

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
    weeks: {},
    templates: [],
    blanks: [],
    retired: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function sampleState() {
  const s = emptyState();
  let card = 0;
  for (const [k, names] of Object.entries(SAMPLE)) {
    for (const name of names) s.dishes.push({ id: uid('d'), name, cat: k, card: card++ });
  }
  const by = (n) => s.dishes.find((d) => d.name === n).id;
  const slots = {};
  for (const [k, names] of Object.entries(SAMPLE_WEEK)) slots[k] = names.map(by);
  s.templates.push({ id: uid('t'), name: SAMPLE_TEMPLATE_NAME, slots });
  return s;
}

/** Wendet Migrationen schema … SCHEMA−1 an (NFR-26); wirft bei fehlender Migration. */
export function migrate(raw, migrations = MIGRATIONS, target = SCHEMA) {
  let cur = raw;
  let v = Number.isInteger(raw.schema) ? raw.schema : 1;
  while (v < target) {
    const m = migrations[v];
    if (typeof m !== 'function') throw new Error(`Keine Migration von Schema ${v}`);
    cur = m(cur);
    v += 1;
    cur = { ...cur, schema: v };
  }
  return cur;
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

  const cleanSlots = (slots) => {
    const out = {};
    if (!isObj(slots)) return out;
    for (const k of Object.keys(slots)) {
      if (!SLOT_RE.test(k) || !Array.isArray(slots[k])) continue;
      const list = slots[k].filter((x) => typeof x === 'string' && idMap.has(x)).map((x) => idMap.get(x));
      if (list.length) out[k] = list;
    }
    return out;
  };

  // Wochen
  if (isObj(raw.weeks)) {
    for (const k of Object.keys(raw.weeks)) {
      const w = raw.weeks[k];
      if (!isWeekKey(k) || !isObj(w)) {
        cleaned++;
        continue;
      }
      const slots = cleanSlots(w.slots);
      if (Object.keys(slots).length) s.weeks[k] = { slots };
    }
  }

  // Vorlagen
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
    s.templates.push({ id, name, slots: cleanSlots(t.slots) });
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
  };
  if (s.settings.calName !== DEFAULT_SETTINGS.calName) s.settings.calName = cleanName(s.settings.calName, 40);
  return { state: s, cleaned };
}

/** Zusammenfassung für den Importdialog. */
export function summarize(state) {
  return {
    dishes: state.dishes.length,
    weeks: Object.values(state.weeks).filter((w) => Object.keys(w.slots).length).length,
    templates: state.templates.length,
  };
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
  let migrated;
  try {
    migrated = migrate({ ...raw, schema });
  } catch {
    return { ok: false, code: 'unreadable' };
  }
  const { state, cleaned } = normalize(migrated);
  return { ok: true, state, cleaned, summary: summarize(state) };
}

/** Nutzdaten (ohne appVersion/exportedAt) in fester Reihenfolge. */
export function payload(state) {
  return {
    app: APP_ID,
    schema: SCHEMA,
    dishes: state.dishes,
    weeks: state.weeks,
    templates: state.templates,
    blanks: state.blanks,
    retired: state.retired,
    settings: state.settings,
  };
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
    weeks: p.weeks,
    templates: p.templates,
    blanks: p.blanks,
    retired: p.retired,
    settings: p.settings,
  };
  return { filename: `wochentisch-daten-${isoDate(now)}.json`, text: JSON.stringify(data, null, 2) + '\n' };
}
