// Scannen (design.md 5.5): Anleitung → Fortschritt → Fehler | Prüfansicht → Übernehmen.
import { html, toMarkup } from '../../html.js';
import { CATEGORIES, cat } from '../../categories.js';
import { CORNER_IDS, RASTER } from '../../layout.js';
import { analyze, applyReview, buildReview, errorMessage, mergeDetections, resolutionComplete, toResolveOf } from '../../scan-logic.js';
import { dishByCard, dishById, filledCount, getPeriodItems } from '../../store.js';
import { addPeriods, alignStart, currentPeriodStart, periodRangeShort, periodShort, cellToMeal, columnWeekdays, isDefaultWeekStart, MEAL_LABEL, mealLongDate, periodLabel, periodSpan, WEEKDAYS_SHORT } from '../../planweek.js';
import { T, CORNER_LABELS, cornerList } from '../../texts.js';
import { platform } from '../../platform.js';
import { app, commit, requestRender } from '../state.js';
import { scanFile } from '../scan-client.js';
import { drawOverlay } from '../overlay.js';
import { openDishPicker } from '../picker.js';
import { toast } from '../toast.js';
import { glyph, ic } from '../icons.js';
import { navigate } from '../router.js';
import { seg, weekPicker, weekPickerActions } from '../components.js';
import { openDialog } from '../dialogs.js';
import { autoGuide, openGuide } from '../guide.js';
import { today } from '../../clock.js';

const MAX_BYTES = 80 * 1024 * 1024;
const ws = () => app.state.settings.weekStart;
const sc = () => (app.ui.scan ||= { state: 'idle', lastPick: 'photos' });

export const title = () => (sc().state === 'review' ? T.reviewTitle : T.scanTitle);

function releaseScan() {
  const s = app.ui.scan;
  if (s?.abort) s.abort.abort();
  if (s?.display?.close) s.display.close();
  const c = document.getElementById('scan-canvas');
  if (c) c.width = c.height = 0;
}

/** Beim Verlassen der Ansicht: laufende Erkennung abbrechen, Bild freigeben (NFR-10). */
export function leave() {
  const s = app.ui.scan;
  if (!s) return;
  if (s.state === 'working') {
    releaseScan();
    app.ui.scan = { state: 'idle', lastPick: s.lastPick };
  }
}

export function reset() {
  const s = app.ui.scan;
  releaseScan();
  app.ui.scan = { state: 'idle', lastPick: s?.lastPick || 'photos' };
}

// ---------- Ablauf ----------

async function pick(kind) {
  const s = sc();
  s.lastPick = kind;
  const file = await platform.pickFile({ accept: 'image/*', capture: kind === 'camera' ? 'environment' : null });
  if (!file) return;
  await run(file);
}

function isImage(file) {
  return (file.type && file.type.startsWith('image/')) || /\.(jpe?g|png|heic|heif|webp|gif|bmp|tiff?)$/i.test(file.name || '');
}

async function run(file) {
  releaseScan();
  const lastPick = sc().lastPick;
  if (!isImage(file)) {
    app.ui.scan = { state: 'error', error: { code: 'not-image' }, lastPick };
    return requestRender();
  }
  if (file.size > MAX_BYTES) {
    app.ui.scan = { state: 'error', error: { code: 'unreadable' }, lastPick };
    return requestRender();
  }
  const abort = new AbortController();
  const s = (app.ui.scan = { state: 'working', phase: 'prepare', abort, lastPick });
  requestRender();
  try {
    const result = await scanFile(file, {
      signal: abort.signal,
      onProgress: (phase) => {
        if (app.ui.scan !== s) return;
        s.phase = phase;
        updateProgress();
      },
    });
    if (app.ui.scan !== s) {
      result.display?.close?.();
      return;
    }
    s.phase = 'analyze';
    updateProgress();
    const markers = mergeDetections(result.levels);
    const analysis = analyze(markers, { width: result.width, height: result.height });
    if (!analysis.ok) {
      result.display?.close?.();
      app.ui.scan = { state: 'error', error: analysis, lastPick };
      return requestRender();
    }
    const review = buildReview(analysis, app.state);
    const res = {};
    for (const c of review.toResolve) if (app.state.blanks.includes(c)) res[c] = { type: 'name', name: '', cat: 'haupt' };
    app.ui.scan = {
      state: 'review',
      lastPick,
      display: result.display,
      size: { width: result.width, height: result.height },
      analysis,
      review,
      res,
      open: {},
      target: 'this',
      other: addPeriods(app.ui.start, 2),
      mode: 'replace',
      focusTitle: true,
    };
    requestRender();
  } catch (err) {
    if (app.ui.scan !== s) return;
    if (err.code === 'aborted') return;
    app.ui.scan = { state: 'error', error: { code: err.code === 'decode' ? 'decode' : 'unreadable' }, lastPick };
    requestRender();
  }
}

