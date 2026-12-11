// Drucken (design.md 5.6): Wochenraster, Kärtchen (Exemplare pro Gericht), Wochenübersicht mit Vorschau.
import { html, raw } from '../../html.js';
import { CATEGORIES } from '../../categories.js';
import { SHEET } from '../../layout.js';
import { cardPageCount, overviewColumns, printJob } from '../../print.js';
import { addPeriods, alignStart, isDefaultWeekStart, periodLabel, periodShort, shoppingLabel, shoppingSlot, weekStartLabel } from '../../planweek.js';
import { dishById, effectiveMeal, freeCardCount, getPeriodItems, isPeriodEmpty, previewBlanks, reserveBlanks, sortedDishes } from '../../store.js';
import { T, rangeList, q } from '../../texts.js';
import { platform } from '../../platform.js';
import { app, commit, requestRender } from '../state.js';
import { openDialog } from '../dialogs.js';
import { runPrint } from '../print-run.js';
import { openPrintHelp } from '../print-help.js';
import { toast } from '../toast.js';
import { glyph, ic } from '../icons.js';
import { navigate } from '../router.js';
import { autoGuide, openGuide } from '../guide.js';
import { seg, weekPicker } from '../components.js';
import { filterPills } from '../picker.js';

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
  p.overviewStart = p.overviewStart ? alignStart(p.overviewStart, ws()) : app.ui.start;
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
  const lookup = (date, meal) =>
    effectiveMeal(app.state, date, meal)
      .map((id) => dishById(app.state, id))
      .filter(Boolean)
      .map((d) => ({ name: d.name, cat: d.cat }));
  return overviewColumns(alignStart(start, ws()), ws(), lookup);
}

/** Einkaufszeitpunkt für Druckkopf und Erklärblatt («Freitag Nachmittag») oder null. */
function shopText() {
  const t = shoppingSlot(app.state.settings);
  return t ? shoppingLabel(t) : null;
}

/** Erklärblatt (visuelle-hilfen.md § 2.2), nur bei Wochenbeginn ≠ Montag Mittag. */
function guideJob() {
  // U-21: Beispielgericht mit seiner Kärtchen-Nummer (Spaghetti Bolognese, sonst erstes Gericht mit Nummer)
  const ds = app.state.dishes.filter((d) => Number.isInteger(d.card));
  const d = ds.find((x) => x.name === T.gSample) || ds[0];
  return printJob('guide', { weekStart: ws(), shop: shopText(), sample: d ? { card: d.card, name: d.name, cat: d.cat } : null });
}

/** preview: nur den sichtbaren Bogen erzeugen (R-08); alle Seiten erst in der Aktion «Drucken». */
function currentJob(p, preview = false) {
  if (p.kind === 'raster') return printJob('raster', { weekStart: ws(), shop: shopText() });
  if (p.kind === 'overview') return printJob('overview', overviewData(p.overviewStart));
  const blanks = p.blanksOn ? previewBlanks(app.state, p.blankCount) : [];
  const items = cardItems(p, blanks);
  const only = preview ? Math.max(0, Math.min(p.sheet, cardPageCount(items.length) - 1)) : null;
  return { ...printJob('cards', { items, only }), blanks };
}

function stepper(label, value, min, max, actionKey, data, names, { inputName, inputKey, disabled = false } = {}) {
  const fk = (x) => `${actionKey}-${x}-${label}`;
  return html`<div class="stepper" role="group" aria-label="${label}">
    <button type="button" aria-label="${names[0]}" data-action="${actionKey}" data-repeat data-delta="-1" ${data} ${value <= min || disabled ? html`disabled` : ''} data-focus-key="${fk('dec')}">${ic('i-minus', 's')}</button>
    <input type="number" class="num-in${value >= 2 && actionKey === 'count' ? ' many' : ''}" inputmode="numeric" min="${min}" max="${max}" step="1" value="${value}" aria-label="${inputName}" data-input="${inputKey}" ${data} ${disabled ? html`disabled` : ''} data-focus-key="${fk('in')}">
    <button type="button" aria-label="${names[1]}" data-action="${actionKey}" data-repeat data-delta="1" ${data} ${value >= max || disabled ? html`disabled` : ''} data-focus-key="${fk('inc')}">${ic('i-plus', 's')}</button>
  </div>`;
}

const lower = (x) => x.toLocaleLowerCase('de-CH');

