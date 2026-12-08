// Mehr (design.md 5.7): Kalender-Einstellungen, Wochenbeginn, Vorlagen, Daten, App, Datenschutz, Über, Anleitung.
import { html } from '../../html.js';
import { isoDate, longDate } from '../../dates.js';
import { MAX_IMPORT_BYTES, parseImport, sampleState, serializeExport, serializeText } from '../../model.js';
import { autoShopping, currentPeriodStart, DAY_PART_LABEL, DAY_PARTS, isDefaultWeekStart, shoppingLabel, shoppingOf, shoppingSlot, weekStartLabel, weekStartSpan, WEEKDAYS } from '../../planweek.js';
import { backupBeforeImport, canBackup, markImportDone, resetAll } from '../../persist.js';
import { mergeDishes, validateSettings, updateSettings } from '../../store.js';
import { T } from '../../texts.js';
import { platform } from '../../platform.js';
import { VERSION } from '../../version.js';
import { today } from '../../clock.js';
import { app, commit, onWeekStartChanged, replaceState, requestRender, savePrefs } from '../state.js';
import { confirmDialog, openDialog } from '../dialogs.js';
import { toast } from '../toast.js';
import { ic } from '../icons.js';
import { navigate } from '../router.js';
import { seg } from '../components.js';
import { openCalendar } from '../calendar.js';
import { guideBody } from '../guide.js';

export const SOURCE_URL = 'https://github.com/goerks/wochentisch';

const mu = () => (app.ui.more ||= { errors: {}, raw: {}, saved: null, msg: null });

export function title(route) {
  const sub = route.parts[0];
  if (sub === 'datenschutz') return T.privacy;
  if (sub === 'ueber') return T.about;
  if (sub === 'anleitung') return T.guideTitle;
  return T.moreTitle;
}

const isoToday = () => isoDate(today());

// ---------- Export / Import / Zurücksetzen ----------

export function exportData() {
  const { filename, text } = serializeExport(app.state, { now: today(), appVersion: VERSION });
  return platform.shareFile({ name: filename, type: 'application/json', text }).then((r) => {
    if (r !== 'cancelled') {
      app.prefs.lastExportAt = isoToday();
      savePrefs();
      toast(T.exported(filename));
      requestRender();
    }
    return r;
  });
}

async function importData() {
  const m = mu();
  const file = await platform.pickFile({ accept: 'application/json,.json' });
  if (!file) return;
  m.msg = null;
  if (file.size > MAX_IMPORT_BYTES) {
    m.msg = { kind: 'error', text: T.importTooBig };
    return requestRender();
  }
  let text;
  try {
    text = await file.text();
  } catch {
    m.msg = { kind: 'error', text: T.importUnreadable };
    return requestRender();
  }
  const r = parseImport(text);
  if (!r.ok) {
    m.msg = { kind: 'error', text: r.code === 'newer' ? T.importNewer : T.importUnreadable };
    return requestRender();
  }
  requestRender();
  return confirmImport(r);
}

/**
 * Bestätigung und Übernahme (gemeinsam für Datei und Text): vollständige Daten ersetzen (US-43, US-30),
 * «Nur Gerichte» gleicht die Gerichteliste ab (US-44, US-30 AK6). Vorher interne Sicherung, danach «Rückgängig».
 */
