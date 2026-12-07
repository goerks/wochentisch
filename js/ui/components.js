// Gemeinsame Bausteine mehrerer Ansichten (R-10): Segment-Auswahl, Wochenwähler, Namensdialog.
import { html } from '../html.js';
import { addPeriods, alignStart, periodLabel } from '../planweek.js';
import { T } from '../texts.js';
import { app } from './state.js';
import { openDialog } from './dialogs.js';
import { ic } from './icons.js';

const ws = () => app.state.settings.weekStart;

/** Segment-Auswahl als Radiogruppe (Pfeiltasten: radios.js). */
export function seg(name, label, options, current, action) {
  return html`<div class="seg" role="radiogroup" aria-label="${label}">
    ${options.map(
      ([v, l]) => html`<button type="button" role="radio" aria-checked="${String(current === v)}" data-action="${action}" data-value="${v}" data-focus-key="${name + '-' + v}">${l}</button>`,
    )}
  </div>`;
}

/** Wochenwähler in Dialogen; der Wert wird beim Lesen auf einen gültigen Planwochen-Beginn ausgerichtet (R-01). */
export function weekPicker(ctl, field, label) {
  const v = (ctl.data[field] = alignStart(ctl.data[field], ws()));
  return html`<div class="weekpick">
    <button type="button" class="icon-btn" aria-label="${T.earlierWeek}" data-action="wk-prev" data-field="${field}" ${ctl.data[field + 'Min'] && v <= ctl.data[field + 'Min'] ? html`disabled` : ''}>${ic('i-chev-l')}</button>
    <span class="wp-l" aria-live="polite">${periodLabel(v, ws())}</span>
    <button type="button" class="icon-btn" aria-label="${T.laterWeek}" data-action="wk-next" data-field="${field}" ${ctl.data[field + 'Max'] && v >= ctl.data[field + 'Max'] ? html`disabled` : ''}>${ic('i-chev-r')}</button>
  </div>`;
}

export const weekPickerActions = {
  'wk-prev': (el, ev, ctl) => {
    const f = el.dataset.field;
    ctl.data[f] = addPeriods(ctl.data[f], -1);
    ctl.data.mode = null;
    ctl.render();
  },
  'wk-next': (el, ev, ctl) => {
    const f = el.dataset.field;
    ctl.data[f] = addPeriods(ctl.data[f], 1);
    ctl.data.mode = null;
    ctl.render();
  },
};

export function nameDialog({ title, value, onSave }) {
  openDialog({
    kind: 'dialog',
    focus: 'input',
    data: { value, error: '' },
    render: (ctl) => html`
      <h2 class="dlg-title" id="${ctl.titleId}">${title}</h2>
      <form class="form" data-input="name-form" novalidate>
        <label class="lbl" for="${ctl.id + '-n'}">${T.name}</label>
        <input class="input${ctl.data.error ? ' invalid' : ''}" id="${ctl.id + '-n'}" type="text" maxlength="60" autocomplete="off" value="${ctl.data.value}" data-input="name" ${ctl.data.error ? html`aria-invalid="true" aria-describedby="${ctl.id + '-e'}"` : ''}>
        ${ctl.data.error ? html`<p class="field-err" id="${ctl.id + '-e'}">${ic('i-warn', 's')}${ctl.data.error}</p>` : ''}
        <div class="dlg-actions">
          <button type="button" class="btn tonal" data-action="dlg-close">${T.cancel}</button>
          <button type="submit" class="btn primary">${T.save}</button>
        </div>
      </form>`,
    afterOpen: (ctl) => ctl.el.querySelector('input')?.select(),
    inputs: {
      name: (el, ev, ctl) => {
        ctl.data.value = el.value;
      },
      'name-form': (el, ev, ctl, type) => {
        if (type !== 'submit') return;
        ev.preventDefault();
        const v = ctl.el.querySelector('input').value;
        ctl.data.value = v;
        const err = onSave(v, ctl);
        if (err) {
          ctl.data.error = err;
          ctl.render();
          ctl.el.querySelector('input')?.focus();
        }
      },
    },
  });
}