function cardsOptions(p, job) {
  const free = freeCardCount(app.state);
  const blanksPreview = job.blanks;
  const q = (p.query || '').trim();
  return html`
    <div class="quick">
      <button type="button" class="btn secondary" data-action="all" data-n="1" data-focus-key="all-1">${T.allTo(1)}</button>
      <button type="button" class="btn secondary" data-action="all" data-n="0" data-focus-key="all-0">${T.allTo(0)}</button>
      <button type="button" class="btn secondary wide" data-action="take-counts" data-focus-key="take-counts">${ic('i-vorlage', 's')}${T.takeCounts}</button>
    </div>
    ${p.filter || q ? html`<p class="hint">${T.appliesToAll}</p>` : ''}
    <div class="box">
      <div class="opt blanks-row">
        <label class="check"><input type="checkbox" data-input="blanks-on" ${p.blanksOn ? html`checked` : ''}><span>${T.blanks}</span></label>
        ${stepper(T.blanks, p.blankCount, 1, SHEET.perPage, 'blanks', '', [T.fewerBlanks, T.moreBlanks], { inputName: T.blankCount, inputKey: 'blank-count', disabled: !p.blanksOn })}
      </div>
    </div>
    ${
      p.blanksOn && blanksPreview.length
        ? html`<div class="note info">${glyph('blank')}<span>${T.blankInfo(rangeList(blanksPreview))}${free < 20 ? ' ' + T.fewFree(free) : ''}</span></div>`
        : ''
    }
    ${p.reserved ? html`<p class="note ok">${ic('i-check', 's')}<span>${T.reserved(rangeList(p.reserved))}</span></p>` : ''}
    <div class="search">${ic('i-suche', 's')}<input type="search" aria-label="${T.search}" placeholder="${T.search}" data-input="psearch" data-focus-key="psearch" autocomplete="off" value="${p.query || ''}"></div>
    ${filterPills(p.filter)}
    <div class="box dish-counts" data-region="counts">${countsList(p)}</div>`;
}

function countsList(p) {
  const q = lower((p.query || '').trim());
  const visible = sortedDishes(app.state).filter((d) => (!p.filter || d.cat === p.filter) && (!q || lower(d.name).includes(q)));
  const rows = (d) => {
    if (d.card === null)
      return html`<div class="opt dish-opt disabled" data-cat="${d.cat}" aria-disabled="true"><span class="sw" aria-hidden="true"></span><span class="nm">${d.name}</span><span class="n">${T.notPrintable}</span></div>`;
    const n = p.counts[d.id] || 0;
    return html`<div class="opt dish-opt${n ? '' : ' zero'}" data-cat="${d.cat}"><span class="sw" aria-hidden="true"></span><span class="nm">${d.name}<small>${T.cardNo(d.card)}</small></span>
      ${stepper(d.name, n, 0, MAX_COPIES, 'count', html`data-id="${d.id}"`, [T.fewerOf(d.name), T.moreOf(d.name)], { inputName: T.countOf(d.name), inputKey: 'count' })}</div>`;
  };
  return html`${CATEGORIES.map((c) => {
    const l = visible.filter((d) => d.cat === c.key);
    const cards = l.reduce((n, d) => n + (d.card !== null ? p.counts[d.id] || 0 : 0), 0);
    return l.length ? html`<h3 class="l-sec" data-cat="${c.key}">${glyph(c.key)}<span>${c.label}</span><span class="n">${T.secCount(l.length, cards)}</span></h3>${l.map(rows)}` : '';
  })}${visible.length ? '' : html`<p class="empty-t">${T.noResult}</p>`}`;
}

function countsFrom(lists) {
  const counts = {};
  for (const d of printable()) counts[d.id] = 0;
  let noCard = 0;
  for (const l of lists) for (const id of l) {
    if (id in counts) counts[id] = Math.min(MAX_COPIES, counts[id] + 1);
    else if (dishById(app.state, id)) noCard++;
  }
  return { counts, noCard, total: Object.values(counts).reduce((a, b) => a + b, 0), dishes: Object.values(counts).filter(Boolean).length };
}

/** Anzahlen setzen mit Toast «Rückgängig» (die Anzahlen sind Handarbeit). */
function setCounts(next, text) {
  const p = pu();
  const prev = { ...p.counts };
  p.counts = next;
  requestRender();
  toast(text, {
    action: T.undo,
    onAction: () => {
      pu().counts = prev;
      requestRender();
    },
  });
}