function updateProgress() {
  const el = document.querySelector('[data-region="progress"]');
  if (el) el.innerHTML = toMarkup(progressList(sc().phase));
}

// ---------- Darstellung ----------

function progressList(phase) {
  const order = ['prepare', 'detect', 'analyze'];
  const cur = order.indexOf(phase);
  return html`<ol class="phases">${order.map((p, i) => {
    const state = i < cur ? 'done' : i === cur ? 'now' : 'todo';
    return html`<li class="${state}">${state === 'done' ? ic('i-check', 's') : html`<span class="dot" aria-hidden="true"></span>`}<span>${T.phases[p]}</span>
      ${state === 'now' ? html`<span class="bar" role="progressbar" aria-label="${T.progress}" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${i + 1}" aria-valuetext="${T.phases[p]}"><span></span></span>` : ''}</li>`;
  })}</ol>`;
}

function idleView() {
  return html`<div class="content scan-start">
    <p class="lead">${T.scanIntro}</p>
    <ol class="steps">${T.scanSteps.map((s, i) => html`<li><span class="num" aria-hidden="true">${i + 1}</span><span>${s}</span></li>`)}</ol>
    <div class="btn-row">
      <button type="button" class="btn primary" data-action="camera" data-focus-key="camera">${ic('i-kamera', 's')}${T.takePhoto}</button>
      <button type="button" class="btn secondary" data-action="photos" data-focus-key="photos">${ic('i-fotos', 's')}${T.pickPhoto}</button>
    </div>
    <p class="foot">${ic('i-schloss', 's')}<span>${T.photoPrivacy}</span></p>
    <p class="foot"><a class="foot-link" href="#/drucken/raster">${T.toPrint}</a></p>
  </div>`;
}

function workingView() {
  return html`<div class="content"><div class="card progress-card" aria-busy="true">
    <div data-region="progress">${progressList(sc().phase)}</div>
    <button type="button" class="btn secondary" data-action="abort" data-focus-key="abort">${T.cancel}</button>
  </div></div>`;
}

function cornerSketch(missing) {
  const pos = { 244: 'tl', 245: 'tr', 246: 'bl', 247: 'br' };
  return html`<div class="corners" role="img" aria-label="${T.cornerSketch(4 - missing.length, 4)}">
    ${CORNER_IDS.map((id) => {
      const miss = missing.includes(id);
      return html`<span class="c ${pos[id]}${miss ? ' miss' : ' ok'}">${ic(miss ? 'i-x' : 'i-check', 's')}<small>${miss ? T.cornerMissing : T.cornerFound}</small></span>`;
    })}
  </div>`;
}

function errorView() {
  const e = sc().error;
  const m = errorMessage(e);
  return html`<div class="content">
    <div class="banner error" role="alert">
      ${ic('i-warn')}
      <div><h2 class="b-title" tabindex="-1" id="scan-err">${m.title}</h2><p>${m.text}</p>${m.extra ? html`<p>${m.extra}</p>` : ''}</div>
    </div>
    ${e.code === 'missing-corners' ? cornerSketch(e.missing) : ''}
    ${e.code === 'old-grid' ? html`<p><a class="btn primary" href="#/drucken/raster" data-focus-key="old-grid-print">${ic('i-drucken', 's')}${T.toPrintRaster}</a></p>` : ''}
    <div class="btn-row">
      <button type="button" class="btn primary" data-action="again" data-focus-key="again">${ic('i-kamera', 's')}${T.newPhoto}</button>
      <button type="button" class="btn secondary" data-action="cancel" data-focus-key="cancel">${T.cancel}</button>
    </div>
    <button type="button" class="btn ghost" data-action="tips" data-focus-key="tips">${ic('i-info', 's')}${T.photoTips}</button>
  </div>`;
}

