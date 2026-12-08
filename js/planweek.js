// Planwoche mit einstellbarem Beginn (Wochenumbruch). Rein, ohne DOM.
//
// Mahlzeiten werden pro Kalenderdatum gespeichert. Eine Planwoche ist ein Fenster von 14 aufeinander-
// folgenden Mahlzeiten ab dem eingestellten Beginn { day: 0–6 (0 = Montag), meal: 'M' | 'A' }.
// Alle Datumsrechnungen laufen über Date.UTC und sind deshalb unabhängig von Zeitzone und Sommerzeit.
import { MONTHS, pad } from './dates.js';

export const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

export const DEFAULT_WEEK_START = Object.freeze({ day: 0, meal: 'M' });
export const PERIOD_LENGTH = 14;
export const MEAL_LABEL = { M: 'Mittag', A: 'Abend' };
export const WEEKDAYS_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
/** Ab dieser Stunde gilt beim Start das Abendessen als «aktuelle» Mahlzeit. */
export const EVENING_HOUR = 14;

const DAY_MS = 86400000;

export function isValidWeekStart(ws) {
  return !!ws && typeof ws === 'object' && Number.isInteger(ws.day) && ws.day >= 0 && ws.day <= 6 && (ws.meal === 'M' || ws.meal === 'A');
}

export function weekStartOf(settings) {
  return isValidWeekStart(settings?.weekStart) ? settings.weekStart : DEFAULT_WEEK_START;
}

const toIso = (d) => (typeof d === 'string' ? d : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);

/** Tagesnummer seit 1970-01-01 (UTC-Arithmetik). */
export function dayNumber(iso) {
  const [y, m, d] = toIso(iso).split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
}

