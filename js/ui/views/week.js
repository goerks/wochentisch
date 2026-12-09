// Woche (design.md 5.1): Tagesliste (iPhone, iPad hoch) bzw. 7×2-Raster (iPad quer).
import { html } from '../../html.js';
import { RASTER } from '../../layout.js';
import { cat } from '../../categories.js';
import { isoDate } from '../../dates.js';
import {
  addPeriods,
  alignStart,
  currentPeriodStart,
  dateLabel,
  datesLabel,
  gridCells,
  isDefaultWeekStart,
  mealName,
  MEAL_LABEL,
  periodDays,
  periodMeals,
  periodParts,
  periodShort,
  periodRangeShort,
  periodLabel,
  shoppingLabel,
  shoppingTime,
  weekdayIndex,
  WEEKDAYS,
  WEEKDAYS_SHORT,
} from '../../planweek.js';
import {
  addToMeal,
  applyTemplate,
  clearPeriod,
  copyPeriod,
  dishById,
  filledCount,
  effectiveMeal,
  getPeriodItems,
  isPeriodEmpty,
  moveBetweenMeals,
  moveInMeal,
  removeFromMeal,
  saveTemplate,
  entryCount,
  templateById,
} from '../../store.js';
import { T, q } from '../../texts.js';
import { today } from '../../clock.js';
import { app, commit, savePrefs, undo, requestRender } from '../state.js';
import { confirmDialog, openDialog } from '../dialogs.js';
import { nameDialog, seg, weekPicker, weekPickerActions } from '../components.js';
import { openCalendar } from '../calendar.js';
import { openDishPicker } from '../picker.js';
import { announce, toast } from '../toast.js';
import { glyph, ic } from '../icons.js';
import { navigate } from '../router.js';

const ws = () => app.state.settings.weekStart;
const todayIso = () => isoDate(today());
export const currentStart = () => currentPeriodStart(today(), ws());
const key = (date, meal) => date + meal;
/** Wochenbeginn mitten am Tag (Abend): Umlauf-Spalte, Schnitt «Wochenwechsel» (visuelle-hilfen.md § 1) */
const isEvening = () => !isDefaultWeekStart(ws()) && ws().meal === 'A';

// ---------- Bausteine ----------

/** V-06q: Schrift nach dem längsten Wort (≤ 10 Zeichen normal, ≤ 13 kleiner, länger kleinste Stufe mit Trennung). */
export function wordClass(name) {
  const w = Math.max(0, ...String(name).split(/[\s\-/]+/).map((x) => Array.from(x).length));
  return w <= 10 ? 'w1' : w <= 13 ? 'w2' : 'w3';
}

function chipList(date, meal, ids, raster) {
  const len = ids.length;
  return ids.map((id, i) => {
    const d = dishById(app.state, id);
    if (!d) return '';
    const k = key(date, meal);
    const c = cat(d.cat);
    if (raster) {
      const sel = app.ui.selected && app.ui.selected.date === date && app.ui.selected.meal === meal && app.ui.selected.index === i;
      return html`<li class="chip${sel ? ' sel' : ''}" data-cat="${d.cat}" data-drag="1" data-date="${date}" data-meal="${meal}" data-index="${i}">
        <button type="button" class="chip-sel" aria-expanded="${!!sel}" aria-label="${T.move(d.name)}" data-action="select" data-date="${date}" data-meal="${meal}" data-index="${i}" data-focus-key="${'sel-' + k + '-' + i}">${glyph(d.cat, 'xs')}<span class="nm" lang="de-CH">${d.name}</span></button>
        <button type="button" class="rm" aria-label="${T.remove(d.name)}" data-action="remove" data-date="${date}" data-meal="${meal}" data-index="${i}" data-focus-key="${'rm-' + k + '-' + i}">${ic('i-x', 's')}</button>
        ${
          sel
            ? html`<span class="move">
                <button type="button" aria-label="${T.up(d.name)}" data-action="up" data-date="${date}" data-meal="${meal}" data-index="${i}" data-focus-key="${'up-' + k + '-' + i}" ${i === 0 ? html`aria-disabled="true"` : ''}>${ic('i-up', 's')}</button>
                <button type="button" aria-label="${T.down(d.name)}" data-action="down" data-date="${date}" data-meal="${meal}" data-index="${i}" data-focus-key="${'down-' + k + '-' + i}" ${i === len - 1 ? html`aria-disabled="true"` : ''}>${ic('i-down', 's')}</button>
              </span>`
            : ''
        }
      </li>`;
    }
    return html`<li class="chip" data-cat="${d.cat}" data-drag="1" data-date="${date}" data-meal="${meal}" data-index="${i}">
      ${glyph(d.cat)}<span class="nm" lang="de-CH">${d.name}<span class="vh">, ${c.label}</span></span>
      <span class="acts">
        ${
          len > 1
            ? html`<button type="button" aria-label="${T.up(d.name)}" data-action="up" data-date="${date}" data-meal="${meal}" data-index="${i}" data-focus-key="${'up-' + k + '-' + i}" ${i === 0 ? html`aria-disabled="true"` : ''}>${ic('i-up', 's')}</button>
               <button type="button" aria-label="${T.down(d.name)}" data-action="down" data-date="${date}" data-meal="${meal}" data-index="${i}" data-focus-key="${'down-' + k + '-' + i}" ${i === len - 1 ? html`aria-disabled="true"` : ''}>${ic('i-down', 's')}</button>`
            : ''
        }
        <button type="button" class="rm" aria-label="${T.remove(d.name)}" data-action="remove" data-date="${date}" data-meal="${meal}" data-index="${i}" data-focus-key="${'rm-' + k + '-' + i}">${ic('i-x', 's')}</button>
      </span>
    </li>`;
  });
}

