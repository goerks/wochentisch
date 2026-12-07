// Datenmodell und Speicherung. Alle Daten bleiben im Browser des Geräts.
import { CARD_ID_MAX } from './layout.js';

export const CATEGORIES = [
  { key: 'haupt', label: 'Hauptgericht', color: '#E8774F', tint: '#FCE6DD' },
  { key: 'beilage', label: 'Beilage', color: '#9A6A45', tint: '#F0E5DC' },
  { key: 'gemuese', label: 'Gemüse & Salat', color: '#6FA84A', tint: '#E5F0DD' },
  { key: 'kalt', label: 'Kalt & einfach', color: '#E2B53A', tint: '#FBF1CF' },
  { key: 'spezial', label: 'Spezial', color: '#4A7DB5', tint: '#DFE8F3' },
];
export const cat = (key) => CATEGORIES.find((c) => c.key === key) || CATEGORIES[0];

export const SCHEMA = 1;
const KEY = 'wochentisch.v1';

// Allgemeine Beispiel-Gerichte, frei erfunden für den Start.
const SAMPLE = {
  haupt: ['Spaghetti Bolognese', 'Gemüsecurry', 'Älplermagronen', 'Pizza', 'Gemüsewähe', 'Pilzrisotto', 'Fischfilet', 'Ofenpoulet', 'Linsen-Dal', 'Omelette', 'Tomatensuppe', 'Wraps', 'Lasagne', 'Chili sin Carne', 'Pfannkuchen', 'Gschwellti mit Käse'],
  beilage: ['Reis', 'Salzkartoffeln', 'Nudeln', 'Couscous', 'Polenta', 'Brot'],
  gemuese: ['Gemischter Salat', 'Ofengemüse', 'Rüebli', 'Gurkensalat', 'Erbsen', 'Blattspinat'],
  kalt: ['Brot & Käse', 'Birchermüesli', 'Joghurt & Früchte', 'Sandwiches'],
  spezial: ['Resteessen', 'Auswärts', 'Bestellen', 'Freie Wahl'],
};

export function uid(prefix = 'x') {
  return prefix + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
}

export function emptyState() {
  return {
    schema: SCHEMA,
    dishes: [],
    weeks: {},
    templates: [],
    blanks: [], // gedruckte leere Kärtchen (Nummern ohne Gericht)
    settings: { lunch: '12:00', dinner: '18:30', duration: 45, calName: 'Wochentisch' },
  };
}

export function sampleState() {
  const s = emptyState();
  let card = 0;
  for (const [k, names] of Object.entries(SAMPLE)) {
    for (const name of names) s.dishes.push({ id: uid('d'), name, cat: k, card: card++ });
  }
  const by = (n) => s.dishes.find((d) => d.name === n).id;
  s.templates.push({
    id: uid('t'),
    name: 'Beispielwoche',
    slots: {
      '0M': [by('Spaghetti Bolognese'), by('Gemischter Salat')],
      '0A': [by('Brot & Käse'), by('Gurkensalat')],
      '1M': [by('Gemüsecurry'), by('Reis')],
      '1A': [by('Tomatensuppe'), by('Brot')],
      '2M': [by('Ofenpoulet'), by('Salzkartoffeln'), by('Ofengemüse')],
      '2A': [by('Birchermüesli')],
      '3M': [by('Linsen-Dal'), by('Reis')],
      '3A': [by('Omelette'), by('Blattspinat')],
      '4M': [by('Fischfilet'), by('Couscous'), by('Rüebli')],
      '4A': [by('Pizza')],
      '5M': [by('Älplermagronen'), by('Gemischter Salat')],
      '5A': [by('Freie Wahl')],
      '6M': [by('Gschwellti mit Käse'), by('Gurkensalat')],
      '6A': [by('Resteessen')],
    },
  });
  return s;
}

