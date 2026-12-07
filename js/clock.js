// Heutiges Datum. Nur auf localhost darf ?today=YYYY-MM-DD die Uhr für manuelle Tests setzen.
import { isValidIsoDate, parseIso } from './dates.js';

export function today() {
  try {
    const host = globalThis.location?.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      const t = new URLSearchParams(globalThis.location.search).get('today');
      if (t && isValidIsoDate(t)) {
        const d = parseIso(t);
        d.setHours(12);
        return d;
      }
    }
  } catch {
    /* ohne location (Node) */
  }
  return new Date();
}
