import test from 'node:test';
import assert from 'node:assert/strict';
import { buildIcs, escapeText, fold, icsFileName } from '../../js/ics.js';
import { parseIcal, unescapeText } from './ical-parse.mjs';
import { periodMeals } from '../../js/planweek.js';

/** Planwoche (Beginn Montag Mittag) aus Feldern '0M' … → Liste für buildIcs */
const W = (start, slots) => periodMeals(start, { day: 0, meal: 'M' }).map((m, i) => ({ ...m, names: slots[`${Math.floor(i / 2)}${m.meal}`] || [] }));

const S = { lunch: '12:00', dinner: '18:30', duration: 45, calName: 'Wochentisch' };
const NOW = new Date('2026-12-09T09:00:00Z');
const F7 = { '0M': ['Spaghetti Bolognese', 'Gemischter Salat'], '0A': ['Brot & Käse'], '4A': ['Pizza'] };

test('F7 Schritt 1 wörtlich', () => {
  const { text, count } = buildIcs(W('2026-12-07', F7), S, NOW);
  assert.equal(count, 3);
  assert.equal((text.match(/BEGIN:VEVENT/g) || []).length, 3);
  for (const s of [
    'UID:20261207-M@wochentisch',
    'DTSTART;TZID=Europe/Zurich:20261207T120000',
    'DTEND;TZID=Europe/Zurich:20261207T124500',
    'SUMMARY:Mittag: Spaghetti Bolognese\\, Gemischter Salat',
    'UID:20261207-A@wochentisch',
    'DTSTART;TZID=Europe/Zurich:20261207T183000',
    'UID:20261211-A@wochentisch',
    'X-WR-CALNAME:Wochentisch',
    'BEGIN:VTIMEZONE',
    'TZID:Europe/Zurich',
    'TRANSP:TRANSPARENT',
    'SEQUENCE:',
    'LAST-MODIFIED:20261209T090000Z',
  ]) assert.ok(text.includes(s), s);
  const p = parseIcal(text);
  assert.deepEqual(p.errors, []);
  assert.ok(text.split('\r\n').slice(0, -1).every((l) => Buffer.byteLength(l) <= 75));
  assert.ok(!/[^\r]\n/.test(text));
});

test('F7 Schritt 3: andere Zeiten, gleiche UIDs, Kalendername escaped', () => {
  const a = buildIcs(W('2026-12-07', F7), S, NOW).text;
  const b = buildIcs(W('2026-12-07', F7), { lunch: '11:45', dinner: '19:00', duration: 60, calName: 'Familie; Essen' }, NOW).text;
  const uids = (t) => t.match(/UID:.*/g);
  assert.deepEqual(uids(a), uids(b));
  assert.ok(b.includes('DTSTART;TZID=Europe/Zurich:20261207T114500'));
  assert.ok(b.includes('DTEND;TZID=Europe/Zurich:20261207T124500'));
  assert.ok(b.includes('DTSTART;TZID=Europe/Zurich:20261207T190000'));
  assert.ok(b.includes('DTEND;TZID=Europe/Zurich:20261207T200000'));
  assert.ok(b.includes('X-WR-CALNAME:Familie\\; Essen'));
});

test('leere Woche → 0 VEVENT', () => {
  const { text, count } = buildIcs(W('2026-12-14', {}), S, NOW);
  assert.equal(count, 0);
  assert.ok(!text.includes('VEVENT'));
  assert.deepEqual(parseIcal(text).errors, []);
});

test('ungültige Werte → RangeError (I-01)', () => {
  assert.throws(() => buildIcs(W('2026-12-07', F7), { ...S, dinner: '25:00' }, NOW), RangeError);
  assert.throws(() => buildIcs(W('2026-12-07', F7), { ...S, lunch: 'oops' }, NOW), RangeError);
  assert.throws(() => buildIcs(W('2026-12-07', F7), { ...S, duration: 45.7 }, NOW), RangeError);
  assert.throws(() => buildIcs(W('2026-12-07', F7), { ...S, duration: 241 }, NOW), RangeError);
  assert.throws(() => buildIcs([{ date: '2026-13-99', meal: 'M', names: ['x'] }], S, NOW), RangeError);
});

