import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../../js/planweek.js';

const MON_M = { day: 0, meal: 'M' };
const FRI_A = { day: 4, meal: 'A' };
const SUN_A = { day: 6, meal: 'A' };
const short = (list) => list.map((m) => `${m.date.slice(5)}${m.meal}`);

test('Wochentag und Tagesnummer', () => {
  assert.equal(P.weekdayIndex('2026-12-07'), 0);
  assert.equal(P.weekdayIndex('2026-12-13'), 6);
  assert.equal(P.addDaysIso('2026-12-28', 7), '2027-01-04');
  assert.equal(P.addDaysIso('2024-02-28', 1), '2024-02-29');
});

test('periodStart Montag Mittag (Standard)', () => {
  assert.equal(P.periodStart('2026-12-09', MON_M), '2026-12-07');
  assert.equal(P.periodStart('2026-12-07', MON_M, 'M'), '2026-12-07');
  assert.equal(P.periodStart('2026-12-13', MON_M, 'A'), '2026-12-07');
  assert.equal(P.periodStart('2026-12-14', MON_M), '2026-12-14');
  assert.equal(P.periodStart(new Date(2026, 11, 9, 10), MON_M), '2026-12-07');
});

test('periodStart Freitag Abend: Freitag Mittag gehört zur alten Woche', () => {
  assert.equal(P.periodStart('2026-12-11', FRI_A, 'M'), '2026-12-04');
  assert.equal(P.periodStart('2026-12-11', FRI_A, 'A'), '2026-12-11');
  assert.equal(P.periodStart('2026-12-09', FRI_A, 'M'), '2026-12-04');
  assert.equal(P.periodStart('2026-12-18', FRI_A, 'M'), '2026-12-11');
});

test('periodStart Sonntag Abend und currentPeriodStart nach Uhrzeit', () => {
  assert.equal(P.periodStart('2026-12-13', SUN_A, 'M'), '2026-12-06');
  assert.equal(P.periodStart('2026-12-13', SUN_A, 'A'), '2026-12-13');
  assert.equal(P.periodStart('2026-12-07', SUN_A, 'M'), '2026-12-06');
  assert.equal(P.currentPeriodStart(new Date(2026, 11, 13, 10), SUN_A), '2026-12-06');
  assert.equal(P.currentPeriodStart(new Date(2026, 11, 13, 18), SUN_A), '2026-12-13');
  assert.equal(P.currentPeriodStart(new Date(2026, 11, 9, 10), MON_M), '2026-12-07');
});

test('periodMeals: 14 Mahlzeiten ab Beginn', () => {
  const a = P.periodMeals('2026-12-07', MON_M);
  assert.equal(a.length, 14);
  assert.deepEqual(short(a).slice(0, 3), ['12-07M', '12-07A', '12-08M']);
  assert.deepEqual(short(a).slice(-1), ['12-13A']);
  const f = P.periodMeals('2026-12-11', FRI_A);
  assert.deepEqual(short(f).slice(0, 3), ['12-11A', '12-12M', '12-12A']);
  assert.deepEqual(short(f).slice(-1), ['12-18M']);
  assert.equal(P.periodDays('2026-12-11', FRI_A).length, 8);
  assert.equal(P.periodDays('2026-12-07', MON_M).length, 7);
});

test('Sommerzeitwechsel: Fenster bleibt 14 Mahlzeiten, Daten lückenlos', () => {
  // 28.3.2027 und 31.10.2027 sind Umstellungstage
  for (const [start, ws] of [['2027-03-22', MON_M], ['2027-03-26', FRI_A], ['2027-10-31', SUN_A], ['2027-10-25', MON_M]]) {
    const m = P.periodMeals(start, ws);
    assert.equal(m.length, 14);
    for (let i = 1; i < 14; i++) assert.equal(P.mealOrdinal(m[i].date, m[i].meal) - P.mealOrdinal(m[i - 1].date, m[i - 1].meal), 1);
    assert.equal(P.addPeriods(start, 1), P.addDaysIso(start, 7));
  }
  assert.equal(P.periodStart(new Date(2027, 2, 28, 3, 30), MON_M), '2027-03-22');
  assert.equal(P.periodStart(new Date(2027, 2, 29, 0, 30), MON_M), '2027-03-29');
});