function openTakeCounts() {
  openDialog({
    kind: 'sheet',
    className: 'take-counts',
    data: { src: 'week', week: app.ui.start, weekMin: addPeriods(app.ui.start, -52), weekMax: addPeriods(app.ui.start, 52), tpl: app.state.templates[0]?.id || null },
    render: (ctl) => {
      const d = ctl.data;
      const lists = d.src === 'week' ? getPeriodItems(app.state, d.week) : app.state.templates.find((t) => t.id === d.tpl)?.meals || [];
      const r = countsFrom(lists);
      const entries = lists.reduce((n, l) => n + l.length, 0);
      const filled = lists.filter((l) => l.length).length;
      const empty = entries === 0;
      return html`
        <div class="sheet-h"><button type="button" class="btn ghost" data-action="dlg-close">${T.cancel}</button><h2 id="${ctl.titleId}" tabindex="-1">${T.takeCountsTitle}</h2><span></span></div>
        <div class="form-body">
          <p class="dlg-text">${T.takeCountsText}</p>
          ${seg('src', T.takeCountsSrc, [['week', T.overviewWeek], ['tpl', T.templateWord]], d.src, 'src')}
          ${
            d.src === 'week'
              ? html`<div class="weekpick">
                  <button type="button" class="icon-btn" aria-label="${T.prevWeek}" data-action="tc-week" data-delta="-1" ${d.week <= d.weekMin ? html`disabled` : ''}>${ic('i-chev-l')}</button>
                  <span class="wp-l" aria-live="polite">${periodLabel(d.week, ws())}</span>
                  <button type="button" class="icon-btn" aria-label="${T.nextWeek}" data-action="tc-week" data-delta="1" ${d.week >= d.weekMax ? html`disabled` : ''}>${ic('i-chev-r')}</button>
                </div>`
              : html`<div class="catpick" role="radiogroup" aria-label="${T.templateWord}">${app.state.templates.map(
                  (t) => html`<label class="catopt"><input type="radio" name="${ctl.id + '-tpl'}" value="${t.id}" data-input="tc-tpl" ${t.id === d.tpl ? html`checked` : ''}><span>${t.name}<small class="sub">${T.filledEntries(filled && t.id === d.tpl ? filled : t.meals.filter((l) => l.length).length, t.meals.reduce((n, l) => n + l.length, 0))}</small></span><span class="radio" aria-hidden="true"></span></label>`,
                )}</div>`
          }
          ${d.src === 'week' ? html`<p class="hint">${T.filledEntries(filled, entries)}</p>` : ''}
          <p class="result" role="status"><b>${empty ? (d.src === 'week' ? T.weekEmpty : T.templateEmpty) : T.takeCountsResult(r.total, r.dishes)}</b></p>
          ${r.noCard ? html`<p class="hint">${T.noCardNotPrinted(r.noCard)}</p>` : ''}
          <p class="hint">${T.takeCountsFoot}</p>
          <button type="button" class="btn primary block" data-action="tc-apply" ${empty ? html`disabled` : ''}>${T.apply}</button>
        </div>`;
    },
    actions: {
      src: (el, ev, ctl) => {
        ctl.data.src = el.dataset.value;
        ctl.render();
      },
      'tc-week': (el, ev, ctl) => {
        ctl.data.week = addPeriods(ctl.data.week, Number(el.dataset.delta));
        ctl.render();
      },
      'tc-apply': (el, ev, ctl) => {
        const d = ctl.data;
        const lists = d.src === 'week' ? getPeriodItems(app.state, d.week) : app.state.templates.find((t) => t.id === d.tpl)?.meals || [];
        const r = countsFrom(lists);
        const from = d.src === 'week' ? periodShort(d.week, ws()) : q(app.state.templates.find((t) => t.id === d.tpl).name);
        ctl.close('ok');
        setCounts(r.counts, T.takenFrom(from, r.total));
      },
    },
    inputs: {
      'tc-tpl': (el, ev, ctl, type) => {
        if (type !== 'change') return;
        ctl.data.tpl = el.value;
        ctl.render();
      },
    },
  });
}

