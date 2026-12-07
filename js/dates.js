// Datumshilfen: immer lokale Zeit, Wochen beginnen am Montag.

export const pad = (n) => String(n).padStart(2, '0');

export function isoDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseIso(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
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

/** ISO-Kalenderwoche */
export function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 86400000 + 1) / 7);
}

const MONTHS = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];

export function weekLabel(monday) {
  const sun = addDays(monday, 6);
  const a = `${monday.getDate()}.${monday.getMonth() === sun.getMonth() ? '' : ' ' + MONTHS[monday.getMonth()]}`;
  return `KW ${isoWeek(monday)} · ${a}–${sun.getDate()}. ${MONTHS[sun.getMonth()]} ${sun.getFullYear()}`;
}

export function dayLabel(d) {
  return `${d.getDate()}. ${MONTHS[d.getMonth()]}`;
}