const targetStart = () => {
  const s = sc();
  if (s.target === 'next') return addPeriods(app.ui.start, 1);
  if (s.target === 'other') return (s.other = alignStart(s.other || addPeriods(app.ui.start, 2), ws()));
  return app.ui.start;
};

function pending() {
  const s = sc();
  return toResolveOf(s.review.slots).filter((c) => !resolutionComplete(s.res[c]));
}

function labelFor(card) {
  const s = sc();
  const d = dishByCard(app.state, card);
  if (d) return { text: d.name, unknown: false };
  const r = s.res[card];
  if (r && resolutionComplete(r)) {
    if (r.type === 'assign') return { text: dishById(app.state, r.dishId)?.name || T.unknownLabel(card), unknown: false };
    if (r.type === 'ignore') return { text: T.unknownLabel(card), unknown: true };
    return { text: r.name, unknown: false };
  }
  return { text: T.unknownLabel(card), unknown: true };
}

function resolveCard(card) {
  const s = sc();
  const r = s.res[card];
  const kind = app.state.blanks.includes(card) ? 'blank' : app.state.retired.includes(card) ? 'retired' : 'unknown';
  const done = resolutionComplete(r) && !s.open[card];
  const gid = `res-${card}`;
  if (done) {
    let main;
    let sub;
    if (r.type === 'ignore') main = T.resolvedIgnored(card);
    else if (r.type === 'assign') {
      const d = dishById(app.state, r.dishId);
      main = T.resolvedNew(card, d?.name || '');
      sub = T.assignInfo(d?.name || '', card, d?.card ?? null);
    } else {
      main = T.resolvedNew(card, r.name.trim());
      sub = T.resolvedNewSub(cat(r.cat).label);
    }
    return html`<div class="resolve done" role="group" aria-labelledby="${gid}">
      ${ic('i-check', 's ok')}<div class="r-txt"><b id="${gid}">${main}</b>${sub ? html`<span>${sub}</span>` : ''}</div>
      <button type="button" class="btn ghost" data-action="change" data-card="${card}" aria-label="${T.change + ' ' + T.unknownLabel(card)}">${T.change}</button>
    </div>`;
  }
  const nameForm = (type) => html`
    <label class="lbl" for="${'nm-' + card}">${T.name}</label>
    <input class="input" id="${'nm-' + card}" type="text" maxlength="80" autocomplete="off" data-input="res-name" data-card="${card}" data-type="${type}" value="${r?.type === type ? r.name : ''}" data-focus-key="${'nm-' + card}">
    <div class="minicats" role="radiogroup" aria-label="${T.category}">
      ${CATEGORIES.map(
        (c) => html`<label class="minicat" data-cat="${c.key}"><input type="radio" name="${'cat-' + card}" value="${c.key}" data-input="res-cat" data-card="${card}" ${(r?.cat || 'haupt') === c.key ? html`checked` : ''}>${glyph(c.key, 'xs')}<span>${c.label}</span></label>`,
      )}
    </div>
    <button type="button" class="btn secondary small" data-action="confirm" data-card="${card}">${T.confirmCard(card)}</button>`;
  if (kind === 'blank') {
    return html`<div class="resolve todo" role="group" aria-labelledby="${gid}">
      <h3 id="${gid}"><span class="qbadge" aria-hidden="true">?</span>${T.blankQuestion(card)}</h3>
      ${nameForm('name')}
    </div>`;
  }
  return html`<div class="resolve todo" role="group" aria-labelledby="${gid}">
    <h3 id="${gid}"><span class="qbadge" aria-hidden="true">?</span>${T.unknownCard(card)}</h3>
    ${kind === 'retired' ? html`<p class="hint">${T.retiredCard}</p>` : ''}
    ${
      r?.type === 'new'
        ? nameForm('new')
        : html`<div class="choices">
          <button type="button" class="btn secondary" data-action="assign" data-card="${card}">${ic('i-gerichte', 's')}${T.assignExisting}</button>
          <button type="button" class="btn secondary" data-action="as-new" data-card="${card}">${ic('i-plus', 's')}${T.createAsNew}</button>
          <button type="button" class="btn secondary" data-action="ignore" data-card="${card}">${ic('i-x', 's')}${T.ignore}</button>
        </div>`
    }
  </div>`;
}