/** Prüft und ergänzt geladene Daten, damit alte oder fremde Dateien nichts kaputt machen. */
export function normalize(raw) {
  const s = emptyState();
  if (!raw || typeof raw !== 'object') return s;
  const str = (v, max = 80) => String(v ?? '').trim().slice(0, max);
  const ids = new Set();
  const cards = new Set();
  for (const d of Array.isArray(raw.dishes) ? raw.dishes : []) {
    const name = str(d && d.name);
    if (!name) continue;
    let id = str(d.id, 40) || uid('d');
    if (ids.has(id)) id = uid('d');
    ids.add(id);
    let card = Number.isInteger(d.card) && d.card >= 0 && d.card <= CARD_ID_MAX && !cards.has(d.card) ? d.card : null;
    if (card !== null) cards.add(card);
    s.dishes.push({ id, name, cat: cat(d.cat).key, card });
  }
  const cleanSlots = (slots) => {
    const out = {};
    for (const [k, v] of Object.entries(slots || {})) {
      if (!/^[0-6][MA]$/.test(k) || !Array.isArray(v)) continue;
      const list = v.filter((x) => ids.has(x));
      if (list.length) out[k] = list;
    }
    return out;
  };
  for (const [k, w] of Object.entries(raw.weeks || {})) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(k)) s.weeks[k] = { slots: cleanSlots(w && w.slots) };
  }
  for (const t of Array.isArray(raw.templates) ? raw.templates : []) {
    const name = str(t && t.name, 60);
    if (name) s.templates.push({ id: str(t.id, 40) || uid('t'), name, slots: cleanSlots(t.slots) });
  }
  s.blanks = (Array.isArray(raw.blanks) ? raw.blanks : []).filter(
    (n) => Number.isInteger(n) && n >= 0 && n <= CARD_ID_MAX && !cards.has(n),
  );
  const st = raw.settings || {};
  const time = (v, d) => (/^\d{2}:\d{2}$/.test(v) ? v : d);
  s.settings = {
    lunch: time(st.lunch, '12:00'),
    dinner: time(st.dinner, '18:30'),
    duration: Math.min(240, Math.max(5, Number(st.duration) || 45)),
    calName: str(st.calName, 40) || 'Wochentisch',
  };
  return s;
}

export function load(storage) {
  try {
    const raw = storage.getItem(KEY);
    if (raw) return { state: normalize(JSON.parse(raw)), fresh: false };
  } catch (e) {
    /* beschädigte Daten: mit Beispieldaten starten */
  }
  return { state: sampleState(), fresh: true };
}

export function save(storage, state) {
  try {
    storage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    return false;
  }
}

// ---------- Gerichte ----------

export const dishById = (s, id) => s.dishes.find((d) => d.id === id);
export const dishByCard = (s, card) => s.dishes.find((d) => d.card === card);

export function usedCards(s) {
  return new Set([...s.dishes.map((d) => d.card).filter((c) => c !== null), ...s.blanks]);
}

export function nextFreeCard(s, taken = usedCards(s)) {
  for (let i = 0; i <= CARD_ID_MAX; i++) if (!taken.has(i)) return i;
  return null;
}

export function addDish(s, name, catKey, card) {
  const d = { id: uid('d'), name: name.trim().slice(0, 80), cat: cat(catKey).key, card: null };
  if (card !== undefined && card !== null) {
    s.blanks = s.blanks.filter((b) => b !== card);
    if (!dishByCard(s, card)) d.card = card;
  } else {
    d.card = nextFreeCard(s);
  }
  s.dishes.push(d);
  return d;
}

export function assignCard(s, dishId, card) {
  const d = dishById(s, dishId);
  const other = dishByCard(s, card);
  if (other && other !== d) other.card = null;
  s.blanks = s.blanks.filter((b) => b !== card);
  d.card = card;
}

export function deleteDish(s, id) {
  s.dishes = s.dishes.filter((d) => d.id !== id);
  const strip = (slots) => {
    for (const k of Object.keys(slots)) {
      slots[k] = slots[k].filter((x) => x !== id);
      if (!slots[k].length) delete slots[k];
    }
  };
  Object.values(s.weeks).forEach((w) => strip(w.slots));
  s.templates.forEach((t) => strip(t.slots));
}

export function usageCount(s, id) {
  let n = 0;
  for (const w of Object.values(s.weeks)) for (const v of Object.values(w.slots)) n += v.filter((x) => x === id).length;
  return n;
}

/** Reserviert n Nummern für leere Kärtchen und gibt sie zurück. */
export function reserveBlanks(s, n) {
  const taken = usedCards(s);
  const out = [];
  for (let i = 0; i < n; i++) {
    const c = nextFreeCard(s, taken);
    if (c === null) break;
    taken.add(c);
    out.push(c);
  }
  s.blanks.push(...out);
  return out;
}

// ---------- Wochen ----------

export function week(s, iso) {
  return (s.weeks[iso] ||= { slots: {} });
}

export function addToSlot(s, iso, key, dishId) {
  const w = week(s, iso);
  (w.slots[key] ||= []).push(dishId);
}

export function removeFromSlot(s, iso, key, index) {
  const w = week(s, iso);
  const list = w.slots[key] || [];
  list.splice(index, 1);
  if (!list.length) delete w.slots[key];
}

export function setWeekSlots(s, iso, slots, mode = 'replace') {
  const w = week(s, iso);
  if (mode === 'replace') w.slots = {};
  for (const [k, v] of Object.entries(slots)) {
    if (!v.length) continue;
    w.slots[k] = [...(mode === 'merge' ? w.slots[k] || [] : []), ...v];
  }
}

export const clone = (o) => JSON.parse(JSON.stringify(o));