function pill(kind, date, isToday) {
  if (!kind) return '';
  const d = dateLabel(date);
  const text = isToday ? `${T.todayBadge} · ${d}` : `${kind === 'start' ? T.startMark : T.endMark} · ${d}`;
  return html`<span class="pill-mark ${kind}">${kind === 'start' ? '▶' : '■'} ${text}</span>`;
}

/** Start-/Ende-Marke (bei jedem Wochenbeginn ausser Montag Mittag) */
function markOf(index) {
  if (isDefaultWeekStart(ws())) return null;
  return index === 0 ? 'start' : index === 13 ? 'end' : null;
}

function field(date, meal, { raster = false, today = false, style = '', index = -1 } = {}) {
  const ids = effectiveMeal(app.state, date, meal);
  const name = mealName(date, meal);
  const cls = raster ? 'cell' : 'field';
  const mark = markOf(index);
  const descId = 'dt-' + date + meal;
  const wrapEnd = raster && mark === 'end' && isEvening();
  return html`<section class="${cls}${ids.length ? '' : ' empty'}${today ? ' today' : ''}${mark ? ' mark-' + mark : ''}${wrapEnd ? ' wrap-end' : ''}" role="group" aria-label="${name}" aria-describedby="${descId}" data-field="1" data-date="${date}" data-meal="${meal}" ${style ? html`style="${style}"` : ''}>
    <span class="vh" id="${descId}">${dateLabel(date)}${mark ? ', ' + (mark === 'start' ? T.startMark : T.endMark) : ''}${wrapEnd ? ', ' + T.nextWeekday(WEEKDAYS[ws().day]) : ''}</span>
    ${raster ? '' : html`<div class="meal-l" aria-hidden="true">${MEAL_LABEL[meal]}</div>`}
    ${raster && mark ? pill(mark, date, today) : ''}
    ${wrapEnd ? html`<span class="end-next" aria-hidden="true">${T.endNext(WEEKDAYS[ws().day])}</span>` : ''}
    <ul class="chips">${chipList(date, meal, ids, raster)}</ul>
    ${ids.length > RASTER.perField ? html`<p class="over-hint">${ic('i-warn', 's')}<span>${T.tooMany}</span></p>` : ''}
    <button type="button" class="add-btn" data-action="add" data-date="${date}" data-meal="${meal}" aria-label="${T.addTo(name)}" data-focus-key="${'add-' + key(date, meal)}">${ic('i-plus', 's')}<span>${T.add}</span></button>
  </section>`;
}

function welcomeCard() {
  return html`<section class="welcome" aria-labelledby="wl-t">
    <button type="button" class="icon-btn x" aria-label="${T.welcomeClose}" data-action="welcome-close">${ic('i-x', 's')}</button>
    ${welcomeBody('wl-t')}
    <button type="button" class="btn primary block" data-action="welcome-close">${T.welcomeGo}</button>
  </section>`;
}

function welcomeBody(id) {
  return html`<h2 id="${id}">${T.welcomeTitle}</h2>
    <p>${T.welcomeText}</p>
    <div class="ways">
      <div class="way"><span class="ico">${ic('i-woche')}</span><div><b>${T.welcomeWay1}</b><span>${T.welcomeWay1Text}</span></div></div>
      <div class="way"><span class="ico">${ic('i-scannen')}</span><div><b>${T.welcomeWay2}</b><span>${T.welcomeWay2Text}</span></div></div>
    </div>
    <p class="small">${T.welcomeSample}</p>`;
}

function listBody(start) {
  const t = todayIso();
  const regular = app.ui.layout === 'regular';
  const days = periodDays(start, ws());
  const def = isDefaultWeekStart(ws());
  return html`<div class="days${regular ? ' two' : ''}">
    ${days.map((day, di) => {
      const isToday = day.date === t;
      const d = dateLabel(day.date);
      const first = di === 0;
      const last = di === days.length - 1;
      const mark = def ? null : first ? 'start' : last ? 'end' : null;
      const fields = [];
      const kwThis = periodShort(start, ws());
      const kwNext = periodShort(addPeriods(start, 1), ws());
      if (day.meals.length === 1 && day.meals[0].meal === 'A') {
        // iPad hoch: Hinweis und Schnittzeile gemeinsam in der fehlenden Spalte
        fields.push(html`<div class="half-col"><p class="half-hint hatch">${ic('i-info', 's')}<span>${T.lunchPrevWeek(periodShort(addPeriods(start, -1), ws()))}</span></p>${cutRow(kwThis)}</div>`);
      }
      for (const m of day.meals) fields.push(field(m.date, m.meal, { index: m.index }));
      if (day.meals.length === 1 && day.meals[0].meal === 'M') {
        fields.push(html`<div class="half-col">${cutRow(kwNext)}<p class="half-hint hatch end"><span class="hh-t">${ic('i-info', 's')}<span>${T.dinnerKw(kwNext)}</span></span><button type="button" class="btn ghost plan-next" data-action="next" data-focus-key="plan-next-day" aria-label="${T.planNext(kwNext)}">${T.planNext(kwNext)} ›</button></p></div>`);
      }
      return html`<section class="day${isToday ? ' today' : ''}" aria-labelledby="${'d-' + day.date}" data-day="${day.date}">
        <div class="day-h">
          <h2 id="${'d-' + day.date}" aria-label="${isToday ? T.todayHeading(WEEKDAYS[day.weekday] + ' ' + d) : WEEKDAYS[day.weekday] + ' ' + d}">${WEEKDAYS[day.weekday]} <span class="date">${d}</span></h2>
          <span class="day-badges">${mark ? pill(mark, day.date, false) : ''}${isToday ? html`<span class="badge-today" aria-hidden="true">${T.todayBadge}</span>` : ''}</span>
        </div>
        <div class="meals">${fields}</div>
      </section>`;
    })}
  </div>`;
}