async function confirmImport(r) {
  const m = mu();
  const merge = r.scope === 'dishes';
  const backupOk = canBackup(platform.storage, app.state);
  const warn = backupOk ? '' : ' ' + T.backupFailed;
  if (merge) {
    const preview = mergeDishes(structuredClone(app.state), r.state.dishes);
    const cleaned = r.cleaned + preview.cleaned;
    if (!preview.added && !preview.changed) {
      await confirmDialog({ title: T.mergeTitle, text: T.mergeNothing(preview.unchanged), buttons: [], cancelLabel: T.done });
      return;
    }
    const conflictText = (c) => (c.kind === 'displaced' ? T.conflictDisplaced(c) : c.kind === 'renumber' ? T.conflictRenumber(c) : T.conflictReserved(c));
    const res = await confirmDialog({
      title: T.mergeTitle,
      text: T.mergeSummary(preview),
      extra: T.mergeKeeps + (cleaned ? ' ' + T.mergeCleaned(cleaned) : '') + warn,
      body: preview.conflicts.length
        ? html`<h3 class="dlg-sub">${T.conflicts}</h3><ul class="conflicts" aria-label="${T.conflicts}">${preview.conflicts.map((c) => html`<li>${conflictText(c)}</li>`)}</ul>`
        : '',
      buttons: [{ key: 'merge', label: T.doMerge, kind: 'primary' }],
    });
    if (res !== 'merge') return;
    backupBeforeImport(platform.storage, app.state);
    app.readOnly = false;
    commit((s) => {
      mergeDishes(s, r.state.dishes);
    }, { undoLabel: T.merged(preview), isImport: true, undoMs: 10000 });
    markImportDone(platform.storage);
    m.msg = null;
    return; // US-44 AK7: im Bereich bleiben, Woche nicht wechseln
  }
  const res = await confirmDialog({
    title: T.importTitle,
    text: T.importSummary(r.summary.dishes, r.summary.weeks, r.summary.templates),
    extra: T.importTip + warn,
    buttons: [
      {
        key: 'backup',
        label: T.backupFirst,
        kind: 'secondary',
        keepOpen: true,
        onClick: (ctl) =>
          exportData().then((x) => {
            if (x !== 'cancelled') {
              ctl.data.labels = { backup: '✓ ' + T.backedUp };
              ctl.render();
            }
          }),
      },
      { key: 'import', label: T.doImport, kind: 'danger' },
    ],
  });
  if (res !== 'import') return;
  backupBeforeImport(platform.storage, app.state);
  app.readOnly = false; // R-14: Import hebt die Sperre auf
  replaceState(r.state, { undoLabel: r.cleaned ? T.importedCleaned(r.cleaned) : T.imported, isImport: true, undoMs: 10000, keepToast: true });
  markImportDone(platform.storage);
  onWeekStartChanged();
  app.ui.print = null;
  m.msg = null;
  navigate('#/woche');
}

// ---------- Text-Export und -Import (B-07) ----------

function openCopyText() {
  openDialog({
    kind: 'sheet',
    className: 'text-data',
    data: { scope: 'all', status: null },
    render: (ctl) => {
      const text = serializeText(app.state, { now: today(), appVersion: VERSION, scope: ctl.data.scope });
      ctl.data.text = text;
      return html`
        <div class="sheet-h"><span></span><h2 id="${ctl.titleId}" tabindex="-1">${T.copyAsText}</h2><button type="button" class="btn ghost" data-action="dlg-close">${T.done}</button></div>
        <div class="form-body">
          ${seg('scope', T.textScope, [['all', T.scopeAll], ['dishes', T.scopeDishes]], ctl.data.scope, 'text-scope')}
          <p class="hint">${ctl.data.scope === 'dishes' ? T.copyHintDishes : T.copyHint}</p>
          <label class="lbl" for="${ctl.id + '-txt'}">${T.textLabel}</label>
          <textarea class="input textdata" id="${ctl.id + '-txt'}" rows="10" readonly spellcheck="false" autocomplete="off">${text}</textarea>
          <div role="status" aria-live="polite">${ctl.data.status ? html`<p class="${ctl.data.status === 'ok' ? 'saved' : 'hint warn'}">${ctl.data.status === 'ok' ? T.textCopied : T.textCopyFailed}</p>` : ''}</div>
          <button type="button" class="btn primary block" data-action="copy-text" data-focus-key="copy-text">${ic('i-export', 's')}${T.copyNow}</button>
        </div>`;
    },
    actions: {
      'text-scope': (el, ev, ctl) => {
        ctl.data.scope = el.dataset.value;
        ctl.data.status = null;
        ctl.render();
      },
      'copy-text': async (el, ev, ctl) => {
        const ok = await platform.copyText(ctl.data.text);
        ctl.data.status = ok ? 'ok' : 'failed';
        ctl.render();
        if (!ok) {
          const ta = ctl.el.querySelector('textarea');
          ta?.focus();
          ta?.select(); // Fallback: von Hand kopieren
        }
      },
    },
  });
}

