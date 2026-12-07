// Drucken (design.md 5.6): Wochenraster, Kärtchen (Exemplare pro Gericht), Wochenübersicht mit Vorschau.
import { html, raw } from '../../html.js';
import { CATEGORIES } from '../../categories.js';
import { SHEET } from '../../layout.js';
import { printJob } from '../../print.js';
import { dayLabel, parseIso, WEEKDAYS } from '../../dates.js';
import { addDaysIso, addPeriods, gridCells, periodLabel, WEEKDAYS_SHORT } from '../../planweek.js';
import { dishById, effectiveMeal, freeCardCount, getPeriodItems, isPeriodEmpty, previewBlanks, reserveBlanks, sortedDishes } from '../../store.js';
import { T, rangeList } from '../../texts.js';
import { platform } from '../../platform.js';
import { app, commit, requestRender } from '../state.js';
import { openDialog } from '../dialogs.js';
import { runPrint } from '../print-run.js';
import { toast } from '../toast.js';
import { glyph, ic } from '../icons.js';
import { navigate } from '../router.js';
import { seg, weekPicker } from './week.js';

const KINDS = { raster: 'raster', kaertchen: 'cards', uebersicht: 'overview' };
const ROUTE = { raster: 'raster', cards: 'kaertchen', overview: 'uebersicht' };
const MAX_COPIES = 20;
const ws = () => app.state.settings.weekStart;

function pu() {
  const p = (app.ui.print ||= { kind: 'raster', counts: null, blanksOn: false, blankCount: 6, sheet: 0, overviewStart: null, reserved: null });
  if (!p.counts) {
    p.counts = {};
    for (const d of app.state.dishes) if (d.card !== null) p.counts[d.id] = 1;
  }
  for (const id of Object.keys(p.counts)) if (!dishById(app.state, id)) delete p.counts[id];
  for (const d of app.state.dishes) if (d.card !== null && !(d.id in p.counts)) p.counts[d.id] = 1; // neue Gerichte
  if (!p.overviewStart) p.overviewStart = app.ui.start;
  return p;
}

export const title = () => T.printTitle;

const printable = () => app.state.dishes.filter((d) => d.card !== null).sort((a, b) => a.card - b.card);

function cardItems(p, blanks) {
  const items = [];
  for (const d of printable()) {
    const n = p.counts[d.id] || 0;
    for (let i = 0; i < n; i++) items.push({ card: d.card, name: d.name, cat: d.cat });
  }
  for (const b of blanks) items.push({ card: b, blank: true });
  return items;
}

function overviewData(start) {
  const cells = gridCells(start, ws());
  const columns = [];
  for (let col = 0; col < 7; col++) {
    const date = addDaysIso(start, col);
    const c = { day: WEEKDAYS[(ws().day + col) % 7], date: dayLabel(parseIso(date)) };
    for (const meal of ['M', 'A']) {
      const cell = cells.find((x) => x.col === col && x.meal === meal);
      c[meal] = effectiveMeal(app.state, cell.date, meal)
        .map((id) => dishById(app.state, id))
        .filter(Boolean)
        .map((d) => ({ name: d.name, cat: d.cat }));
      if (cell.wrapped) c['note' + meal] = `${T.lunch}: ${WEEKDAYS_SHORT[cell.weekday]} ${dayLabel(parseIso(cell.date))}`;
    }
    columns.push(c);
  }
  return { title: periodLabel(start, ws()), columns };
}

function currentJob(p) {
  if (p.kind === 'raster') return printJob('raster', { weekStart: ws() });
  if (p.kind === 'overview') return printJob('overview', overviewData(p.overviewStart));
  const blanks = p.blanksOn ? previewBlanks(app.state, p.blankCount) : [];
  return { ...printJob('cards', { items: cardItems(p, blanks) }), blanks };
}

function stepper(label, value, min, max, actionKey, data, names) {
  return html`<div class="stepper" role="group" aria-label="${label}">
    <button type="button" aria-label="${names[0]}" data-action="${actionKey}" data-delta="-1" ${data} ${value <= min ? html`disabled` : ''} data-focus-key="${actionKey + '-dec-' + label}">${ic('i-minus', 's')}</button>
    <output aria-live="polite">${value}</output>
    <button type="button" aria-label="${names[1]}" data-action="${actionKey}" data-delta="1" ${data} ${value >= max ? html`disabled` : ''} data-focus-key="${actionKey + '-inc-' + label}">${ic('i-plus', 's')}</button>
  </div>`;
}