/** Schnittzeile «Wochenwechsel · ab hier KW …» (aria-hidden, Aussage steht im Hinweis) */
function cutRow(kw) {
  return html`<div class="wb-cutrow" aria-hidden="true"><i></i><span>${T.wbCutFrom(kw)}</span><i></i></div>`;
}

// ---------- Planungshinweis (visuelle-hilfen.md § 3.3) ----------

const dayDiff = (a, b) => Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 864e5);

/** → null oder { kw, title, line, wide } für die angezeigte Woche */
export function planHint(start) {
  if (start !== currentStart()) return null;
  const next = addPeriods(start, 1);
  const t = shoppingTime(next, app.state.settings);
  if (!t) return null;
  const now = today();
  const [y, mo, d] = t.date.split('-').map(Number);
  const shopAt = new Date(y, mo - 1, d, t.hour, 0, 0);
  if (now.getTime() < shopAt.getTime() - 72 * 3600e3) return null;
  const filled = filledCount(getPeriodItems(app.state, next));
  if (filled >= 7) return null;
  const kw = periodShort(next, ws());
  const first = periodMeals(next, ws())[0];
  const begins = `${WEEKDAYS_SHORT[weekdayIndex(first.date)]} ${dateLabel(first.date)} ${MEAL_LABEL[first.meal]}`;
  const label = shoppingLabel(t, true);
  const diff = dayDiff(todayIso(), t.date);
  const past = now.getTime() >= shopAt.getTime();
  const rel = past ? null : diff <= 0 ? T.relToday : diff === 1 ? T.relTomorrow : T.relInDays(diff);
  const shop = past ? (diff === 0 ? T.shopWasToday(T.dayPart[t.part]) : T.shopWas(label)) : T.shopAt(label, rel);
  return { kw, title: filled ? T.planHintSome(kw, filled) : T.planHintNone(kw), line: T.planHintLine(begins, shop), wide: T.planHintWide(kw, filled, begins, shop) };
}

function planHintCard(start) {
  const h = planHint(start);
  if (!h) return '';
  const raster = app.ui.layout === 'raster';
  return html`<section class="plan-hint${raster ? ' wide' : ''}" aria-labelledby="ph-t">
    <span class="ph-ico" aria-hidden="true">${ic('i-einkauf')}</span>
    ${raster ? html`<div class="ph-txt one"><h2 id="ph-t">${h.wide[0]}</h2><span>${h.wide[1]}</span></div>` : html`<div class="ph-txt"><h2 id="ph-t">${h.title}</h2><p>${h.line}</p></div>`}
    <button type="button" class="ph-go" data-action="plan-next" data-focus-key="plan-next" aria-label="${T.planNext(h.kw)}">${raster ? T.planNext(h.kw) : T.planShort}${ic('i-chev-r', 's')}</button>
  </section>`;
}

// ---------- Übersicht iPhone (design.md § 12.2, V-10) ----------

/** Gewählte Ansicht im Layout «kompakt»/«regulär»: 'uebersicht' | 'tage' (gespeichert in wochentisch:ui.weekView). */
export function weekView() {
  const v = app.prefs.weekView;
  if (v === 'uebersicht' || v === 'tage') return v;
  return app.ui.layout === 'compact' ? 'uebersicht' : 'tage';
}

function overviewCell(date, meal, index) {
  const ids = effectiveMeal(app.state, date, meal);
  const names = ids.map((id) => dishById(app.state, id)?.name).filter(Boolean);
  const mark = markOf(index);
  const pillM = mark ? html`<span class="ov-mark">${mark === 'start' ? '▶ ' + T.startMark : '■ ' + T.endMark}</span>` : '';
  const did = 'ovd-' + date + meal;
  if (!names.length) {
    return html`<button type="button" class="ov-field empty" data-action="add" data-date="${date}" data-meal="${meal}" aria-label="${T.addTo(mealName(date, meal))}" aria-describedby="${did}" data-focus-key="${'add-' + date + meal}">${pillM}<span class="plus">${ic('i-plus', 's')}${T.add}</span><span class="vh" id="${did}">${dateLabel(date)}${mark ? ', ' + (mark === 'start' ? T.startMark : T.endMark) : ''}</span></button>`;
  }
  const shown = ids.length >= 3 ? ids.slice(0, 1) : ids;
  return html`<button type="button" class="ov-field" data-action="add" data-date="${date}" data-meal="${meal}" aria-label="${T.editField(mealName(date, meal))}" aria-describedby="${did}" data-focus-key="${'add-' + date + meal}">${pillM}${shown.map((id) => {
    const d = dishById(app.state, id);
    return d ? html`<span class="mini" data-cat="${d.cat}" aria-hidden="true">${glyph(d.cat, 'xs')}<span class="${wordClass(d.name)}" lang="de-CH">${d.name}</span></span>` : '';
  })}${ids.length >= 3 ? html`<span class="more" aria-hidden="true">${T.moreN(ids.length - 1)}</span>` : ''}<span class="vh" id="${did}">${dateLabel(date)}: ${names.join(', ')}</span></button>`;
}

