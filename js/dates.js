// Datumshilfen: immer lokale Zeit, Wochen beginnen am Montag.
// Eigene Monatskürzel statt toLocaleDateString, damit Node und Safari gleich formatieren.

export const pad = (n) => String(n).padStart(2, '0');

export const MONTHS = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];
export const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

export function isoDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 'YYYY-MM-DD' → lokales Datum 00:00 (ohne Prüfung; vorher isValidIsoDate verwenden). */
export function parseIso(s) {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Gültiges Kalenderdatum im Format YYYY-MM-DD (D-01). */
export function isValidIsoDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = parseIso(s);
  return !Number.isNaN(d.getTime()) && isoDate(d) === s;
}

/** Gültiger Wochenschlüssel: gültiges Datum und Montag. */
export function isWeekKey(s) {
  return isValidIsoDate(s) && parseIso(s).getDay() === 1;
}

export function mondayOf(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const wd = (x.getDay() + 6) % 7; // Montag = 0
  x.setDate(x.getDate() - wd);
  return x;
}

export function addDays(d, n) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** ISO-Wochenschlüssel um n Wochen verschieben. */
export function addWeeks(iso, n) {
  return isoDate(addDays(parseIso(iso), 7 * n));
}

function thursday(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  return t;
}

/** ISO-Kalenderwoche */
export function isoWeek(d) {
  const t = thursday(d);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 86400000 + 1) / 7);
}

/** Jahr der ISO-Kalenderwoche (D-02), z. B. 31.12.2029 → 2030. */
export function isoWeekYear(d) {
  return thursday(d).getUTCFullYear();
}

/** «KW 50 · 7.–13. Dez. 2026» (Bindestrich: Halbgeviertstrich). */
export function weekLabel(monday) {
  const sun = addDays(monday, 6);
  let a = `${monday.getDate()}.`;
  if (monday.getMonth() !== sun.getMonth()) a += ` ${MONTHS[monday.getMonth()]}`;
  return `KW ${isoWeek(monday)} · ${a}–${sun.getDate()}. ${MONTHS[sun.getMonth()]} ${sun.getFullYear()}`;
}

/** Teile der Wochenbezeichnung: { kw: 'KW 50', range: '7.–13. Dez. 2026' } */
export function weekLabelParts(monday) {
  const [kw, range] = weekLabel(monday).split(' · ');
  return { kw, range };
}

/** «KW 50» */
export function weekShort(monday) {
  return `KW ${isoWeek(monday)}`;
}

/** «7. Dez.» */
export function dayLabel(d) {
  return `${d.getDate()}. ${MONTHS[d.getMonth()]}`;
}

/** «Montag 7. Dez.» (D-03) */
export function dayTitle(d) {
  return `${WEEKDAYS[(d.getDay() + 6) % 7]} ${dayLabel(d)}`;
}

/** «9. Dez. 2026» */
export function longDate(d) {
  return `${dayLabel(d)} ${d.getFullYear()}`;
}