function cardsOptions(p, job) {
  const list = sortedDishes(app.state);
  const free = freeCardCount(app.state);
  const blanksPreview = job.blanks;
  const rows = (d) => {
    if (d.card === null)
      return html`<div class="opt dish-opt disabled" data-cat="${d.cat}"><span class="sw" aria-hidden="true"></span><span class="nm">${d.name}</span><span class="n">${T.notPrintable}</span></div>`;
    const n = p.counts[d.id] || 0;
    return html`<div class="opt dish-opt${n ? '' : ' zero'}" data-cat="${d.cat}"><span class="sw" aria-hidden="true"></span><span class="nm">${d.name}<small>${T.cardNo(d.card)}</small></span>
      ${stepper(d.name, n, 0, MAX_COPIES, 'count', raw(`data-id="${d.id}"`), [T.fewerOf(d.name), T.moreOf(d.name)])}</div>`;
  };
  return html`
    <div class="quick" role="group" aria-label="${T.copiesQuick}">
      <button type="button" class="btn secondary small" data-action="all" data-n="1">${T.allTo(1)}</button>
      <button type="button" class="btn secondary small" data-action="all" data-n="0">${T.allTo(0)}</button>
      <button type="button" class="btn secondary small" data-action="from-week" ${isPeriodEmpty(app.state, app.ui.start) ? html`disabled` : ''}>${T.fromWeek}</button>
      <button type="button" class="btn secondary small" data-action="from-template" ${app.state.templates.length ? '' : html`disabled`}>${T.fromTemplate}</button>
    </div>
    <div class="box dish-counts" role="group" aria-label="${T.copiesPerDish}">
      ${CATEGORIES.map((c) => {
        const l = list.filter((d) => d.cat === c.key);
        return l.length ? html`<div class="l-sec" data-cat="${c.key}">${glyph(c.key)}<span>${c.label}</span></div>${l.map(rows)}` : '';
      })}
    </div>
    <div class="box">
      <div class="opt">
        <label class="check"><input type="checkbox" data-input="blanks-on" ${p.blanksOn ? html`checked` : ''}><span>${T.blanks}</span></label>
        ${stepper(T.blankCount, p.blankCount, 1, SHEET.perPage, 'blanks', '', [T.fewerBlanks, T.moreBlanks])}
      </div>
    </div>
    ${
      p.blanksOn && blanksPreview.length
        ? html`<div class="note info">${glyph('blank')}<span>${T.blankInfo(rangeList(blanksPreview))}${free < 20 ? ' ' + T.fewFree(free) : ''}</span></div>`
        : ''
    }
    ${p.reserved ? html`<p class="note ok" role="status">${ic('i-check', 's')}<span>${T.reserved(rangeList(p.reserved))}</span></p>` : ''}`;
}

export function render(route) {
  const p = pu();
  if (route.parts[0] && KINDS[route.parts[0]]) p.kind = KINDS[route.parts[0]];
  const job = currentJob(p);
  const pages = job.pages.length;
  if (p.sheet >= pages) p.sheet = Math.max(0, pages - 1);
  const empty = p.kind === 'overview' && isPeriodEmpty(app.state, p.overviewStart);
  const disabled = (p.kind === 'cards' && job.count === 0) || empty || !platform.canPrint();
  let summary;
  if (p.kind === 'cards') summary = T.cardsSummary(job.count, pages);
  else if (p.kind === 'raster') summary = T.rasterSummary;
  else summary = periodLabel(p.overviewStart, ws());
  const orient = job.orientation === 'portrait' ? T.a4port : T.a4land;

  const header = html`<div class="page-h"><h1 tabindex="-1">${T.printTitle}</h1>
    <div class="spacer"></div><a class="btn ghost" href="#/mehr/anleitung">${ic('i-info', 's')}<span>${T.guideShort}</span></a></div>`;
  const opts = html`
    ${seg('kind', T.printWhat, [['raster', T.kindRaster], ['cards', T.kindCards], ['overview', T.kindOverview]], p.kind, 'kind')}
    ${p.kind === 'raster' ? html`<p class="lead">${T.rasterText}</p>` : ''}
    ${p.kind === 'cards' ? cardsOptions(p, job) : ''}
    ${
      p.kind === 'overview'
        ? html`<div class="form-sec"><span class="lbl">${T.overviewWeek}</span>${weekPicker({ data: { ov: p.overviewStart } }, 'ov')}${empty ? html`<p class="hint">${T.weekEmpty}</p>` : ''}</div>`
        : ''
    }
    ${
      p.kind !== 'overview'
        ? html`<div class="note warn">${ic('i-warn', 's')}<span><b>${T.sizeHintStrong}</b> ${T.sizeHint}</span></div>`
        : ''
    }
    ${platform.canPrint() ? '' : html`<div class="banner error" role="alert">${ic('i-warn')}<p>${T.printUnavailable}</p></div>`}
    <div class="actionbar print-bar">
      <span class="why sum" aria-live="polite">${summary}</span>
      <button type="button" class="btn primary" data-action="print" ${disabled ? html`disabled` : ''} data-focus-key="print">${ic('i-drucken', 's')}${T.print}</button>
    </div>`;
  const preview = html`<section class="preview" aria-label="${T.preview}">
    <div class="pv-head"><span class="cap">${T.preview} · ${orient}</span>
      ${
        pages > 1
          ? html`<span class="pgnav"><button type="button" class="icon-btn" aria-label="${T.prevSheet}" data-action="sheet" data-delta="-1" ${p.sheet === 0 ? html`disabled` : ''}>${ic('i-chev-l', 's')}</button><span>${T.sheetOf(p.sheet + 1, pages)}</span><button type="button" class="icon-btn" aria-label="${T.nextSheet}" data-action="sheet" data-delta="1" ${p.sheet >= pages - 1 ? html`disabled` : ''}>${ic('i-chev-r', 's')}</button></span>`
          : ''
      }
    </div>
    <div class="pv-stage" role="img" aria-label="${T.previewOf(p.kind === 'cards' ? `${summary} ${orient}` : `${summary}, ${orient}`)}">
      ${pages ? html`<div class="pv-page ${job.orientation}">${raw(job.pages[p.sheet])}</div>` : html`<div class="pv-page ${job.orientation} blank-page"></div>`}
    </div>
  </section>`;
  return { header, main: html`<div class="print-layout"><div class="opts">${opts}</div>${preview}</div>` };
}

