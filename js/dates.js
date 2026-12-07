// Datumsformat und -prüfung (R-10: eine Datumsschicht). Wochentage, Mahlzeiten und ISO-Woche liefert planweek.js (UTC).
// Eigene Monatskürzel statt toLocaleDateString, damit Node und Safari gleich formatieren.

export const pad = (n) => String(n).padStart(2, '0');

export const MONTHS = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];

/** Lokales Datum → 'YYYY-MM-DD' (z. B. «heute» auf dem Gerät). */
export function isoDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 'YYYY-MM-DD' → lokales Datum 00:00 (ohne Prüfung; vorher isValidIsoDate verwenden). */
export function parseIso(s) {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Gültiges Kalenderdatum im Format YYYY-MM-DD (D-01), unabhängig von der Zeitzone (UTC). */
export function isValidIsoDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

/** Gültiger Wochenschlüssel aus Schema 1: gültiges Datum und Montag. */
export function isWeekKey(s) {
  if (!isValidIsoDate(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 1;
}

/** «9. Dez. 2026» */
export function longDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d}. ${MONTHS[m - 1]} ${y}`;
}