export function isoFromDayNumber(n) {
  const t = new Date(n * DAY_MS);
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

export function addDaysIso(iso, n) {
  return isoFromDayNumber(dayNumber(iso) + n);
}

/** Wochentag 0 = Montag … 6 = Sonntag */
export function weekdayIndex(iso) {
  return (((dayNumber(iso) + 3) % 7) + 7) % 7; // 1970-01-01 war ein Donnerstag
}

export const mealOrdinal = (iso, meal) => dayNumber(iso) * 2 + (meal === 'A' ? 1 : 0);
export const fromOrdinal = (n) => ({ date: isoFromDayNumber(Math.floor(n / 2)), meal: n % 2 ? 'A' : 'M' });

/**
 * Beginn (Datum der ersten Mahlzeit) der Planwoche, die die Mahlzeit (date, meal) enthält.
 * date: Date oder 'YYYY-MM-DD'.
 */
export function periodStart(date, setting = DEFAULT_WEEK_START, meal = 'M') {
  const ws = isValidWeekStart(setting) ? setting : DEFAULT_WEEK_START;
  const iso = toIso(date);
  const ord = mealOrdinal(iso, meal);
  const monday = dayNumber(iso) - weekdayIndex(iso);
  let start = monday * 2 + ws.day * 2 + (ws.meal === 'A' ? 1 : 0);
  if (start > ord) start -= PERIOD_LENGTH;
  return fromOrdinal(start).date;
}

/** Aktuelle Planwoche für einen Zeitpunkt (ab EVENING_HOUR zählt das Abendessen). */
export function currentPeriodStart(now, setting = DEFAULT_WEEK_START) {
  return periodStart(now, setting, now.getHours() >= EVENING_HOUR ? 'A' : 'M');
}

/**
 * Fensterbeginn auf die Einstellung ausrichten (R-01): Beginn der Planwoche, die an diesem Datum die
 * Mahlzeit des Wochenbeginns enthält. Ein gültiger Beginn bleibt unverändert (idempotent).
 */
export function alignStart(iso, setting = DEFAULT_WEEK_START) {
  const ws = weekStartOf({ weekStart: setting });
  return periodStart(iso, ws, ws.meal);
}

/** Ganze Planwochen zwischen zwei Fensterbeginnen (UTC), Grundlage für Zyklen (R-06). */
export function periodsBetween(aStart, bStart) {
  return Math.floor((dayNumber(bStart) - dayNumber(aStart)) / 7);
}


/** Die 14 Mahlzeiten der Planwoche: [{ index, date, meal }] */
export function periodMeals(startIso, setting = DEFAULT_WEEK_START) {
  const ws = weekStartOf({ weekStart: setting });
  const first = mealOrdinal(startIso, ws.meal);
  return Array.from({ length: PERIOD_LENGTH }, (_, i) => ({ index: i, ...fromOrdinal(first + i) }));
}

export function addPeriods(startIso, n) {
  return addDaysIso(startIso, 7 * n);
}

/** Tage der Planwoche in Reihenfolge, je mit den enthaltenen Mahlzeiten (7 oder 8 Tage). */
export function periodDays(startIso, setting = DEFAULT_WEEK_START) {
  const out = [];
  for (const m of periodMeals(startIso, setting)) {
    const last = out[out.length - 1];
    if (last && last.date === m.date) last.meals.push(m);
    else out.push({ date: m.date, weekday: weekdayIndex(m.date), meals: [m] });
  }
  return out;
}

/**
 * Raster 7 Spalten × 2 Zeilen (App iPad quer und Druck). Spalte 0 = Wochentag des Beginns.
 * Beginnt die Woche mit dem Abendessen, steht in Spalte 0 / Mittag das Mittagessen desselben
 * Wochentags der Folgewoche (letzte Mahlzeit der Planwoche).
 * → [{ col, row, meal, weekday, index, date, wrapped }]
 */
export function gridCells(startIso, setting = DEFAULT_WEEK_START) {
  const ws = weekStartOf({ weekStart: setting });
  return periodMeals(startIso, ws).map((m) => {
    const weekday = weekdayIndex(m.date);
    const col = (weekday - ws.day + 7) % 7;
    return { col, row: m.meal === 'M' ? 0 : 1, meal: m.meal, weekday, index: m.index, date: m.date, wrapped: dayNumber(m.date) - dayNumber(startIso) >= 7 };
  });
}

/** Wochentage der Rasterspalten (0 = Montag) */
export function columnWeekdays(setting = DEFAULT_WEEK_START) {
  const ws = weekStartOf({ weekStart: setting });
  return Array.from({ length: 7 }, (_, c) => (ws.day + c) % 7);
}

/** Rasterfeld (Spalte, Mahlzeit) → Mahlzeit der Planwoche { index, date, meal } */
export function cellToMeal(col, meal, startIso, setting = DEFAULT_WEEK_START) {
  const c = gridCells(startIso, setting).find((x) => x.col === col && x.meal === meal);
  return c ? { index: c.index, date: c.date, meal: c.meal } : null;
}

// ---------- Beschriftung ----------

function isoWeekOf(iso) {
  const n = dayNumber(iso);
  const thursday = n - weekdayIndex(iso) + 3;
  const t = new Date(thursday * DAY_MS);
  const y0 = Date.UTC(t.getUTCFullYear(), 0, 1) / DAY_MS;
  return { week: Math.floor((thursday - y0) / 7) + 1, year: t.getUTCFullYear() };
}

const parts = (iso) => {
  const t = new Date(dayNumber(iso) * DAY_MS);
  return { d: t.getUTCDate(), m: t.getUTCMonth(), y: t.getUTCFullYear() };
};

/**
 * KW der Planwoche (US-37 AK1): ISO-Kalenderwoche der Mahlzeit an Position 7 – sie liegt immer in der
 * Kalenderwoche mit den meisten Mahlzeiten des Fensters (bei Gleichstand 7/7 in der späteren).
 * → { week, year } (year = ISO-Jahr, für Dateinamen)
 */
export function periodWeek(startIso, setting = DEFAULT_WEEK_START) {
  return isoWeekOf(periodMeals(startIso, setting)[7].date);
}

/** «KW 50» */
export function periodShort(startIso, setting = DEFAULT_WEEK_START) {
  return `KW ${periodWeek(startIso, setting).week}`;
}

/** «7.–13. Dez. 2026», «28. Dez.–3. Jan. 2027», «11.–18. Dez. 2026» */
export function periodRange(startIso, setting = DEFAULT_WEEK_START) {
  const meals = periodMeals(startIso, setting);
  const a = parts(meals[0].date);
  const b = parts(meals[meals.length - 1].date);
  let left = `${a.d}.`;
  if (a.m !== b.m || a.y !== b.y) left += ` ${MONTHS[a.m]}`;
  return `${left}–${b.d}. ${MONTHS[b.m]} ${b.y}`;
}

/** «4.–11. Dez.» (ohne Jahr; T-04) */
export function periodRangeShort(startIso, setting = DEFAULT_WEEK_START) {
  return periodRange(startIso, setting).replace(/ \d{4}$/, '');
}

/** { kw, range } */
export function periodParts(startIso, setting = DEFAULT_WEEK_START) {
  return { kw: periodShort(startIso, setting), range: periodRange(startIso, setting) };
}

/** «KW 50 · 7.–13. Dez. 2026» */
export function periodLabel(startIso, setting = DEFAULT_WEEK_START) {
  const p = periodParts(startIso, setting);
  return `${p.kw} · ${p.range}`;
}

/** «Freitag Abend» */
export function weekStartLabel(setting = DEFAULT_WEEK_START) {
  const ws = weekStartOf({ weekStart: setting });
  return `${WEEKDAYS[ws.day]} ${MEAL_LABEL[ws.meal]}`;
}

/** Bezeichnung einer Mahlzeit, z. B. «Freitag Mittag» (eindeutig innerhalb einer Planwoche). */
export function mealName(date, meal) {
  return `${WEEKDAYS[weekdayIndex(date)]} ${MEAL_LABEL[meal]}`;
}

export function isDefaultWeekStart(setting) {
  const ws = weekStartOf({ weekStart: setting });
  return ws.day === 0 && ws.meal === 'M';
}

/** Spanne der Einstellung als Kurzform: «Fr Abend – Fr Mittag» (US-36 AK2) */
export function weekStartSpan(setting = DEFAULT_WEEK_START) {
  const ws = weekStartOf({ weekStart: setting });
  const lastMeal = ws.meal === 'M' ? 'A' : 'M';
  const lastDay = ws.meal === 'M' ? (ws.day + 6) % 7 : ws.day;
  return `${WEEKDAYS_SHORT[ws.day]} ${MEAL_LABEL[ws.meal]} – ${WEEKDAYS_SHORT[lastDay]} ${MEAL_LABEL[lastMeal]}`;
}

/** «4. Dez.» (UTC, unabhängig von der Zeitzone) */
export function dateLabel(iso) {
  const p = parts(iso);
  return `${p.d}. ${MONTHS[p.m]}`;
}

/** Datum(e) einer Rasterspalte: «4. Dez.» bzw. «4. + 11. Dez.» */
export function datesLabel(isos) {
  const ds = [...new Set(isos)].sort();
  if (ds.length === 1) return dateLabel(ds[0]);
  const a = parts(ds[0]);
  const b = parts(ds[1]);
  return a.m === b.m ? `${a.d}. + ${dateLabel(ds[1])}` : `${dateLabel(ds[0])} + ${dateLabel(ds[1])}`;
}

/** «Montag 7. Dez. Mittag» (US-39 AK3) */
export function mealLongDate(date, meal) {
  return `${WEEKDAYS[weekdayIndex(date)]} ${dateLabel(date)} ${MEAL_LABEL[meal]}`;
}

/** «Fr 4. Dez. Abend» */
export function mealShortDate(date, meal) {
  const p = parts(date);
  return `${WEEKDAYS_SHORT[weekdayIndex(date)]} ${p.d}. ${MONTHS[p.m]} ${MEAL_LABEL[meal]}`;
}

/** Spanne einer Planwoche mit Mahlzeiten: «KW 50 · Fr 4. Dez. Abend – Fr 11. Dez. Mittag» (US-39 AK2) */
export function periodSpan(startIso, setting = DEFAULT_WEEK_START) {
  const m = periodMeals(startIso, setting);
  return `${periodShort(startIso, setting)} · ${mealShortDate(m[0].date, m[0].meal)} – ${mealShortDate(m[13].date, m[13].meal)}`;
}

// ---------- Einkauf für die nächste Woche (visuelle-hilfen.md § 3) ----------

export const DAY_PARTS = ['V', 'N', 'A'];
export const DAY_PART_LABEL = { V: 'Vormittag', N: 'Nachmittag', A: 'Abend' };
export const DAY_PART_HOUR = { V: 8, N: 14, A: 18 };

export function isValidShopping(v) {
  if (v === 'auto' || v === 'off') return true;
  return !!v && typeof v === 'object' && Number.isInteger(v.day) && v.day >= 0 && v.day <= 6 && DAY_PARTS.includes(v.part) && Object.keys(v).length === 2;
}

/** Wirksame Einstellung: fehlt der Wert, gilt 'auto' – ausser bei Wochenbeginn Montag Mittag ('off'). */
export function shoppingOf(settings) {
  const v = settings?.shopping;
  if (isValidShopping(v)) return v;
  return isDefaultWeekStart(settings?.weekStart) ? 'off' : 'auto';
}

/** Automatisch: Beginn Abend → Beginntag Nachmittag, Beginn Mittag → Vortag Nachmittag; Sonntag → Samstag. → { day, part } */
export function autoShopping(setting = DEFAULT_WEEK_START) {
  const ws = weekStartOf({ weekStart: setting });
  let day = ws.meal === 'A' ? ws.day : (ws.day + 6) % 7;
  if (day === 6) day = 5;
  return { day, part: 'N' };
}

/** Einkaufstermin vor der Planwoche, die bei nextStart beginnt. → { date, day, part, hour } oder null (aus). */
export function shoppingTime(nextStart, settings) {
  const sh = shoppingOf(settings);
  if (sh === 'off') return null;
  const ws = weekStartOf(settings);
  const { day, part } = sh === 'auto' ? autoShopping(ws) : sh;
  // spätester passender Zeitpunkt vor dem Beginn (Mittag 12 Uhr, Abend 18 Uhr)
  const startHour = ws.meal === 'A' ? 18 : 12;
  for (let k = 0; k <= 7; k++) {
    const date = addDaysIso(nextStart, -k);
    if (weekdayIndex(date) !== day) continue;
    if (k === 0 && DAY_PART_HOUR[part] >= startHour) continue;
    return { date, day, part, hour: DAY_PART_HOUR[part] };
  }
  return null;
}

/** «Freitag Nachmittag» bzw. kurz «Fr Nachmittag» */
export function shoppingLabel(t, short = false) {
  return `${(short ? WEEKDAYS_SHORT : WEEKDAYS)[t.day]} ${DAY_PART_LABEL[t.part]}`;
}

/** Gewählter Einkaufszeitpunkt (Wochentag, Tagesteil) oder null (keine Erinnerung). */
export function shoppingSlot(settings) {
  const sh = shoppingOf(settings);
  if (sh === 'off') return null;
  return sh === 'auto' ? autoShopping(weekStartOf(settings)) : sh;
}