function overviewBody(start) {
  const t = todayIso();
  const days = periodDays(start, ws());
  const empty = isPeriodEmpty(app.state, start);
  return html`<div class="ov-wrap" data-swipe="week">
    <div class="ov-table" role="table" aria-label="${T.overviewLabel(periodShort(start, ws()))}">
      <div class="ov-row ov-head" role="row"><span role="columnheader" class="ov-lab"><span class="vh">${T.dayCol}</span></span><span role="columnheader">${T.lunch}</span><span role="columnheader">${T.dinner}</span></div>
      ${days.map((day) => {
        const isToday = day.date === t;
        const by = Object.fromEntries(day.meals.map((m) => [m.meal, m]));
        // visuelle-hilfen.md § 1.4: Halbtage schraffiert mit KW; Ende ist ein Knopf zur nächsten Woche
        const half = (meal) => {
          if (meal === 'M') {
            const kw = periodShort(addPeriods(start, -1), ws());
            return html`<span class="ov-field half hatch" role="img" aria-label="${T.lunchPrevWeek(kw)}"><b aria-hidden="true">${kw}</b><small aria-hidden="true">${T.halfPrev}</small></span>`;
          }
          const kw = periodShort(addPeriods(start, 1), ws());
          return html`<button type="button" class="ov-field half hatch next" data-action="next" data-focus-key="half-next" aria-label="${T.dinnerNextWeek(kw) + ' – ' + T.openKw(kw)}"><b aria-hidden="true">${kw} ›</b><small aria-hidden="true">${T.halfNext}</small></button>`;
        };
        const cut = isEvening() && (day === days[0] || day === days[days.length - 1]);
        return html`<div class="ov-row${isToday ? ' today' : ''}${cut ? ' cut-row' : ''}" role="row">
          <span class="ov-lab" role="rowheader" aria-label="${WEEKDAYS[day.weekday] + ' ' + dateLabel(day.date) + (isToday ? ', ' + T.todayWord : '')}"><b aria-hidden="true">${WEEKDAYS_SHORT[day.weekday]}</b><span aria-hidden="true">${Number(day.date.slice(8)) + '.'}</span>${isToday ? html`<span class="tw" aria-hidden="true">${T.todayWord}</span>` : ''}</span>
          <span role="cell">${by.M ? html`<span class="ov-g" role="group">${overviewCell(day.date, 'M', by.M.index)}</span>` : half('M')}</span>
          <span role="cell">${by.A ? html`<span class="ov-g" role="group">${overviewCell(day.date, 'A', by.A.index)}</span>` : half('A')}</span>
        </div>`;
      })}
    </div>
    ${empty ? '' : html`<button type="button" class="btn secondary block ov-cal" data-action="calendar" data-focus-key="calendar">${ic('i-kalender', 's')}${T.actExport}</button>`}
  </div>`;
}

function viewSwitch() {
  return html`<div class="view-switch">${seg('wv', T.viewLabel, [['uebersicht', T.viewOverview], ['tage', T.viewDays]], weekView(), 'week-view')}</div>`;
}

function rasterBody(start) {
  const t = todayIso();
  const cells = gridCells(start, ws());
  const parts = [];
  for (let col = 0; col < 7; col++) {
    const colCells = cells.filter((c) => c.col === col);
    const dates = [...new Set(colCells.map((c) => c.date))].sort();
    const wd = colCells[0].weekday;
    const isToday = dates.length === 1 && dates[0] === t;
    let sub;
    if (dates.length === 2) sub = datesLabel(dates);
    else sub = isToday ? T.todayShort(dateLabel(dates[0])) : dateLabel(dates[0]);
    parts.push(html`<h2 class="g-day${isToday ? ' today' : ''}" style="${'grid-column:' + (col + 2) + ';grid-row:1'}"><b>${WEEKDAYS[wd]}</b><span>${sub}</span></h2>`);
  }
  // Felder in Positionsreihenfolge 0–13 (VoiceOver chronologisch), Lage per Grid
  // visuelle-hilfen.md § 1.3: mit Umlauf-Spalte eigene Zeile für den Schnitt «Wochenwechsel»
  const wrap = isEvening();
  const aRow = wrap ? 4 : 3;
  for (const c of [...cells].sort((a, b) => a.index - b.index)) {
    parts.push(field(c.date, c.meal, { raster: true, today: c.date === t, index: c.index, style: `grid-column:${c.col + 2};grid-row:${c.meal === 'M' ? 2 : aRow}` }));
  }
  parts.push(html`<div class="g-meal" aria-hidden="true" style="grid-column:1;grid-row:2">${T.lunch}</div><div class="g-meal" aria-hidden="true" style="${'grid-column:1;grid-row:' + aRow}">${T.dinner}</div>`);
  if (wrap) parts.push(html`<div class="wb-cut" aria-hidden="true" style="grid-column:2;grid-row:3"><span>${T.wbCut}</span></div>`);
  return html`<div class="grid${wrap ? ' wrap' : ''}">${parts}</div>`;
}

