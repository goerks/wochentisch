// iCalendar-Export (RFC 5545) für eine Woche.
// Zeiten werden rein arithmetisch berechnet (I-02): unabhängig von der Zeitzone des Geräts.
import { isoWeek, isoWeekYear, isValidIsoDate, pad, parseIso } from './dates.js';
import { MEALS } from './layout.js';

const TZ = [
  'BEGIN:VTIMEZONE',
  'TZID:Europe/Zurich',
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:+0100',
  'TZOFFSETTO:+0200',
  'TZNAME:CEST',
  'DTSTART:19700329T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:+0200',
  'TZOFFSETTO:+0100',
  'TZNAME:CET',
  'DTSTART:19701025T030000',
  'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
  'END:STANDARD',
  'END:VTIMEZONE',
];

export const ICS_MIME = 'text/calendar;charset=utf-8';
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const EPOCH_2026 = Date.UTC(2026, 0, 1);

export const escapeText = (s) =>
  String(s)
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/[,;]/g, (m) => '\\' + m);

/** Faltet Zeilen auf höchstens 75 Oktette (UTF-8), ohne Zeichen zu zerschneiden. */
export function fold(line) {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out = [];
  let cur = '';
  let len = 0;
  let limit = 75;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (len + b > limit) {
      out.push(cur);
      cur = '';
      len = 0;
      limit = 74; // Folgezeilen beginnen mit einem Leerzeichen
    }
    cur += ch;
    len += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

const utcStamp = (d) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

/** Lokale Zürcher Wandzeit aus Datum (y, m0, d) plus Minuten, Tagesübertrag über Date.UTC. */
function wallStamp(y, m0, d, minutes) {
  const t = new Date(Date.UTC(y, m0, d, 0, minutes));
  return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}T${pad(t.getUTCHours())}${pad(t.getUTCMinutes())}00`;
}

export function validTime(v) {
  return typeof v === 'string' && TIME_RE.test(v);
}

export function validDuration(v) {
  return Number.isInteger(v) && v >= 5 && v <= 240;
}

/** Dateiname mit ISO-Wochenjahr (D-02): wochentisch-KW50-2026.ics */
export function icsFileName(weekIso) {
  const d = parseIso(weekIso);
  return `wochentisch-KW${isoWeek(d)}-${isoWeekYear(d)}.ics`;
}

/**
 * weekIso: 'YYYY-MM-DD' (Montag)
 * slotNames: { '0M': ['Name', …], … } – bereits aufgelöste Namen in Feldreihenfolge
 * settings: { lunch: 'HH:MM', dinner: 'HH:MM', duration: Minuten, calName }
 * → { text, count }; wirft RangeError bei ungültigen Werten (I-01).
 */
export function buildIcs(weekIso, slotNames, settings, now = new Date()) {
  if (!isValidIsoDate(weekIso)) throw new RangeError('Ungültige Woche');
  if (!validTime(settings.lunch) || !validTime(settings.dinner)) throw new RangeError('Ungültige Uhrzeit');
  if (!validDuration(settings.duration)) throw new RangeError('Ungültige Dauer');
  const [y, m, d0] = weekIso.split('-').map(Number);
  const stamp = utcStamp(now);
  const sequence = Math.max(0, Math.floor((now.getTime() - EPOCH_2026) / 60000));
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wochentisch//Wochenplan//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  L.push(fold('X-WR-CALNAME:' + escapeText(settings.calName || 'Wochentisch')));
  L.push('X-WR-TIMEZONE:Europe/Zurich', ...TZ);
  let count = 0;
  for (let day = 0; day < 7; day++) {
    for (const meal of MEALS) {
      const names = (slotNames && slotNames[day + meal.key]) || [];
      if (!names.length) continue;
      const [hh, mm] = (meal.key === 'M' ? settings.lunch : settings.dinner).split(':').map(Number);
      const startMin = hh * 60 + mm;
      const start = wallStamp(y, m - 1, d0 + day, startMin);
      const end = wallStamp(y, m - 1, d0 + day, startMin + settings.duration);
      L.push(
        'BEGIN:VEVENT',
        `UID:${start.slice(0, 8)}-${meal.key}@wochentisch`,
        'DTSTAMP:' + stamp,
        'LAST-MODIFIED:' + stamp,
        'SEQUENCE:' + sequence,
        'DTSTART;TZID=Europe/Zurich:' + start,
        'DTEND;TZID=Europe/Zurich:' + end,
        fold('SUMMARY:' + escapeText(`${meal.label}: ${names.join(', ')}`)),
        'TRANSP:TRANSPARENT',
        'END:VEVENT',
      );
      count++;
    }
  }
  L.push('END:VCALENDAR');
  return { text: L.join('\r\n') + '\r\n', count };
}