function weekTable() {
  const s = sc();
  const cols = columnWeekdays(ws());
  const start = targetStart();
  const cell = (col, meal) => {
    const key = `${col}${meal}`;
    const entries = s.review.slots[key] || [];
    const target = cellToMeal(col, meal, start, ws());
    const mark = !isDefaultWeekStart(ws()) ? (target.index === 0 ? ' · ' + T.startMark : target.index === 13 ? ' · ' + T.endMark : '') : '';
    const dl = html`<small class="cell-date">${mealLongDate(target.date, target.meal)}${mark}</small>`; // T-07
    if (!entries.length) return html`${dl}<span class="empty-d">${T.noEntries}</span>`;
    return html`${dl}${entries.map((e, i) => {
      const l = labelFor(e.card);
      const d = e.kind === 'known' ? dishById(app.state, e.dishId) : null;
      return html`<span class="mini${l.unknown ? ' q' : ''}" ${d ? html`data-cat="${d.cat}"` : ''}>${l.unknown ? html`<span class="qbadge sm" aria-hidden="true">?</span>` : ''}<span>${l.text}</span><button type="button" class="mini-x" aria-label="${T.removeEntry(l.text)}" data-action="drop" data-slot="${key}" data-index="${i}">${ic('i-x', 'xs')}</button></span>`;
    })}${entries.length > RASTER.perField ? html`<span class="over">${T.overFull(entries.length)}</span>` : ''}`;
  };
  const cellBox = (col, meal) => {
    const t = cellToMeal(col, meal, start, ws());
    return html`<div role="cell" aria-label="${mealLongDate(t.date, t.meal)}">${cell(col, meal)}</div>`;
  };
  return html`<div class="wkgrid" role="table" aria-label="${T.recognizedWeek}">
    <div class="hd" role="columnheader"></div><div class="hd" role="columnheader">${MEAL_LABEL.M}</div><div class="hd" role="columnheader">${MEAL_LABEL.A}</div>
    ${cols.map((wd, col) => {
      const mM = cellToMeal(col, 'M', start, ws());
      return html`<div class="dl" role="rowheader">${WEEKDAYS_SHORT[wd]}${mM && mM.index === 13 ? html`<small>*</small>` : ''}</div>${cellBox(col, 'M')}${cellBox(col, 'A')}`;
    })}
  </div>`;
}

function panel() {
  const s = sc();
  const rv = s.review;
  const total = Object.values(rv.slots).reduce((n, l) => n + l.length, 0);
  const toName = toResolveOf(rv.slots);
  const open = pending();
  const start = targetStart();
  const filled = filledCount(getPeriodItems(app.state, start));
  const compact = app.ui.layout === 'compact';
  return html`
    ${compact ? '' : html`<div class="summary" role="status"><b>${T.recognized(total, toName.length)}</b><p>${rv.outsideCount ? T.outside(rv.outsideCount) + ' · ' : ''}${cornersLine()}</p>${cornersWarn()}</div>`}
    ${toName.length ? html`<h2 class="sec-t">${T.toName}</h2>${toName.map(resolveCard)}` : ''}
    <h2 class="sec-t">${T.recognizedWeek}</h2>
    <p class="hint span-l">${periodSpan(start, ws())}</p>
    ${weekTable()}
    <div class="formrow"><span class="lbl">${T.targetWeek}</span>
      ${seg('target', T.targetWeek, [['this', T.thisWeek], ['next', T.nextShort], ['other', T.otherShort]], s.target, 'target')}
    </div>
    ${s.target === 'other' ? weekPicker({ data: s }, 'other') : ''}
    <p class="hint">${T.targetInfo(periodLabel(start, ws()), filled)}</p>
    <div class="formrow"><span class="lbl">${T.existing}</span>
      ${seg('mode', T.existing, [['replace', T.replace], ['append', T.append]], s.mode, 'mode')}
    </div>
    ${compact ? '' : html`<div class="actionbar" data-region="actionbar">${actionbar(open)}</div>`}`;
}