// ---------- Ansicht ----------

export const title = () => T.tabs.woche;

export function render() {
  app.ui.start = alignStart(app.ui.start, ws());
  const start = app.ui.start;
  const p = periodParts(start, ws());
  const raster = app.ui.layout === 'raster';
  const isCurrent = start === currentStart();
  const header = html`<div class="wk-head${raster ? ' wide' : ''}">
    <h1 class="wk-title" tabindex="-1" aria-live="polite"><button type="button" class="wk-jump" data-action="jump" data-focus-key="jump" aria-haspopup="dialog" aria-describedby="wk-jump-d"><span class="kw">${p.kw}</span><span class="sep"> · </span><span class="range">${p.range}</span></button></h1><span class="vh" id="wk-jump-d">${T.jumpHint}</span>
    ${raster ? html`<div class="spacer"></div>` : ''}
    ${isCurrent ? '' : html`<button type="button" class="wk-today" data-action="today" data-focus-key="today">${T.today}</button>`}
    <div class="wk-nav">
      <button type="button" class="icon-btn" aria-label="${T.prevWeek}" data-action="prev" data-focus-key="prev">${ic('i-chev-l')}</button>
      <button type="button" class="icon-btn" aria-label="${T.nextWeek}" data-action="next" data-focus-key="next">${ic('i-chev-r')}</button>
    </div>
    ${raster || app.ui.layout === 'regular' ? html`<button type="button" class="btn secondary" aria-label="${T.actExport}" data-action="calendar" data-focus-key="calendar-top" ${isPeriodEmpty(app.state, start) ? html`disabled` : ''}>${ic('i-kalender', 's')}<span>${T.inCalendarShort}</span></button>` : ''}
    ${
      raster
        ? html`<button type="button" class="btn secondary" aria-label="${T.weekActions}" aria-haspopup="dialog" data-action="actions" data-focus-key="actions">${ic('i-mehr', 's')}<span>${T.weekActionsShort}</span></button>`
        : html`<button type="button" class="icon-btn tonal" aria-label="${T.weekActions}" aria-haspopup="dialog" data-action="actions" data-focus-key="actions">${ic('i-mehr')}</button>`
    }
  </div>`;
  const showWelcome = !app.prefs.welcomeDone && !raster;
  const body = raster ? rasterBody(start) : weekView() === 'uebersicht' ? overviewBody(start) : listBody(start);
  const main = html`${showWelcome ? welcomeCard() : ''}${raster ? '' : viewSwitch()}${planHintCard(start)}${body}`;
  return { header, main };
}

let scrolledFor = null;
let welcomeDlg = null;

/** Wischen links/rechts auf der Übersicht wechselt die Woche (≥ 60 px horizontal, < 30 px vertikal). */
function enableWeekSwipe() {
  const wrap = document.querySelector('#main [data-swipe="week"]');
  if (!wrap || wrap.dataset.swipeOn) return;
  wrap.dataset.swipeOn = '1';
  let s = null;
  wrap.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    s = { x: e.clientX, y: e.clientY };
  });
  wrap.addEventListener('pointerup', (e) => {
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = Math.abs(e.clientY - s.y);
    s = null;
    if (Math.abs(dx) >= 60 && dy < 30) actions[dx < 0 ? 'next' : 'prev']();
  });
  wrap.addEventListener('pointercancel', () => (s = null));
}

/**
 * Iteration 5 (Lesbarkeit): Namen im iPad-Raster ohne automatische Trennung; passt das längste Wort nicht in die
 * Kärtchenbreite, wird die Schrift in 0,5-px-Schritten bis 11 px kleiner; erst dann darf getrennt werden (hy).
 */
function fitRasterNames() {
  const shrink = (el) => {
    el.style.fontSize = '';
    let px = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > el.clientWidth + 0.5 && px > 11) {
      px -= 0.5;
      el.style.fontSize = px + 'px';
    }
    return el.scrollWidth <= el.clientWidth + 0.5;
  };
  for (const el of document.querySelectorAll('#main .grid .chip .nm')) {
    el.classList.remove('hy');
    el.parentElement.classList.remove('wide');
    if (shrink(el)) continue;
    // noch zu breit: Kategorie-Symbol weglassen (Farbstreifen bleibt), dann erst trennen
    el.parentElement.classList.add('wide');
    if (!shrink(el)) el.classList.add('hy');
  }
}