function openPasteText() {
  openDialog({
    kind: 'sheet',
    className: 'text-data',
    focus: 'textarea',
    data: { text: '', error: '' },
    render: (ctl) => html`
      <div class="sheet-h"><button type="button" class="btn ghost" data-action="dlg-close">${T.cancel}</button><h2 id="${ctl.titleId}" tabindex="-1">${T.pasteText}</h2><span></span></div>
      <div class="form-body">
        <p class="hint">${T.pasteHint}</p>
        <label class="lbl" for="${ctl.id + '-txt'}">${T.pasteLabel}</label>
        <textarea class="input textdata${ctl.data.error ? ' invalid' : ''}" id="${ctl.id + '-txt'}" rows="10" spellcheck="false" autocomplete="off" data-input="paste" ${ctl.data.error ? html`aria-invalid="true" aria-describedby="${ctl.id + '-e'}"` : ''}>${ctl.data.text}</textarea>
        ${ctl.data.error ? html`<p class="field-err" id="${ctl.id + '-e'}" role="alert">${ic('i-warn', 's')}<span>${ctl.data.error}</span></p>` : ''}
        <button type="button" class="btn primary block" data-action="paste-check">${T.pasteCheck}</button>
      </div>`,
    inputs: {
      paste: (el, ev, ctl) => {
        ctl.data.text = el.value;
      },
    },
    actions: {
      'paste-check': (el, ev, ctl) => {
        const text = ctl.el.querySelector('textarea').value;
        ctl.data.text = text;
        let err = '';
        let r = null;
        if (!text.trim()) err = T.pasteEmpty;
        else if (text.length > MAX_IMPORT_BYTES) err = T.textTooBig; // T-18
        else {
          r = parseImport(text.trim());
          if (!r.ok) err = r.code === 'newer' ? T.importNewer : T.pasteUnreadable;
        }
        if (err) {
          ctl.data.error = err;
          ctl.render();
          ctl.el.querySelector('textarea')?.focus();
          return;
        }
        ctl.close('checked');
        confirmImport(r);
      },
    },
  });
}

async function resetData() {
  const r1 = await confirmDialog({
    title: T.reset1Title,
    text: T.reset1Text,
    buttons: [
      { key: 'export', label: T.exportFirst, kind: 'secondary', keepOpen: true, onClick: () => exportData() },
      { key: 'next', label: T.next, kind: 'danger' },
    ],
  });
  if (r1 !== 'next') return;
  const r2 = await confirmDialog({ title: T.reset2Title, text: T.reset2Text, buttons: [{ key: 'final', label: T.resetFinal, kind: 'danger' }] });
  if (r2 !== 'final') return;
  resetAll(platform.storage);
  app.state = sampleState();
  app.prefs = {};
  app.ui.lastUndo = null;
  app.ui.print = null;
  app.ui.dishes = null;
  app.ui.more = null;
  app.ui.saveFailed = false;
  app.readOnly = false; // R-14
  onWeekStartChanged();
  toast(T.resetDone);
  navigate('#/woche');
}

// ---------- Darstellung ----------

function fieldRow(key, label, type, value, extra = {}) {
  const m = mu();
  const err = m.errors[key];
  const shown = err ? m.raw[key] : value;
  const id = 'set-' + key;
  return html`<div class="opt input-row">
    <label for="${id}">${label}</label>
    <div class="in-wrap">
      <input id="${id}" class="input${err ? ' invalid' : ''}" type="${type}" value="${shown}" data-input="setting" data-key="${key}" data-focus-key="${id}"
        ${extra.inputmode ? html`inputmode="${extra.inputmode}"` : ''} ${extra.placeholder ? html`placeholder="${extra.placeholder}"` : ''} ${extra.max ? html`maxlength="${extra.max}"` : ''}
        ${type === 'number' ? html`min="5" max="240" step="1"` : ''} autocomplete="off"
        ${err ? html`aria-invalid="true" aria-describedby="${id + '-e'}"` : ''}>
      ${extra.unit ? html`<span class="unit">${extra.unit}</span>` : ''}
      ${m.saved === key ? html`<span class="saved" role="status">${ic('i-check', 'xs')}${T.saved}</span>` : ''}
    </div>
    ${err ? html`<p class="field-err" id="${id + '-e'}">${ic('i-warn', 's')}<span>${err}</span></p>` : ''}
  </div>`;
}

