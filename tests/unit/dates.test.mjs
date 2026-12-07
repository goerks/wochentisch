import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../../js/dates.js';

test('isoDate und parseIso (lokale Zeit)', () => {
  assert.equal(D.isoDate(new Date(2026, 11, 9, 23, 30)), '2026-12-09');
  assert.equal(D.isoDate(D.parseIso('2027-03-28')), '2027-03-28'); // Sommerzeit-Umstellung
  assert.equal(D.parseIso('2026-12-07').getDay(), 1);
});

test('isValidIsoDate und isWeekKey (D-01), unabhängig von der Zeitzone', () => {
  assert.equal(D.isValidIsoDate('2026-12-07'), true);
  assert.equal(D.isValidIsoDate('2024-02-29'), true);
  assert.equal(D.isValidIsoDate('2026-13-99'), false);
  assert.equal(D.isValidIsoDate('2026-02-30'), false);
  assert.equal(D.isValidIsoDate('2026-02-29'), false);
  assert.equal(D.isValidIsoDate('26-12-07'), false);
  assert.equal(D.isValidIsoDate(20261207), false);
  assert.equal(D.isWeekKey('2026-12-07'), true);
  assert.equal(D.isWeekKey('2026-12-08'), false);
  assert.equal(D.isWeekKey('2026-13-99'), false);
});

test('longDate und Monatskürzel', () => {
  assert.equal(D.longDate('2026-12-09'), '9. Dez. 2026');
  assert.equal(D.longDate('2027-03-01'), '1. März 2027');
  assert.equal(D.longDate('2027-06-01'), '1. Juni 2027');
  assert.equal(D.longDate('2027-09-01'), '1. Sept. 2027');
});