/** iPhone (V-14): feste Aktionsleiste mit Ziel-Woche in einer Zeile und «Übernehmen» in voller Breite. */
/** Iteration 5: ab 2 Eckmarkern wird ausgewertet; fehlen welche, Hinweis in der Prüfansicht. */
function cornersLine() {
  const miss = sc().analysis?.missing || [];
  return miss.length ? T.cornersSome(4 - miss.length) : T.cornersOk;
}
function cornersWarn() {
  const miss = sc().analysis?.missing || [];
  return miss.length ? html`<p class="note warn corners-warn">${ic('i-warn', 's')}<span><b>${T.cornersCheck}</b> ${T.cornersCheckText(cornerList(miss))}</span></p>` : '';
}

function reviewBar() {
  const s = sc();
  const start = targetStart();
  // U-17: «diese/nächste Woche» nur, wenn es die aktuelle bzw. folgende Planwoche ist, sonst der Datumsbereich
  const cur = currentPeriodStart(today(), ws());
  const label = start === cur ? T.thisWeekShort : start === addPeriods(cur, 1) ? T.nextWeekShort : periodRangeShort(start, ws());
  return html`<div class="review-bar">
    <p class="target-line"><span>${T.targetLine(periodShort(start, ws()), label, s.mode === 'append' ? T.append.toLowerCase() : s.mode === 'replace' ? T.replace.toLowerCase() : T.modeOpen)}</span><button type="button" class="link-btn" data-action="target-sheet" data-focus-key="target-sheet" aria-label="${T.changeTarget}">${T.change}</button></p>
    <div data-region="actionbar" class="bar-actions">${actionbar()}</div>
  </div>`;
}

function openTargetSheet() {
  openDialog({
    kind: 'sheet',
    className: 'target-sheet',
    render: (ctl) => {
      const s = sc();
      return html`<div class="sheet-h"><span></span><h2 id="${ctl.titleId}" tabindex="-1">${T.targetWeek}</h2><button type="button" class="btn ghost" data-action="dlg-close">${T.done}</button></div>
      <div class="form-body">
        ${seg('target', T.targetWeek, [['this', T.thisWeek], ['next', T.nextShort], ['other', T.otherShort]], s.target, 'tw-target')}
        ${s.target === 'other' ? weekPicker({ data: s }, 'other') : ''}
        <p class="hint">${T.targetInfo(periodLabel(targetStart(), ws()), filledCount(getPeriodItems(app.state, targetStart())))}</p>
        <span class="lbl">${T.existing}</span>
        ${seg('mode', T.existing, [['replace', T.replace], ['append', T.append]], s.mode, 'tw-mode')}
      </div>`;
    },
    actions: {
      'tw-target': (el, ev, ctl) => {
        sc().target = el.dataset.value;
        ctl.render();
        requestRender();
      },
      'tw-mode': (el, ev, ctl) => {
        sc().mode = el.dataset.value;
        ctl.render();
        requestRender();
      },
      'wk-prev': (el, ev, ctl) => {
        sc().other = addPeriods(sc().other, -1);
        ctl.render();
        requestRender();
      },
      'wk-next': (el, ev, ctl) => {
        sc().other = addPeriods(sc().other, 1);
        ctl.render();
        requestRender();
      },
    },
  });
}

/** Dialog «Foto»: Vollbild mit Zoom (Zwei-Finger über den Browser, Doppeltipp schaltet 2×). */
function openPhoto() {
  const s = sc();
  openDialog({
    kind: 'dialog',
    className: 'photo-dlg',
    render: (ctl) => html`<div class="sheet-h"><span></span><h2 id="${ctl.titleId}" tabindex="-1">${T.photo}</h2><button type="button" class="btn ghost" data-action="dlg-close">${T.close}</button></div>
      <div class="photo-zoom"><canvas id="scan-canvas-big" role="img" aria-label="${T.overlayLabel(s.analysis.placed.length + (s.analysis.outside || []).length, (s.analysis.outside || []).length)}"></canvas></div>
      ${app.ui.layout === 'compact' ? html`<p class="photo-pick" role="status" aria-live="polite">${T.photoTapHint}</p>` : ''}`,
    afterOpen: (ctl) => {
      const c = ctl.el.querySelector('canvas');
      // B-06: auf dem iPhone Nummern gross, ein Tipp auf ein Kärtchen zeigt dessen Namen
      const compact = app.ui.layout === 'compact';
      const hits = c && s.display ? drawOverlay(c, s.display, s.size, s.analysis, labelFor, compact ? { numbersOnly: true, fontScale: 2 } : {}) : [];
      c?.addEventListener('dblclick', () => c.classList.toggle('zoomed'));
      if (compact && c) {
        c.addEventListener('click', (e) => {
          const r = c.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * c.width;
          const y = ((e.clientY - r.top) / r.height) * c.height;
          let best = null;
          for (const h of hits) {
            const d = Math.hypot(h.x - x, h.y - y);
            if (d <= h.r * 1.2 && (!best || d < best.d)) best = { ...h, d };
          }
          const out = ctl.el.querySelector('.photo-pick');
          if (out) out.textContent = best ? T.photoTapName(best.id, labelFor(best.id).text) : T.photoTapHint;
        });
      }
    },
  });
}