function mainPage() {
  const s = app.state.settings;
  const m = mu();
  const ws = s.weekStart;
  const last = app.prefs.lastExportAt;
  return html`<div class="content narrow">
    ${m.msg ? html`<div class="banner ${m.msg.kind}" role="alert">${ic('i-warn')}<p>${m.msg.text}</p></div>` : ''}
    ${m.wsChanged ? html`<div class="banner info" role="status">${ic('i-info')}<div><p>${T.weekStartChanged}</p><div class="btn-row"><a class="btn secondary small" href="#/drucken/raster">${T.printNewRaster}</a></div></div></div>` : ''}
    <h2 class="sec-l">${T.secData}</h2>
    <div class="box">
      <button type="button" class="opt act" data-action="export">${ic('i-export')}<span>${T.exportData}</span></button>
      <button type="button" class="opt act" data-action="import">${ic('i-import')}<span>${T.importData}</span></button>
      <button type="button" class="opt act" data-action="copy-as-text" data-focus-key="copy-as-text">${ic('i-export')}<span>${T.copyAsText}</span></button>
      <button type="button" class="opt act" data-action="paste-text" data-focus-key="paste-text">${ic('i-import')}<span>${T.pasteText}</span></button>
      <button type="button" class="opt act danger" data-action="reset">${ic('i-leeren')}<span>${T.resetData}</span></button>
    </div>
    <p class="foot">${T.backupHint}<br>${last ? T.lastExport(longDate(last)) : T.neverExported}</p>

    <h2 class="sec-l">${T.secCalendar}</h2>
    <div class="box">
      ${fieldRow('lunch', T.lunch, 'text', s.lunch, { inputmode: 'numeric', placeholder: 'HH:MM', max: 5 })}
      ${fieldRow('dinner', T.dinner, 'text', s.dinner, { inputmode: 'numeric', placeholder: 'HH:MM', max: 5 })}
      ${fieldRow('duration', T.duration, 'number', s.duration, { inputmode: 'numeric', unit: T.minutes })}
      ${fieldRow('calName', T.calName, 'text', s.calName, { max: 40 })}
    </div>
    <p class="foot">${T.calNameHelp} ${T.icsHint}</p>
    <div class="box">
      <button type="button" class="opt act" data-action="cal-guide" data-focus-key="cal-guide">${ic('i-info')}<span>${T.calHowTo}</span>${ic('i-chev-r', 's')}</button>
    </div>

    <h2 class="sec-l">${T.secPlanning}</h2>
    <div class="box">
      <button type="button" class="opt act" data-action="week-start" data-focus-key="week-start" aria-label="${T.weekStart}" aria-describedby="ws-value">${ic('i-woche')}<span aria-hidden="true">${T.weekStart}</span><span class="n" id="ws-value">${weekStartLabel(ws)}</span>${ic('i-chev-r', 's')}</button>
      ${
        // Einkauf (visuelle-hilfen.md § 3.2); bei Montag Mittag ohne eigene Wahl bleibt «Mehr» unverändert
        isDefaultWeekStart(ws) && s.shopping === undefined
          ? ''
          : html`<button type="button" class="opt act" data-action="shop" data-focus-key="shop-row" aria-label="${T.shopTitle}" aria-describedby="shop-value">${ic('i-einkauf')}<span aria-hidden="true">${T.shopTitle}</span><span class="n" id="shop-value">${shopValue(s)}</span>${ic('i-chev-r', 's')}</button>`
      }
      <a class="opt nav" href="#/vorlagen"><span>${T.templatesRow}</span><span class="n">${app.state.templates.length}</span>${ic('i-chev-r', 's')}</a>
    </div>

    <h2 class="sec-l">${T.secApp}</h2>
    <div class="box">
      ${platform.isStandalone() ? '' : html`<button type="button" class="opt act" data-action="install">${ic('i-home')}<span>${T.installApp}</span></button>`}
      <a class="opt nav" href="#/mehr/anleitung">${ic('i-info')}<span>${T.guideTitle}</span>${ic('i-chev-r', 's')}</a>
      <a class="opt nav" href="#/mehr/datenschutz">${ic('i-schloss')}<span>${T.privacy}</span>${ic('i-chev-r', 's')}</a>
      <a class="opt nav" href="#/mehr/ueber">${ic('i-frage')}<span>${T.about}</span>${ic('i-chev-r', 's')}</a>
    </div>
    <p class="foot center">${T.version(VERSION, app.ui.build)}</p>
  </div>`;
}