export function afterRender({ routeChanged }) {
  enableWeekSwipe();
  if (app.ui.layout === 'raster') fitRasterNames();
  // Heute nach oben scrollen (nur aktuelle Woche, Liste)
  const start = app.ui.start;
  if (app.ui.layout !== 'raster' && start === currentStart() && scrolledFor !== start + app.ui.layout) {
    scrolledFor = start + app.ui.layout;
    const el = document.querySelector('.day.today');
    const main = document.getElementById('main');
    // T-01: nur #main scrollen, nie das Dokument (scrollIntoView verschiebt auch Vorfahren)
    if (el && main && app.prefs.welcomeDone && routeChanged) {
      main.scrollTop = el.getBoundingClientRect().top - main.getBoundingClientRect().top + main.scrollTop - 8;
    }
  }
  // Willkommen als Dialog im Raster
  if (app.ui.layout === 'raster' && !app.prefs.welcomeDone && !welcomeDlg) {
    welcomeDlg = openDialog({
      kind: 'dialog',
      className: 'welcome-dlg',
      render: (ctl) => html`<button type="button" class="icon-btn x" aria-label="${T.welcomeClose}" data-action="dlg-close" data-result="close">${ic('i-x', 's')}</button>
        ${welcomeBody(ctl.titleId)}
        <button type="button" class="btn primary block" data-action="dlg-close" data-result="go">${T.welcomeGo}</button>`,
      onClose: () => {
        welcomeDlg = null;
        closeWelcome();
      },
    });
  }
}

function closeWelcome() {
  app.prefs.welcomeDone = true;
  savePrefs();
  requestRender();
}

function slotOf(el) {
  return { date: el.dataset.date, meal: el.dataset.meal, index: Number(el.dataset.index) };
}

function focusAfterRemove(date, meal, index) {
  const len = effectiveMeal(app.state, date, meal).length;
  const k = key(date, meal);
  const prefix = 'rm-';
  if (index < len) return `${prefix}${k}-${index}`;
  if (index - 1 >= 0) return `${prefix}${k}-${index - 1}`;
  return `add-${k}`;
}

function move(el, dir) {
  const { date, meal, index } = slotOf(el);
  const ids = effectiveMeal(app.state, date, meal);
  const to = index + dir;
  if (to < 0 || to >= ids.length) return;
  const name = dishById(app.state, ids[index])?.name;
  const kind = dir < 0 ? 'up' : 'down';
  commit((s) => moveInMeal(s, date, meal, index, to), { focusKey: `${kind}-${key(date, meal)}-${to}` });
  if (app.ui.selected) app.ui.selected = { date, meal, index: to };
  announce(T.movedTo(name, to + 1, ids.length));
}

export const actions = {
  'week-view': (el) => {
    app.prefs.weekView = el.dataset.value;
    savePrefs();
    app.ui.focusKey = 'wv-' + el.dataset.value;
    requestRender();
  },
  calendar: () => openCalendar(),
  jump: () => openJump(),
  prev: () => {
    app.ui.start = addPeriods(app.ui.start, -1);
    app.ui.selected = null;
    requestRender();
  },
  next: () => {
    app.ui.start = addPeriods(app.ui.start, 1);
    app.ui.selected = null;
    requestRender();
  },
  today: () => {
    app.ui.start = currentStart();
    app.ui.selected = null;
    app.ui.focusKey = 'next';
    requestRender();
  },
  add: (el) => {
    const { date, meal } = slotOf(el);
    const idx = periodMeals(app.ui.start, ws()).find((m) => m.date === date && m.meal === meal)?.index;
    const mark = markOf(idx);
    openDishPicker({
      title: mealName(date, meal),
      dateLine: dateLabel(date) + (mark ? ' · ' + (mark === 'start' ? T.startMark : T.endMark) : ''),
      date,
      meal,
      allowCreate: true,
      anchor: el.closest('[data-field]') || el,
      onPick: (id) => commit((s) => addToMeal(s, date, meal, id)),
      onRemove: (index) => commit((s) => removeFromMeal(s, date, meal, index), { undoLabel: T.removed, undoMs: 6000 }),
    });
  },
  remove: (el) => {
    const { date, meal, index } = slotOf(el);
    app.ui.selected = null;
    commit((s) => removeFromMeal(s, date, meal, index), { undoLabel: T.removed, undoMs: 6000 });
    app.ui.focusKey = focusAfterRemove(date, meal, index);
  },
  up: (el) => move(el, -1),
  down: (el) => move(el, 1),
  select: (el) => {
    const s = slotOf(el);
    const cur = app.ui.selected;
    app.ui.selected = cur && cur.date === s.date && cur.meal === s.meal && cur.index === s.index ? null : s;
    app.ui.focusKey = `sel-${key(s.date, s.meal)}-${s.index}`;
    requestRender();
  },
  'welcome-close': () => closeWelcome(),
  // Planungshinweis: zur nächsten Woche, Fokus auf die Wochenbezeichnung
  'plan-next': () => {
    app.ui.start = addPeriods(app.ui.start, 1);
    app.ui.selected = null;
    app.ui.focusKey = 'jump';
    requestRender();
  },
  actions: () => openWeekActions(),
};

/** Ziehen (dnd.js) → Verschieben innerhalb/zwischen Feldern. */
export function onDrop(from, to) {
  const ids = effectiveMeal(app.state, from.date, from.meal);
  const name = dishById(app.state, ids[from.index])?.name;
  commit((s) => moveBetweenMeals(s, from, from.index, to, to.index));
  if (from.date === to.date && from.meal === to.meal) announce(T.movedTo(name, Math.min(to.index, ids.length - 1) + 1, ids.length));
  else announce(T.movedField(name, mealName(to.date, to.meal)));
}

// ---------- Datumssprung (Journey U-09) ----------