function actionbar(open = pending()) {
  return html`${open.length ? html`<span class="why" id="apply-why">${ic('i-info', 's')}${T.pending(open.length)}</span>` : html`<span class="why"></span>`}
    <button type="button" class="btn primary" data-action="apply" data-allow-disabled ${open.length ? html`aria-disabled="true" aria-describedby="apply-why"` : ''} data-focus-key="apply">${T.apply}</button>`;
}

function reviewView() {
  const s = sc();
  const n = s.analysis.placed.length;
  const nOut = (s.analysis.outside || []).length; // T-14: Kärtchen ausserhalb mitzählen
  if (app.ui.layout === 'compact') {
    const rv = s.review;
    const total = Object.values(rv.slots).reduce((k, l) => k + l.length, 0);
    const toName = toResolveOf(rv.slots);
    return html`<div class="scan-review compact">
      <div class="result-card">
        <canvas id="scan-canvas" class="thumb" role="img" aria-label="${T.overlayLabel(n + nOut, nOut)}"></canvas>
        <div class="summary" role="status"><b>${T.recognized(total, toName.length)}</b><p>${rv.outsideCount ? T.outside(rv.outsideCount) + ' · ' : ''}${cornersLine()}</p>${cornersWarn()}
          <button type="button" class="link-btn" data-action="photo" data-focus-key="photo">${T.viewPhoto}</button></div>
      </div>
      <div class="panel">${panel()}</div>
    </div>${reviewBar()}`;
  }
  return html`<div class="scan-review">
    <figure class="photo">
      <canvas id="scan-canvas" role="img" aria-label="${T.overlayLabel(n + nOut, nOut)}"></canvas>
      <figcaption class="legend">
        <span><i class="lg ok"></i>${T.legendOk}</span>
        <span><span class="qbadge sm" aria-hidden="true">?</span>${T.legendNew}</span>
        <span><i class="lg out"></i>${T.legendOutside}</span>
      </figcaption>
    </figure>
    <div class="panel">${panel()}</div>
  </div>`;
}

export function render() {
  const s = sc();
  document.body.dataset.scanState = s.state;
  if (s.state === 'review') {
    return {
      header: html`<div class="page-h">
        <button type="button" class="icon-btn tonal" aria-label="${T.backToPick}" data-action="cancel">${ic('i-chev-l')}</button>
        <h1 tabindex="-1" id="review-title">${T.reviewTitle}</h1>
        <div class="spacer"></div>
        <button type="button" class="btn secondary" data-action="again">${ic('i-kamera', 's')}<span>${T.newPhoto}</span></button>
      </div>`,
      main: reviewView(),
    };
  }
  return {
    header: html`<div class="page-h"><h1 tabindex="-1">${T.scanTitle}</h1><div class="spacer"></div><button type="button" class="btn ghost" data-action="guide" data-focus-key="guide">${ic('i-frage', 's')}<span>${T.guideBtn}</span></button></div>`,
    main: s.state === 'working' ? workingView() : s.state === 'error' ? errorView() : idleView(),
  };
}

export const regions = { actionbar: () => actionbar() };