function privacyPage() {
  return html`<div class="content prose">
    <p>${T.privacyP1}</p>
    <p>${T.privacyP2}</p>
    <p>${T.privacyP3}</p>
    <p>${T.privacyP4}</p>
    <p>${T.privacyP5}</p>
    <p>${T.privacyP6a} <a href="${SOURCE_URL}" rel="noopener noreferrer">${T.sourceCode}</a> · <a href="LICENSE" target="_blank" rel="noopener">${T.licenseMit}</a>. ${T.privacyP6b} <a href="vendor/js-aruco2/LICENSE.txt" target="_blank" rel="noopener">js-aruco2 (MIT)</a>.</p>
  </div>`;
}

function aboutPage() {
  return html`<div class="content prose">
    <p><b>${T.app}</b> · ${T.version(VERSION, app.ui.build)}</p>
    <p>${T.aboutPurpose}</p>
    <h2>${T.licenses}</h2>
    <ul>
      <li>${T.aboutLicense} <a href="LICENSE" target="_blank" rel="noopener">LICENSE</a> · <a href="${SOURCE_URL}" rel="noopener noreferrer">${T.sourceCode}</a></li>
      <li>${T.aboutAruco} <a href="vendor/js-aruco2/LICENSE.txt" target="_blank" rel="noopener">LICENSE.txt</a> · <a href="vendor/js-aruco2/SOURCE.txt" target="_blank" rel="noopener">SOURCE.txt</a></li>
    </ul>
    <h2>${T.aboutNumbersTitle}</h2>
    <p>${T.aboutNumbers}</p>
  </div>`;
}

function guidePage() {
  return html`<div class="content prose guide"><h2>${T.guidePrint.title}</h2>${guideBody(T.guidePrint)}<h2>${T.guideScan.title}</h2>${guideBody(T.guideScan)}
    <div class="btn-row"><a class="btn secondary" href="#/drucken/raster">${ic('i-drucken', 's')}${T.printTitle}</a><a class="btn secondary" href="#/scannen">${ic('i-scannen', 's')}${T.scanTitle}</a></div>
  </div>`;
}

export function render(route) {
  const sub = route.parts[0];
  const back = html`<a class="back" href="#/mehr">${ic('i-chev-l')}<span>${T.moreTitle}</span></a>`;
  if (sub === 'datenschutz') return { header: html`<div class="page-h">${back}<h1 tabindex="-1">${T.privacy}</h1></div>`, main: privacyPage() };
  if (sub === 'ueber') return { header: html`<div class="page-h">${back}<h1 tabindex="-1">${T.about}</h1></div>`, main: aboutPage() };
  if (sub === 'anleitung') return { header: html`<div class="page-h">${back}<h1 tabindex="-1">${T.guideTitle}</h1></div>`, main: guidePage() };
  return { header: html`<div class="page-h"><h1 tabindex="-1">${T.moreTitle}</h1></div>`, main: mainPage() };
}

const ERR = { lunch: T.errTime, dinner: T.errTime, duration: T.errDuration, calName: T.errCalName };