export function render(route) {
  const p = pu();
  if (route.parts[0] && KINDS[route.parts[0]]) p.kind = KINDS[route.parts[0]];
  const job = currentJob(p, true);
  const pages = job.pages.length;
  if (p.sheet >= pages) p.sheet = Math.max(0, pages - 1);
  const empty = p.kind === 'overview' && isPeriodEmpty(app.state, p.overviewStart);
  const disabled = (p.kind === 'cards' && job.count === 0) || empty || !platform.canPrint();
  let summary;
  let summary2 = '';
  if (p.kind === 'cards') {
    summary = job.count ? T.cardsSummary(job.count, pages) : T.zeroCards;
    const dishesN = printable().filter((d) => p.counts[d.id] > 0).length;
    summary2 = job.count ? T.cardsSummary2(dishesN, job.blanks.length) : T.zeroCardsWhy;
    if (pages >= 4) summary2 += ' ' + T.manySheets(pages);
  }
  else if (p.kind === 'raster') summary = T.rasterSummary;
  else summary = periodLabel(p.overviewStart, ws());
  const orient = job.orientation === 'portrait' ? T.a4port : T.a4land;

  const header = html`<div class="page-h"><h1 tabindex="-1">${T.printTitle}</h1>
    <div class="spacer"></div><button type="button" class="btn ghost" data-action="guide" data-focus-key="guide">${ic('i-frage', 's')}<span>${T.guideBtn}</span></button></div>`;
  const opts = html`
    ${seg('kind', T.printWhat, [['raster', T.kindRaster], ['cards', T.kindCards], ['overview', T.kindOverview]], p.kind, 'kind')}
    ${
      p.kind === 'raster'
        ? html`<p class="lead">${isDefaultWeekStart(ws()) ? T.rasterText : T.rasterTextWs(weekStartLabel(ws()))}</p><p class="note info">${ic('i-info', 's')}<span>${T.rasterNewHint}</span></p>${
            isDefaultWeekStart(ws()) ? '' : html`<p class="guide-sheet"><button type="button" class="btn ghost" data-action="print-guide" data-focus-key="print-guide">${ic('i-drucken', 's')}${T.printGuideSheet}</button><span class="hint">${T.printGuideSheetHint}</span></p>`
          }`
        : ''
    }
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
    ${platform.canPrint() ? html`<p class="print-trouble"><button type="button" class="btn ghost" data-action="print-help" data-focus-key="print-help">${T.printTrouble}</button></p>` : ''}
    <div class="actionbar print-bar">
      <span class="why sum" role="status"><b>${summary}</b>${summary2 ? html`<small>${summary2}</small>` : ''}</span>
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

export const regions = { counts: () => countsList(pu()) };

export function afterRender() {
  platform.preparePrint(); // E-D64: Druckrahmen (Desktop) bereitstellen, damit «Drucken» synchron im Klick druckt
  autoGuide('print');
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
  guide: () => openGuide('print'),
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
    const n = Number(el.dataset.n);
    const next = {};
    for (const d of printable()) next[d.id] = n;
    app.ui.focusKey = el.dataset.focusKey;
    setCounts(next, n ? T.allSet(1) : T.allSet(0));
  },
  'take-counts': () => openTakeCounts(),
  filter: (el) => {
    pu().filter = el.dataset.cat || null;
    requestRender();
  },
  blanks: (el) => {
    const p = pu();
    p.blankCount = Math.max(1, Math.min(SHEET.perPage, p.blankCount + Number(el.dataset.delta)));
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
  // E-D51: synchron bis window.print (keine await/rAF), sonst verliert Safari die Nutzeraktivierung
  print: () => printNow(),
  'print-help': () => openPrintHelp(helpOpts()),
  // Erklärblatt: eigener Druckauftrag A4 hoch (P-01), synchron im Klick (E-D51)
  'print-guide': () => runPrint(guideJob(), { onNoDialog: () => app.ui.route.name === 'drucken' && openPrintHelp({ getJob: guideJob, printAgain: (f) => runPrint(guideJob(), { onNoDialog: f }) }) }),
};

function helpOpts() {
  return { getJob: () => currentJob(pu()), printAgain: (onNoDialog) => printNow(onNoDialog) };
}

/** Druckt den aktuellen Auftrag; ohne Druckdialog öffnet sich der Ausweg (bzw. onNoDialog aus der Druckansicht). */
function printNow(onNoDialog = null) {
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
  const printed = job;
  runPrint(job, { onNoDialog: onNoDialog || (() => app.ui.route.name === 'drucken' && openPrintHelp({ ...helpOpts(), getJob: () => printed })) });
}

export const inputs = {
  count: (el, ev, type) => {
    if (type !== 'change') return;
    const v = el.value.trim() === '' ? 0 : Math.round(Number(el.value));
    pu().counts[el.dataset.id] = Number.isFinite(v) ? Math.max(0, Math.min(MAX_COPIES, v)) : 0;
    app.ui.focusKey = el.dataset.focusKey;
    requestRender();
  },
  'blank-count': (el, ev, type) => {
    if (type !== 'change') return;
    const v = Math.round(Number(el.value));
    pu().blankCount = Number.isFinite(v) ? Math.max(1, Math.min(SHEET.perPage, v)) : 6;
    app.ui.focusKey = el.dataset.focusKey;
    requestRender();
  },
  psearch: (el, ev, type, refresh) => {
    if (type !== 'input') return;
    pu().query = el.value;
    refresh('counts');
  },
  'blanks-on': (el, ev, type) => {
    if (type !== 'change') return;
    pu().blanksOn = el.checked;
    requestRender();
  },
};

