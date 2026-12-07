// Laden und Speichern (Architektur 3.7, S-02, S-08). Der Speicher wird übergeben → in Node testbar.
import { sampleState, SCHEMA, upgrade } from './model.js';

export const KEYS = { data: 'wochentisch:data', ui: 'wochentisch:ui', corrupt: 'wochentisch:corrupt', probe: 'wochentisch:probe' };
export const PREFIX = 'wochentisch:';

/**
 * → { state, status: 'ok'|'fresh'|'corrupt'|'newer'|'unavailable', cleaned, migratedFrom?, raw? }
 * 'newer': Daten einer neueren Version; die App darf dann nicht speichern.
 */
export function loadState(storage) {
  let text;
  try {
    text = storage.getItem(KEYS.data);
  } catch {
    return { state: sampleState(), status: 'unavailable', cleaned: 0 };
  }
  if (text === null || text === undefined) return { state: sampleState(), status: 'fresh', cleaned: 0 };
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    raw = undefined;
  }
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    try {
      storage.setItem(KEYS.corrupt, text);
    } catch {
      /* kein Platz: ignorieren */
    }
    return { state: sampleState(), status: 'corrupt', cleaned: 0 };
  }
  const schema = raw.schema === undefined ? 1 : raw.schema;
  if (Number.isInteger(schema) && schema > SCHEMA) {
    return { state: sampleState(), status: 'newer', cleaned: 0, raw: text };
  }
  try {
    const from = Number.isInteger(schema) && schema >= 1 ? schema : 1;
    const { state, cleaned } = upgrade(raw, from);
    // R-05: migrierte Daten liefern den Rohtext mit, damit er vor dem ersten Speichern gesichert werden kann
    return from < SCHEMA ? { state, status: 'ok', cleaned, migratedFrom: from, raw: text } : { state, status: 'ok', cleaned };
  } catch {
    try {
      storage.setItem(KEYS.corrupt, text);
    } catch {
      /* ignorieren */
    }
    return { state: sampleState(), status: 'corrupt', cleaned: 0 };
  }
}

export function saveState(storage, state) {
  try {
    storage.setItem(KEYS.data, JSON.stringify(state));
    return { ok: true };
  } catch (e) {
    const quota = e && (e.name === 'QuotaExceededError' || e.code === 22 || e.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return { ok: false, reason: quota ? 'quota' : 'unavailable' };
  }
}

export function loadUi(storage) {
  try {
    const v = JSON.parse(storage.getItem(KEYS.ui) || '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

export function saveUi(storage, ui) {
  try {
    storage.setItem(KEYS.ui, JSON.stringify(ui));
    return true;
  } catch {
    return false;
  }
}

export const backupKey = (schema) => `${PREFIX}backup-schema-${schema}`;

/**
 * Nach dem Laden (R-05): migrierte Rohdaten sichern (Fehler ignorieren), dann den migrierten bzw. bereinigten
 * Zustand einmal speichern, damit die Meldung «bereinigt» nicht bei jedem Start erscheint. → true, wenn gespeichert.
 */
export function persistAfterLoad(storage, loaded) {
  if (loaded.status !== 'ok' || (!loaded.migratedFrom && !(loaded.cleaned > 0))) return false;
  if (loaded.migratedFrom) {
    try {
      if (storage.getItem(backupKey(loaded.migratedFrom)) === null) storage.setItem(backupKey(loaded.migratedFrom), loaded.raw);
    } catch {
      /* kein Platz: Migration trotzdem speichern */
    }
  }
  return saveState(storage, loaded.state).ok;
}

/** Löscht alle Schlüssel mit Präfix «wochentisch:». */
export function resetAll(storage) {
  const keys = typeof storage.keys === 'function' ? storage.keys() : Object.values(KEYS);
  for (const k of keys) {
    if (!k.startsWith(PREFIX)) continue;
    try {
      storage.removeItem(k);
    } catch {
      /* ignorieren */
    }
  }
}