export const inputs = {
  setting: (el, ev, type) => {
    const key = el.dataset.key;
    const m = mu();
    if (type === 'input') {
      if (m.saved === key) m.saved = null;
      return;
    }
    if (type !== 'change') return;
    let v = el.value;
    if (key === 'duration') v = v.trim() === '' ? NaN : Number(v);
    const r = validateSettings({ [key]: v });
    if (!r.ok) {
      m.errors[key] = ERR[key];
      m.raw[key] = el.value;
      m.saved = null;
      app.ui.focusKey = 'set-' + key;
      return requestRender();
    }
    delete m.errors[key];
    delete m.raw[key];
    m.saved = key;
    commit((s) => updateSettings(s, { [key]: v }), { focusKey: 'set-' + key });
  },
};

function setWeekStart(wsNew) {
  const cur = app.state.settings.weekStart;
  if (cur.day === wsNew.day && cur.meal === wsNew.meal) return;
  commit((s) => updateSettings(s, { weekStart: wsNew }));
  onWeekStartChanged();
  mu().wsChanged = true;
}

/** «Fr Nachmittag» bzw. «aus» (Zeile in «Mehr») */
function shopValue(settings) {
  const t = shoppingSlot(settings);
  return t ? T.shopRowValue(shoppingLabel(t, true)) : T.shopRowOff;
}

/** Abschnitt «Einkauf für die nächste Woche» im Sheet Wochenbeginn (visuelle-hilfen.md § 3.2) */
function shopSection(ctl) {
  const st = app.state.settings;
  const sh = shoppingOf(st);
  const mode = typeof sh === 'object' ? 'other' : sh;
  const auto = autoShopping(st.weekStart);
  const gid = ctl.id + '-shop';
  const opt = (value, title, sub) =>
    html`<label class="catopt two"><input type="radio" name="${gid}" value="${value}" data-input="shop-mode" ${mode === value ? html`checked` : ''}><span>${title}${sub ? html`<span class="sub">${sub}</span>` : ''}</span><span class="radio" aria-hidden="true"></span></label>`;
  return html`<h3 class="lbl shop-l" id="${gid}">${T.shopTitle}</h3>
    <div class="catpick" role="radiogroup" aria-labelledby="${gid}">
      ${opt('auto', T.shopAuto(shoppingLabel(auto)), st.weekStart.meal === 'A' ? T.shopAutoEvening : T.shopAutoLunch)}
      ${opt('other', T.shopOther, mode === 'other' ? shoppingLabel(sh) : T.shopOtherEx)}
      ${opt('off', T.shopOff, '')}
    </div>
    ${
      mode === 'other'
        ? html`<span class="lbl" aria-hidden="true">${T.shopDay}</span><div class="catpick shop-days" role="radiogroup" aria-label="${T.shopDay}">
            ${WEEKDAYS.map((d, i) => html`<label class="catopt"><input type="radio" name="${gid + '-d'}" value="${i}" data-input="shop-day" ${sh.day === i ? html`checked` : ''}><span>${d}</span><span class="radio" aria-hidden="true"></span></label>`)}
          </div>
          ${seg('shoppart', T.shopPart, DAY_PARTS.map((k) => [k, DAY_PART_LABEL[k]]), sh.part, 'shop-part')}`
        : ''
    }
    <p class="hint">${T.shopHelp}</p>`;
}