test('periodLabel und periodShort', () => {
  assert.equal(P.periodLabel('2026-12-07', MON_M), 'KW 50 · 7.–13. Dez. 2026');
  assert.equal(P.periodLabel('2026-12-14', MON_M), 'KW 51 · 14.–20. Dez. 2026');
  assert.equal(P.periodLabel('2026-12-28', MON_M), 'KW 53 · 28. Dez.–3. Jan. 2027');
  assert.equal(P.periodLabel('2026-12-04', FRI_A), 'KW 50 · 4.–11. Dez. 2026');
  assert.equal(P.periodLabel('2026-12-11', FRI_A), 'KW 51 · 11.–18. Dez. 2026');
  assert.equal(P.periodLabel('2026-11-27', FRI_A), 'KW 49 · 27. Nov.–4. Dez. 2026');
  assert.equal(P.periodLabel('2026-12-25', FRI_A), 'KW 53 · 25. Dez.–1. Jan. 2027');
  assert.equal(P.periodLabel('2027-01-01', FRI_A), 'KW 1 · 1.–8. Jan. 2027');
  assert.deepEqual(P.periodWeek('2026-12-25', FRI_A), { week: 53, year: 2026 });
  assert.deepEqual(P.periodWeek('2027-01-01', FRI_A), { week: 1, year: 2027 });
  assert.equal(P.periodShort('2026-12-06', SUN_A), 'KW 50');
  assert.equal(P.weekStartSpan(MON_M), 'Mo Mittag – So Abend');
  assert.equal(P.weekStartSpan({ day: 4, meal: 'M' }), 'Fr Mittag – Do Abend');
  assert.equal(P.weekStartSpan(FRI_A), 'Fr Abend – Fr Mittag');
  assert.equal(P.weekStartSpan({ day: 0, meal: 'A' }), 'Mo Abend – Mo Mittag');
  assert.equal(P.periodSpan('2026-12-04', FRI_A), 'KW 50 · Fr 4. Dez. Abend – Fr 11. Dez. Mittag');
  assert.equal(P.weekStartLabel(FRI_A), 'Freitag Abend');
  assert.equal(P.mealName('2026-12-18', 'M'), 'Freitag Mittag');
});

test('gridCells: Spalten ab Wochentag des Beginns, Bijektion', () => {
  const g = P.gridCells('2026-12-11', FRI_A);
  assert.equal(g.length, 14);
  assert.equal(new Set(g.map((c) => c.col + c.meal)).size, 14);
  assert.deepEqual(P.columnWeekdays(FRI_A), [4, 5, 6, 0, 1, 2, 3]);
  assert.deepEqual(P.cellToMeal(0, 'A', '2026-12-11', FRI_A), { index: 0, date: '2026-12-11', meal: 'A' });
  assert.deepEqual(P.cellToMeal(0, 'M', '2026-12-11', FRI_A), { index: 13, date: '2026-12-18', meal: 'M' });
  assert.equal(g.find((c) => c.index === 13).wrapped, true);
  assert.deepEqual(P.cellToMeal(3, 'M', '2026-12-07', MON_M), { index: 6, date: '2026-12-10', meal: 'M' });
  assert.equal(P.gridCells('2026-12-07', MON_M).some((c) => c.wrapped), false);
});

test('isValidWeekStart', () => {
  assert.equal(P.isValidWeekStart(FRI_A), true);
  assert.equal(P.isValidWeekStart({ day: 7, meal: 'M' }), false);
  assert.equal(P.isValidWeekStart({ day: 1, meal: 'X' }), false);
  assert.equal(P.isValidWeekStart(null), false);
});

test('alle 14 Wochenbeginne: Bijektion, lückenlos, Bezeichnung um den Jahreswechsel', () => {
  for (let day = 0; day < 7; day++) {
    for (const meal of ['M', 'A']) {
      const ws = { day, meal };
      let start = P.periodStart('2026-12-20', ws, meal);
      for (let w = 0; w < 4; w++) {
        const m = P.periodMeals(start, ws);
        assert.equal(new Set(m.map((x) => P.weekdayIndex(x.date) + x.meal)).size, 14);
        const next = P.addPeriods(start, 1);
        const n0 = P.periodMeals(next, ws)[0];
        assert.equal(P.mealOrdinal(n0.date, n0.meal) - P.mealOrdinal(m[13].date, m[13].meal), 1, 'lückenlos');
        assert.match(P.periodLabel(start, ws), /^KW \d{1,2} · \d{1,2}\./);
        start = next;
      }
    }
  }
});

// ---------- Iteration 2 (R-01, R-06, T-04, T-07) ----------
const ALL_WS = Array.from({ length: 14 }, (_, i) => ({ day: i >> 1, meal: i % 2 ? 'A' : 'M' }));

