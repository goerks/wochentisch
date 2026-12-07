import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../../js/dates.js';

test('KW 50/2026 und Wochenlabel', () => {
  const mon = D.parseIso('2026-12-07');
  assert.equal(D.isoWeek(mon), 50);
  assert.equal(D.weekLabel(mon), 'KW 50 · 7.–13. Dez. 2026');
  assert.deepEqual(D.weekLabelParts(mon), { kw: 'KW 50', range: '7.–13. Dez. 2026' });
  assert.equal(D.weekLabel(D.parseIso('2026-12-14')), 'KW 51 · 14.–20. Dez. 2026');
});

test('KW 53 über den Jahreswechsel', () => {
  const mon = D.parseIso('2026-12-28');
  assert.equal(D.isoWeek(mon), 53);
  assert.equal(D.weekLabel(mon), 'KW 53 · 28. Dez.–3. Jan. 2027');
  assert.equal(D.isoWeekYear(mon), 2026);
});

test('isoWeekYear: 31.12.2029 gehört zu KW 1/2030', () => {
  const d = D.parseIso('2029-12-31');
  assert.equal(D.isoWeek(d), 1);
  assert.equal(D.isoWeekYear(d), 2030);
  assert.equal(D.isoWeekYear(D.parseIso('2027-01-01')), 2026);
});

test('mondayOf, addDays, addWeeks', () => {
  assert.equal(D.isoDate(D.mondayOf(new Date(2026, 11, 9, 10))), '2026-12-07');
  assert.equal(D.isoDate(D.mondayOf(new Date(2026, 11, 13, 23))), '2026-12-07');
  assert.equal(D.addWeeks('2026-12-07', 1), '2026-12-14');
  assert.equal(D.addWeeks('2026-12-28', 1), '2027-01-04');
  assert.equal(D.addWeeks('2027-03-22', 1), '2027-03-29'); // über Sommerzeit
  assert.equal(D.addWeeks('2026-12-07', -52), '2025-12-08');
});

test('isValidIsoDate und isWeekKey (D-01)', () => {
  assert.equal(D.isValidIsoDate('2026-12-07'), true);
  assert.equal(D.isValidIsoDate('2026-13-99'), false);
  assert.equal(D.isValidIsoDate('2026-02-30'), false);
  assert.equal(D.isValidIsoDate('26-12-07'), false);
  assert.equal(D.isValidIsoDate(20261207), false);
  assert.equal(D.isWeekKey('2026-12-07'), true);
  assert.equal(D.isWeekKey('2026-12-08'), false);
  assert.equal(D.isWeekKey('2026-13-99'), false);
});

test('dayLabel, dayTitle, Monatskürzel', () => {
  assert.equal(D.dayLabel(D.parseIso('2026-12-07')), '7. Dez.');
  assert.equal(D.dayTitle(D.parseIso('2026-12-07')), 'Montag 7. Dez.');
  assert.equal(D.dayTitle(D.parseIso('2026-12-13')), 'Sonntag 13. Dez.');
  assert.equal(D.dayLabel(D.parseIso('2027-03-01')), '1. März');
  assert.equal(D.dayLabel(D.parseIso('2027-06-01')), '1. Juni');
  assert.equal(D.dayLabel(D.parseIso('2027-09-01')), '1. Sept.');
  assert.equal(D.longDate(D.parseIso('2026-12-09')), '9. Dez. 2026');
});