function openWeekStart({ toShop = false } = {}) {
  openDialog({
    kind: 'sheet',
    className: 'week-start',
    data: { saved: false },
    render: (ctl) => {
      const ws = app.state.settings.weekStart;
      return html`
        <div class="sheet-h"><span></span><h2 id="${ctl.titleId}" tabindex="-1">${T.weekStart}</h2><button type="button" class="btn ghost" data-action="dlg-close">${T.done}</button></div>
        <div class="form-body">
          ${ctl.data.saved ? html`<p class="saved center" role="status">${ic('i-check', 'xs')}${T.saved}</p>` : ''}
          <div class="catpick" role="radiogroup" aria-label="${T.weekStartDay}">
            ${WEEKDAYS.map((d, i) => html`<label class="catopt"><input type="radio" name="${ctl.id + '-wd'}" value="${i}" data-input="ws-day" ${ws.day === i ? html`checked` : ''}><span>${d}</span><span class="radio" aria-hidden="true"></span></label>`)}
          </div>
          <span class="lbl">${T.weekStartMeal}</span>
          ${seg('wsmeal', T.weekStartMeal, [['M', T.lunch], ['A', T.dinner]], ws.meal, 'ws-meal')}
          <div class="card ws-preview" role="status" aria-live="polite"><b>${T.yourWeek(weekStartSpan(ws))}</b>
            <span class="dots" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => html`<i class="${i === 0 ? 'first' : i === 13 ? 'last' : ''}"></i>`)}</span></div>
          <p class="hint">${T.weekStartHint(weekStartLabel(ws))}</p>
          ${shopSection(ctl)}
        </div>`;
    },
    inputs: {
      'shop-mode': (el, ev, ctl, type) => {
        if (type !== 'change') return;
        const cur = shoppingOf(app.state.settings);
        const v = el.value === 'other' ? (typeof cur === 'object' ? cur : autoShopping(app.state.settings.weekStart)) : el.value;
        commit((st) => updateSettings(st, { shopping: v }));
        ctl.data.saved = true;
        ctl.render();
        ctl.el.querySelector('input[data-input="shop-mode"]:checked')?.focus();
      },
      'shop-day': (el, ev, ctl, type) => {
        if (type !== 'change') return;
        const cur = shoppingOf(app.state.settings);
        commit((st) => updateSettings(st, { shopping: { day: Number(el.value), part: typeof cur === 'object' ? cur.part : 'N' } }));
        ctl.data.saved = true;
        ctl.render();
        ctl.el.querySelector('input[data-input="shop-day"]:checked')?.focus();
      },
      'ws-day': (el, ev, ctl, type) => {
        if (type !== 'change') return;
        setWeekStart({ ...app.state.settings.weekStart, day: Number(el.value) });
        ctl.data.saved = true;
        ctl.render();
        ctl.el.querySelector('input:checked')?.focus();
      },
    },
    actions: {
      'shop-part': (el, ev, ctl) => {
        const cur = shoppingOf(app.state.settings);
        commit((st) => updateSettings(st, { shopping: { day: typeof cur === 'object' ? cur.day : 3, part: el.dataset.value } }));
        ctl.data.saved = true;
        ctl.render();
        ctl.el.querySelector(`[data-action="shop-part"][data-value="${el.dataset.value}"]`)?.focus();
      },
      'ws-meal': (el, ev, ctl) => {
        setWeekStart({ ...app.state.settings.weekStart, meal: el.dataset.value });
        ctl.data.saved = true;
        ctl.render();
        ctl.el.querySelector(`[data-action="ws-meal"][data-value="${el.dataset.value}"]`)?.focus();
      },
    },
    onClose: () => requestRender(),
    // U-20: aus der Zeile «Einkauf» direkt beim Abschnitt öffnen
    focus: toShop ? '.shop-l' : undefined,
    afterOpen: (ctl) => {
      if (!toShop) return;
      const h = ctl.el.querySelector('.shop-l');
      h?.setAttribute('tabindex', '-1');
      h?.scrollIntoView({ block: 'start', behavior: 'instant' });
      h?.focus({ preventScroll: true });
    },
  });
}

export const actions = {
  export: () => exportData(),
  import: () => importData(),
  'copy-as-text': () => openCopyText(),
  'paste-text': () => openPasteText(),
  reset: () => resetData(),
  'week-start': () => openWeekStart(),
  shop: () => openWeekStart({ toShop: true }),
  'cal-guide': () => openCalendar(app.ui.start, { guideOnly: true }),
  install: () => {
    const where = platform.isIpad() ? T.where.top : T.where.bottom;
    openDialog({
      kind: 'dialog',
      render: (ctl) => html`<h2 class="dlg-title" id="${ctl.titleId}" tabindex="-1">${T.installTitle}</h2>
        <ol class="steps">${T.installSteps(where).map((s, i) => html`<li><span class="num" aria-hidden="true">${i + 1}</span><span>${s}${i === 0 ? html` ${ic('i-teilen', 'xs')}` : ''}</span></li>`)}</ol>
        <div class="dlg-actions"><button type="button" class="btn primary" data-action="dlg-close">${T.done}</button></div>`,
    });
  },
};