export function afterRender() {
  const s = sc();
  if (s.state === 'idle') autoGuide('scan');
  if (s.state === 'review') {
    const c = document.getElementById('scan-canvas');
    if (c && s.display) drawOverlay(c, s.display, s.size, s.analysis, labelFor, { numbersOnly: app.ui.layout === 'compact' });
    if (s.focusTitle) {
      s.focusTitle = false;
      document.getElementById('review-title')?.focus();
    }
  }
  if (s.state === 'error' && !s.focused) {
    s.focused = true;
    document.getElementById('scan-err')?.focus();
  }
}

function setRes(card, r) {
  sc().res[card] = r;
}

export const actions = {
  guide: () => openGuide('scan'),
  tips: () => openGuide('scan', { returnKey: 'tips' }),
  camera: () => pick('camera'),
  photos: () => pick('photos'),
  again: () => pick(sc().lastPick || 'photos'),
  abort: () => {
    reset();
    requestRender();
    toast(T.aborted);
  },
  cancel: () => {
    reset();
    app.ui.focusKey = 'photos';
    requestRender();
  },
  'target-sheet': () => openTargetSheet(),
  photo: () => openPhoto(),
  target: (el) => {
    sc().target = el.dataset.value;
    app.ui.focusKey = 'target-' + el.dataset.value;
    requestRender();
  },
  mode: (el) => {
    sc().mode = el.dataset.value;
    app.ui.focusKey = 'mode-' + el.dataset.value;
    requestRender();
  },
  ...Object.fromEntries(
    Object.entries(weekPickerActions).map(([k]) => [
      k,
      (el) => {
        const s = sc();
        s.other = addPeriods(s.other, k === 'wk-prev' ? -1 : 1);
        requestRender();
      },
    ]),
  ),
  drop: (el) => {
    const s = sc();
    const list = s.review.slots[el.dataset.slot];
    list.splice(Number(el.dataset.index), 1);
    if (!list.length) delete s.review.slots[el.dataset.slot];
    requestRender();
  },
  assign: (el) => {
    const card = Number(el.dataset.card);
    openDishPicker({
      title: T.assignTitle(card),
      allowCreate: false,
      onPick: (id, ctl) => {
        setRes(card, { type: 'assign', dishId: id });
        delete sc().open[card];
        ctl.close('picked');
        requestRender();
      },
    });
  },
  'as-new': (el) => {
    setRes(Number(el.dataset.card), { type: 'new', name: '', cat: 'haupt' });
    app.ui.focusKey = 'nm-' + el.dataset.card;
    requestRender();
  },
  ignore: (el) => {
    setRes(Number(el.dataset.card), { type: 'ignore' });
    delete sc().open[Number(el.dataset.card)];
    requestRender();
  },
  change: (el) => {
    const card = Number(el.dataset.card);
    const r = sc().res[card];
    if (r?.type === 'assign' || r?.type === 'ignore') delete sc().res[card];
    sc().open[card] = true;
    requestRender();
  },
  confirm: (el) => {
    const card = Number(el.dataset.card);
    const r = sc().res[card];
    if (!resolutionComplete(r)) {
      document.getElementById('nm-' + card)?.focus();
      toast(T.nameMissing, { kind: 'warn' });
      return;
    }
    delete sc().open[card];
    requestRender();
  },
  apply: () => {
    const s = sc();
    const open = pending();
    if (open.length) {
      const el = document.querySelector('.resolve.todo input, .resolve.todo button');
      el?.focus();
      return;
    }
    const start = targetStart();
    const review = s.review;
    const res = s.res;
    const mode = s.mode;
    const added = applyReview(structuredClone(app.state), review, res, { start, mode }).added;
    commit((st) => applyReview(st, review, res, { start, mode }), { undoLabel: T.planApplied(added), undoMs: 10000, isImport: true, keepToast: true });
    reset();
    app.ui.start = start;
    navigate('#/woche');
  },
};

export const inputs = {
  'res-name': (el, ev, type, refresh) => {
    const card = Number(el.dataset.card);
    const r = sc().res[card] || { type: el.dataset.type, name: '', cat: 'haupt' };
    sc().res[card] = { ...r, type: el.dataset.type, name: el.value };
    if (type === 'input') refresh('actionbar');
  },
  'res-cat': (el) => {
    const card = Number(el.dataset.card);
    const r = sc().res[card] || { type: app.state.blanks.includes(card) ? 'name' : 'new', name: '' };
    sc().res[card] = { ...r, cat: el.value };
  },
};

export { openDialog };