function openJump() {
  openDialog({
    kind: app.ui.layout === 'compact' ? 'sheet' : 'dialog',
    className: 'jump',
    focus: 'input[type=date]',
    data: { date: periodMeals(app.ui.start, ws())[7].date },
    render: (ctl) => html`
      <div class="sheet-h"><span></span><h2 id="${ctl.titleId}" tabindex="-1">${T.jumpTitle}</h2><button type="button" class="btn ghost" data-action="dlg-close">${T.cancel}</button></div>
      <div class="form-body">
        <label class="lbl" for="${ctl.id + '-d'}">${T.jumpDate}</label>
        <input class="input" id="${ctl.id + '-d'}" type="date" value="${ctl.data.date}" data-input="jump-date">
        <p class="hint" aria-live="polite">${periodLabel(currentPeriodStart(new Date(ctl.data.date + 'T12:00:00'), ws()), ws())}</p>
        <div class="btn-row"><button type="button" class="btn secondary" data-action="jump-today">${T.today}</button><button type="button" class="btn primary" data-action="jump-go">${T.jumpGo}</button></div>
      </div>`,
    inputs: {
      'jump-date': (el, ev, ctl, type) => {
        if (!el.value) return;
        ctl.data.date = el.value;
        if (type === 'change') ctl.render();
      },
    },
    actions: {
      'jump-today': (el, ev, ctl) => {
        ctl.close('today');
        actions.today();
      },
      'jump-go': (el, ev, ctl) => {
        const d = new Date(ctl.data.date + 'T12:00:00');
        if (Number.isNaN(d.getTime())) return;
        ctl.close('go');
        app.ui.start = currentPeriodStart(d, ws());
        app.ui.focusKey = 'jump';
        requestRender();
      },
    },
  });
}

// ---------- Wochenaktionen ----------

function openWeekActions() {
  const start = app.ui.start;
  const empty = isPeriodEmpty(app.state, start);
  const canUndoImport = !!app.ui.lastUndo?.isImport;
  const dis = empty ? html`disabled aria-describedby="wa-empty"` : '';
  openDialog({
    kind: app.ui.layout === 'compact' ? 'sheet' : 'popover',
    className: 'week-actions',
    render: (ctl) => html`
      <div class="sheet-h"><span></span><h2 id="${ctl.titleId}" tabindex="-1">${T.weekActions}</h2><button type="button" class="btn ghost" data-action="dlg-close">${T.done}</button></div>
      ${empty ? html`<p class="sheet-sub" id="wa-empty">${T.weekEmpty}</p>` : ''}
      <div class="action-list">
        <button type="button" class="act" data-action="wa" data-key="export" ${dis}>${ic('i-kalender')}<span>${T.actExport}</span></button>
        <button type="button" class="act" data-action="wa" data-key="copy">${ic('i-kopieren')}<span>${T.actCopy}</span></button>
        <button type="button" class="act" data-action="wa" data-key="save" ${dis}>${ic('i-vorlage-plus')}<span>${T.actSaveTpl}</span></button>
        <button type="button" class="act" data-action="wa" data-key="apply">${ic('i-vorlage')}<span>${T.actApplyTpl}</span></button>
        <button type="button" class="act" data-action="wa" data-key="manage">${ic('i-vorlage')}<span>${T.actManageTpl}</span>${ic('i-chev-r', 's end')}</button>
        ${canUndoImport ? html`<button type="button" class="act" data-action="wa" data-key="undo">${ic('i-undo')}<span>${T.actUndoImport}</span></button>` : ''}
        <hr>
        <button type="button" class="act danger" data-action="wa" data-key="clear" ${dis}>${ic('i-leeren')}<span>${T.actClear}</span></button>
      </div>`,
    actions: {
      wa: (el, ev, ctl) => {
        const k = el.dataset.key;
        ctl.close(k);
        if (k === 'export') openCalendar();
        else if (k === 'copy') openCopy();
        else if (k === 'save') openSaveTemplate();
        else if (k === 'apply') openApplyTemplate();
        else if (k === 'manage') navigate('#/vorlagen');
        else if (k === 'undo') undo();
        else if (k === 'clear') clearWeek();
      },
    },
  });
}

async function clearWeek() {
  const start = app.ui.start;
  const kw = periodShort(start, ws());
  const range = isDefaultWeekStart(ws()) ? '' : periodRangeShort(start, ws()); // T-04
  const r = await confirmDialog({ title: T.clearTitle(kw, range), text: T.clearText, extra: T.clearCalHint, buttons: [{ key: 'clear', label: T.clearOk, kind: 'danger' }] });
  if (r !== 'clear') return;
  commit((s) => clearPeriod(s, start), { undoLabel: T.cleared(kw), focusKey: 'actions' });
}