test('Planwoche ab Freitag Abend: UIDs pro Datum', () => {
  const ws = { day: 4, meal: 'A' };
  const meals = periodMeals('2026-12-11', ws).map((m) => ({ ...m, names: m.index === 0 || m.index === 13 ? ['Pizza'] : [] }));
  const { text, count } = buildIcs(meals, S, NOW);
  assert.equal(count, 2);
  assert.ok(text.includes('UID:20261211-A@wochentisch'));
  assert.ok(text.includes('UID:20261218-M@wochentisch'));
});

test('DST-Tage und Mitternacht unabhängig von TZ (I-02)', () => {
  // 28.3.2027 (Umstellung auf Sommerzeit) ist ein Sonntag → Woche ab 22.3.
  const t1 = buildIcs(W('2027-03-22', { '6M': ['A'] }), { ...S, lunch: '01:30', duration: 60 }, NOW).text;
  assert.ok(t1.includes('DTSTART;TZID=Europe/Zurich:20270328T013000'));
  assert.ok(t1.includes('DTEND;TZID=Europe/Zurich:20270328T023000'));
  // 31.10.2027 (Winterzeit), Woche ab 25.10.
  const t2 = buildIcs(W('2027-10-25', { '6A': ['B'] }), { ...S, dinner: '23:30', duration: 45 }, NOW).text;
  assert.ok(t2.includes('DTSTART;TZID=Europe/Zurich:20271031T233000'));
  assert.ok(t2.includes('DTEND;TZID=Europe/Zurich:20271101T001500'));
  assert.ok(t2.includes('UID:20271031-A@wochentisch'));
});

test('Escape und Faltung mit Emoji und Umlauten (Rundreise)', () => {
  assert.equal(escapeText('a\\b;c,d\ne'), 'a\\\\b\\;c\\,d\\ne');
  const long = 'Mittag: ' + 'Älplermagronen mit Apfelmus 🍎, '.repeat(6) + 'Ende';
  const { text } = buildIcs(W('2026-12-07', { '0M': [long.slice(8)] }), S, NOW);
  const p = parseIcal(text);
  assert.deepEqual(p.errors, []);
  assert.equal(unescapeText(p.events[0].SUMMARY), long);
  const f = fold('X'.repeat(200));
  assert.ok(f.split('\r\n').every((l) => Buffer.byteLength(l) <= 75));
  assert.equal(f.replace(/\r\n /g, ''), 'X'.repeat(200));
  const e = fold('SUMMARY:' + '😀'.repeat(40));
  assert.ok(e.split('\r\n').every((l) => Buffer.byteLength(l) <= 75));
  assert.equal(e.replace(/\r\n /g, ''), 'SUMMARY:' + '😀'.repeat(40));
});

test('icsFileName mit ISO-Wochenjahr (D-02)', () => {
  assert.equal(icsFileName('2026-12-07'), 'wochentisch-KW50-2026.ics');
  assert.equal(icsFileName('2026-12-28'), 'wochentisch-KW53-2026.ics');
  assert.equal(icsFileName('2029-12-31'), 'wochentisch-KW1-2030.ics');
  assert.equal(icsFileName('2026-12-25', { day: 4, meal: 'A' }), 'wochentisch-KW53-2026.ics');
  assert.equal(icsFileName('2027-01-01', { day: 4, meal: 'A' }), 'wochentisch-KW1-2027.ics');
});

test('Sonderzeichen und XSS-Name werden nur escaped', () => {
  const { text } = buildIcs(W('2026-12-07', { '0M': ['<img src=x onerror=alert(1)>'] }), S, NOW);
  assert.ok(text.includes('SUMMARY:Mittag: <img src=x onerror=alert(1)>'));
});