test('R-01 alignStart: gültiger Beginn bleibt, Altwert aus jedem anderen Wochenbeginn wird ausgerichtet (14 × 14)', () => {
  for (const ws of ALL_WS) {
    const cur = P.currentPeriodStart(new Date('2026-12-09T10:00:00'), ws);
    for (let k = -60; k <= 60; k++) {
      const start = P.addPeriods(cur, k);
      assert.equal(P.alignStart(start, ws), start, 'idempotent ' + JSON.stringify(ws));
    }
    for (const old of ALL_WS) {
      const oldStart = P.currentPeriodStart(new Date('2026-12-09T10:00:00'), old);
      const a = P.alignStart(oldStart, ws);
      assert.equal(P.weekdayIndex(a), ws.day, `${JSON.stringify(old)} → ${JSON.stringify(ws)}`);
      assert.equal(P.alignStart(a, ws), a);
      // Die Planwoche enthält die Mahlzeit des Wochenbeginns am alten Datum
      assert.ok(P.periodMeals(a, ws).some((m) => m.date === oldStart && m.meal === ws.meal));
    }
  }
  assert.equal(P.alignStart('2026-12-07', FRI_A), '2026-12-04'); // Montag bei Fr Abend → vorangehender Freitag
  assert.equal(P.alignStart('2026-12-11', FRI_A), '2026-12-11');
});

test('R-06 periodsBetween: ganze Planwochen', () => {
  assert.equal(P.periodsBetween('2026-12-07', '2026-12-07'), 0);
  assert.equal(P.periodsBetween('2026-12-07', '2026-12-21'), 2);
  assert.equal(P.periodsBetween('2026-12-21', '2026-12-07'), -2);
  assert.equal(P.periodsBetween('2026-12-28', '2027-03-29'), 13);
  assert.equal(P.periodsBetween('2026-03-23', '2026-11-02'), 32); // über Sommerzeit hinweg
});

test('T-04/T-07 Bereich ohne Jahr, ausgeschriebene Mahlzeit, Spaltendaten', () => {
  assert.equal(P.periodRangeShort('2026-12-04', FRI_A), '4.–11. Dez.');
  assert.equal(P.periodRangeShort('2026-12-28', MON_M), '28. Dez.–3. Jan.');
  assert.equal(P.mealLongDate('2026-12-07', 'M'), 'Montag 7. Dez. Mittag');
  assert.equal(P.mealLongDate('2026-12-04', 'A'), 'Freitag 4. Dez. Abend');
  assert.equal(P.datesLabel(['2026-12-04', '2026-12-11']), '4. + 11. Dez.');
  assert.equal(P.datesLabel(['2026-12-28', '2027-01-04']), '28. Dez. + 4. Jan.');
  assert.equal(P.dateLabel('2027-01-01'), '1. Jan.');
});

// visuelle-hilfen.md § 3.1/3.2 (Iteration 4): Einkauf für die nächste Woche
test('Einkauf: Vorgabe aus Wochenbeginn, Automatisch-Regel, Sonntag → Samstag, eigene Wahl', () => {
  assert.equal(P.shoppingOf({ weekStart: MON_M }), 'off');
  assert.equal(P.shoppingOf({ weekStart: FRI_A }), 'auto');
  assert.equal(P.shoppingOf({ weekStart: MON_M, shopping: 'auto' }), 'auto');
  assert.deepEqual(P.autoShopping(FRI_A), { day: 4, part: 'N' }); // Fr Abend → Fr Nachmittag
  assert.deepEqual(P.autoShopping({ day: 2, meal: 'M' }), { day: 1, part: 'N' }); // Mi Mittag → Di Nachmittag
  assert.deepEqual(P.autoShopping(MON_M), { day: 5, part: 'N' }); // Vortag Sonntag → Samstag
  assert.deepEqual(P.autoShopping(SUN_A), { day: 5, part: 'N' }); // Sonntag → Samstag
  const t = P.shoppingTime('2026-12-11', { weekStart: FRI_A });
  assert.deepEqual(t, { date: '2026-12-11', day: 4, part: 'N', hour: 14 });
  assert.equal(P.shoppingLabel(t), 'Freitag Nachmittag');
  assert.equal(P.shoppingLabel(t, true), 'Fr Nachmittag');
  // Fr Abend als eigene Wahl am Beginntag liegt nicht vor dem Beginn (18 Uhr) → eine Woche früher
  assert.equal(P.shoppingTime('2026-12-11', { weekStart: FRI_A, shopping: { day: 4, part: 'A' } }).date, '2026-12-04');
  assert.equal(P.shoppingTime('2026-12-11', { weekStart: FRI_A, shopping: { day: 3, part: 'A' } }).date, '2026-12-10');
  assert.equal(P.shoppingTime('2026-12-11', { weekStart: FRI_A, shopping: 'off' }), null);
  assert.equal(P.shoppingSlot({ weekStart: MON_M }), null);
  for (const v of ['auto', 'off', { day: 0, part: 'V' }]) assert.ok(P.isValidShopping(v));
  for (const v of ['x', { day: 7, part: 'N' }, { day: 1, part: 'M' }, { day: 1, part: 'N', x: 1 }, null]) assert.ok(!P.isValidShopping(v));
});
