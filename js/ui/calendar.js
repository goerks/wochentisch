// Weg in den Familienkalender (design.md § 12.4, V-11, V-08q): Anleitung und Teilen der .ics-Datei.
import { html } from '../html.js';
import { buildIcs, ICS_MIME, icsFileName } from '../ics.js';
import { periodLabel, periodMeals } from '../planweek.js';
import { dishById, effectiveMeal, isPeriodEmpty } from '../store.js';
import { T } from '../texts.js';
import { platform } from '../platform.js';
import { app, savePrefs } from './state.js';
import { openDialog } from './dialogs.js';
import { toast } from './toast.js';
import { ic } from './icons.js';

const ws = () => app.state.settings.weekStart;

/** Anzahl Termine der Planwoche (belegte Mahlzeiten). */
function eventCount(start) {
  return periodMeals(start, ws()).filter((m) => effectiveMeal(app.state, m.date, m.meal).length).length;
}

/**
 * Dialog «In den Familienkalender». exportFrom: Planwoche, die geteilt wird; ohne (aus «Mehr») nur Anleitung mit «Fertig».
 * Ist «Nicht mehr anzeigen» gesetzt, teilt «In Kalender exportieren» direkt.
 */
export function openCalendar(exportFrom = app.ui.start, { guideOnly = false } = {}) {
  if (!guideOnly && app.prefs.calendarGuideOff) return exportIcs(exportFrom);
  const n = guideOnly ? 0 : eventCount(exportFrom);
  openDialog({
    kind: app.ui.layout === 'compact' ? 'sheet' : 'dialog',
    className: 'cal-guide',
    data: { off: !!app.prefs.calendarGuideOff && !guideOnly },
    render: (ctl) => html`
      <div class="sheet-h"><span></span><h2 id="${ctl.titleId}" tabindex="-1">${T.calTitle}</h2><button type="button" class="btn ghost" data-action="dlg-close">${T.done}</button></div>
      <div class="form-body">
        ${guideOnly ? '' : html`<p class="sheet-date">${periodLabel(exportFrom, ws())} · ${T.events(n)}</p>`}
        <ol class="cal-steps">
          ${T.calSteps.map(([main, extra], i) => html`<li><span class="num" aria-hidden="true">${i + 1}</span><div><p>${main}</p>${extra ? html`<p class="small">${extra}</p>` : ''}</div></li>`)}
        </ol>
        <div class="banner warn">${ic('i-warn')}<p><b>${T.calWarnTitle}</b> ${T.calWarnText}</p></div>
        ${guideOnly ? '' : html`<label class="check"><input type="checkbox" data-input="cal-off" ${ctl.data.off ? html`checked` : ''}><span>${T.calDontShow}</span></label>`}
      </div>
      ${guideOnly ? '' : html`<div class="cal-foot"><button type="button" class="btn primary block" data-action="cal-share" data-focus-key="cal-share">${ic('i-teilen', 's')}${T.calShare}</button></div>`}`,
    inputs: {
      'cal-off': (el, ev, ctl, type) => {
        if (type !== 'change') return;
        ctl.data.off = el.checked;
        app.prefs.calendarGuideOff = el.checked;
        savePrefs();
      },
    },
    actions: {
      'cal-share': (el, ev, ctl) => {
        exportIcs(exportFrom); // direkt im Klick (Nutzeraktivierung für das Teilen-Menü)
        ctl.close('shared');
      },
    },
  });
  if (guideOnly) {
    app.prefs.calendarGuideOff = false;
    savePrefs();
  }
}

export function exportIcs(start = app.ui.start) {
  const s = app.state;
  if (isPeriodEmpty(s, start)) return;
  const meals = periodMeals(start, ws()).map((m) => ({ ...m, names: effectiveMeal(s, m.date, m.meal).map((id) => dishById(s, id)?.name).filter(Boolean) }));
  const { text } = buildIcs(meals, s.settings, new Date());
  const name = icsFileName(start, ws());
  platform.shareFile({ name, type: ICS_MIME, text }).then((r) => {
    if (r !== 'cancelled') toast(T.icsDone(name), { ms: 8000 });
  });
}