function openCopy() {
  const from = app.ui.start;
  openDialog({
    kind: 'dialog',
    data: { target: 'next', other: addPeriods(from, 2), otherMin: addPeriods(from, -52), otherMax: addPeriods(from, 52), mode: null },
    render: (ctl) => {
      const to = ctl.data.target === 'next' ? addPeriods(from, 1) : ctl.data.other;
      const n = filledCount(getPeriodItems(app.state, to));
      const same = to === from;
      const needMode = n > 0 && !same;
      const ready = !same && (!needMode || ctl.data.mode);
      return html`
        <h2 class="dlg-title" id="${ctl.titleId}" tabindex="-1">${T.copyTitle}</h2>
        <div class="form-sec"><span class="lbl">${T.copyTarget}</span>
          ${seg('target', T.copyTarget, [['next', T.copyNext], ['other', T.copyOther]], ctl.data.target, 'target')}
          ${ctl.data.target === 'other' ? weekPicker(ctl, 'other') : html`<p class="hint">${periodLabel(to, ws())}</p>`}
        </div>
        ${
          needMode
            ? html`<div class="form-sec"><p class="hint warn">${T.copyTargetFilled(periodShort(to, ws()), n)}</p>
                ${seg('mode', T.copyMode, [['replace', T.replace], ['append', T.append]], ctl.data.mode, 'mode')}</div>`
            : ''
        }
        <div class="dlg-actions">
          <button type="button" class="btn tonal" data-action="dlg-close">${T.cancel}</button>
          <button type="button" class="btn primary" data-action="do-copy" ${ready ? '' : html`aria-disabled="true" aria-describedby="${ctl.id}-why"`}>${T.copyOk}</button>
        </div>
        ${!ready && needMode ? html`<p class="hint" id="${ctl.id + '-why'}">${T.chooseMode}</p>` : ''}`;
    },
    actions: {
      ...weekPickerActions,
      target: (el, ev, ctl) => {
        ctl.data.target = el.dataset.value;
        ctl.data.mode = null;
        ctl.render();
      },
      mode: (el, ev, ctl) => {
        ctl.data.mode = el.dataset.value;
        ctl.render();
      },
      'do-copy': (el, ev, ctl) => {
        const to = ctl.data.target === 'next' ? addPeriods(from, 1) : ctl.data.other;
        const mode = ctl.data.mode || 'replace';
        ctl.close('copy');
        const kw = periodShort(to, ws());
        commit((s) => copyPeriod(s, from, to, mode), {
          toastText: T.copied(kw),
          toastOpts: {
            action: T.goToWeek,
            onAction: () => {
              app.ui.start = to;
              app.ui.focusKey = 'actions';
              requestRender();
            },
          },
        });
      },
    },
  });
}


function openSaveTemplate() {
  const start = app.ui.start;
  nameDialog({
    title: T.saveTplTitle,
    value: T.tplSuggest(periodShort(start, ws())),
    onSave: (name, ctl) => {
      const lists = getPeriodItems(app.state, start);
      const r = saveTemplate(structuredClone(app.state), name, lists);
      if (r.error === 'name') return T.tplNameInvalid;
      if (r.error === 'exists') {
        confirmDialog({ title: T.overwriteTitle(r.existing.name), buttons: [{ key: 'ow', label: T.overwrite, kind: 'danger' }] }).then((res) => {
          if (res !== 'ow') return;
          ctl.close('saved');
          commit((s) => saveTemplate(s, name, lists, { overwrite: true }), { toastText: T.tplSaved(r.existing.name) });
        });
        return '';
      }
      ctl.close('saved');
      commit((s) => saveTemplate(s, name, lists), { toastText: T.tplSaved(r.template.name) });
      return '';
    },
  });
}

export function openApplyTemplate(start = app.ui.start, presetId = null) {
  const apply = (id, mode, ctl) => {
    const t = templateById(app.state, id);
    ctl?.close('applied');
    commit((s) => applyTemplate(s, id, start, mode), { undoLabel: T.tplApplied(t.name), focusKey: 'actions' });
    if (presetId) {
      app.ui.start = start;
      navigate('#/woche');
    }
  };
  const empty = isPeriodEmpty(app.state, start);
  if (presetId && empty) return apply(presetId, 'replace', null);
  openDialog({
    kind: 'dialog',
    data: { chosen: presetId },
    render: (ctl) => {
      if (ctl.data.chosen) {
        const t = templateById(app.state, ctl.data.chosen);
        return html`<h2 class="dlg-title" id="${ctl.titleId}" tabindex="-1">${T.applyTplTitle}</h2>
          <p class="dlg-text"><b>${q(t.name)}</b></p>
          <p class="dlg-text">${T.notEmpty(periodShort(start, ws()))}</p>
          <div class="dlg-actions many">
            <button type="button" class="btn tonal" data-action="dlg-close">${T.cancel}</button>
            <button type="button" class="btn secondary" data-action="mode" data-mode="append">${T.append}</button>
            <button type="button" class="btn primary" data-action="mode" data-mode="replace">${T.replace}</button>
          </div>`;
      }
      return html`<h2 class="dlg-title" id="${ctl.titleId}" tabindex="-1">${T.applyTplTitle}</h2>
        ${
          app.state.templates.length
            ? html`<div class="rows">${app.state.templates.map(
                (t) => html`<button type="button" class="row tpl" data-action="choose" data-id="${t.id}"><span class="nm"><b>${t.name}</b><span class="sub">${T.filledFields(filledCount(t.meals))}</span></span>${ic('i-chev-r', 's')}</button>`,
              )}</div>`
            : html`<p class="dlg-text">${T.noTemplatesText}</p>`
        }
        <div class="dlg-actions"><button type="button" class="btn tonal" data-action="dlg-close">${T.cancel}</button></div>`;
    },
    actions: {
      choose: (el, ev, ctl) => {
        if (isPeriodEmpty(app.state, start)) apply(el.dataset.id, 'replace', ctl);
        else {
          ctl.data.chosen = el.dataset.id;
          ctl.render();
          ctl.el.querySelector('h2')?.focus();
        }
      },
      mode: (el, ev, ctl) => apply(ctl.data.chosen, el.dataset.mode, ctl),
    },
  });
}

export { entryCount };
