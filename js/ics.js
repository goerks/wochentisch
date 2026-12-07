// iCalendar-Export (RFC 5545) für eine Woche.
import { addDays, pad, parseIso } from './dates.js';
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

export const escapeText = (s) =>
  String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, (m) => '\\' + m);

/** Faltet Zeilen auf höchstens 75 Bytes (UTF-8), ohne Zeichen zu zerschneiden. */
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

const stamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const utcStamp = (d) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

/**
 * weekStart: 'YYYY-MM-DD' (Montag)
 * slots: { '0M': ['Name', …], … } – bereits aufgelöste Namen
 * settings: { lunch: 'HH:MM', dinner: 'HH:MM', duration: Minuten, calName }
 */
export function buildIcs(weekStart, slots, settings, now = new Date()) {
  const monday = parseIso(weekStart);
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wochentisch//Wochenplan//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  L.push(fold('X-WR-CALNAME:' + escapeText(settings.calName || 'Wochentisch')));
  L.push('X-WR-TIMEZONE:Europe/Zurich', ...TZ);
  let count = 0;
  for (let d = 0; d < 7; d++) {
    for (const meal of MEALS) {
      const names = slots[d + meal.key] || [];
      if (!names.length) continue;
      const [hh, mm] = (meal.key === 'M' ? settings.lunch : settings.dinner).split(':').map(Number);
      const day = addDays(monday, d);
      const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hh, mm);
      const end = new Date(start.getTime() + (settings.duration || 45) * 60000);
      L.push(
        'BEGIN:VEVENT',
        `UID:${stamp(start).slice(0, 8)}-${meal.key}@wochentisch`,
        'DTSTAMP:' + utcStamp(now),
        'DTSTART;TZID=Europe/Zurich:' + stamp(start),
        'DTEND;TZID=Europe/Zurich:' + stamp(end),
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