export function afterRender() {
  const stage = document.querySelector('.pv-stage');
  const page = stage?.querySelector('.pv-page');
  if (!stage || !page) return;
  const pw = page.classList.contains('portrait') ? 210 : 297;
  const ph = page.classList.contains('portrait') ? 297 : 210;
  const mm = 96 / 25.4;
  const avail = stage.clientWidth - 16;
  const maxH = Math.max(240, (app.ui.layout === 'compact' ? 300 : window.innerHeight - 260) - 8);
  const s = Math.min(avail / (pw * mm), maxH / (ph * mm), 1);
  page.style.transform = `scale(${s})`;
  page.style.width = pw + 'mm';
  page.style.height = ph + 'mm';
  stage.style.height = ph * mm * s + 16 + 'px';
}

export const actions = {
  kind: (el) => {
    pu().kind = el.dataset.value;
    pu().sheet = 0;
    app.ui.focusKey = 'kind-' + el.dataset.value;
    navigate('#/drucken/' + ROUTE[el.dataset.value]);
  },
  count: (el) => {
    const p = pu();
    const id = el.dataset.id;
    p.counts[id] = Math.max(0, Math.min(MAX_COPIES, (p.counts[id] || 0) + Number(el.dataset.delta)));
    app.ui.focusKey = el.dataset.focusKey;
    requestRender();
  },
  all: (el) => {
    const p = pu();
    for (const d of printable()) p.counts[d.id] = Number(el.dataset.n);
    requestRender();
  },
  'from-week': () => {
    const p = pu();
    setCountsFrom(getPeriodItems(app.state, app.ui.start));
    void p;
  },
  'from-template': () => {
    openDialog({
      kind: 'dialog',
      render: (ctl) => html`<h2 class="dlg-title" id="${ctl.titleId}" tabindex="-1">${T.fromTemplate}</h2>
        <div class="rows">${app.state.templates.map((t) => html`<button type="button" class="row tpl" data-action="tpl" data-id="${t.id}"><span class="nm">${t.name}</span>${ic('i-chev-r', 's')}</button>`)}</div>
        <div class="dlg-actions"><button type="button" class="btn tonal" data-action="dlg-close">${T.cancel}</button></div>`,
      actions: {
        tpl: (el, ev, ctl) => {
          const t = app.state.templates.find((x) => x.id === el.dataset.id);
          ctl.close('ok');
          setCountsFrom(t.meals);
        },
      },
    });
  },
  blanks: (el) => {
    const p = pu();
    p.blankCount = Math.max(1, Math.min(SHEET.perPage, p.blankCount + Number(el.dataset.delta)));
    p.blanksOn = true;
    app.ui.focusKey = el.dataset.focusKey;
    requestRender();
  },
  sheet: (el) => {
    pu().sheet += Number(el.dataset.delta);
    requestRender();
  },
  'wk-prev': () => {
    pu().overviewStart = addPeriods(pu().overviewStart, -1);
    requestRender();
  },
  'wk-next': () => {
    pu().overviewStart = addPeriods(pu().overviewStart, 1);
    requestRender();
  },
  print: async () => {
    const p = pu();
    let job = currentJob(p);
    if (p.kind === 'cards' && p.blanksOn && job.blanks.length) {
      let reserved = [];
      commit((s) => {
        reserved = reserveBlanks(s, p.blankCount);
      });
      p.reserved = reserved;
      job = { ...printJob('cards', { items: cardItems(p, reserved) }), blanks: reserved };
      toast(T.reserved(rangeList(reserved)));
    }
    await runPrint(job);
  },
};

function setCountsFrom(lists) {
  const p = pu();
  for (const d of printable()) p.counts[d.id] = 0;
  for (const l of lists) for (const id of l) if (id in p.counts || dishById(app.state, id)?.card != null) p.counts[id] = Math.min(MAX_COPIES, (p.counts[id] || 0) + 1);
  requestRender();
}

export const inputs = {
  'blanks-on': (el, ev, type) => {
    if (type !== 'change') return;
    pu().blanksOn = el.checked;
    requestRender();
  },
};

