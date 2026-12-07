// Vorlagen (design.md 5.4): Liste und Vorschau, umbenennen, anwenden, löschen.
import { html } from '../../html.js';
import { deleteTemplate, dishById, filledCount, renameTemplate, templateById } from '../../store.js';
import { MEAL_LABEL, periodShort, WEEKDAYS_SHORT } from '../../planweek.js';
import { T } from '../../texts.js';
import { app, commit } from '../state.js';
import { confirmDialog } from '../dialogs.js';
import { ic } from '../icons.js';
import { navigate } from '../router.js';
import { openApplyTemplate } from './week.js';
import { nameDialog } from '../components.js';

export const title = (route) => {
  const t = route.parts[0] && templateById(app.state, route.parts[0]);
  return t ? t.name : T.templatesTitle;
};

/** Kompakte 14-Felder-Tabelle (Positionen ab Wochenbeginn) mit Mini-Chips. */
export function miniWeek(lists, setting) {
  const rows = [];
  // Positionen 0–13 als Zeilen je Tag (Beginn gemäss Einstellung)
  const startMeal = setting.meal;
  let day = setting.day;
  const cells = lists.map((ids, i) => {
    const meal = (i + (startMeal === 'A' ? 1 : 0)) % 2 === 0 ? 'M' : 'A';
    return { i, meal, ids };
  });
  let cur = null;
  cells.forEach((c, idx) => {
    if (!cur || c.meal === 'M') {
      if (cur) day = (day + 1) % 7;
      cur = { day, M: null, A: null };
      rows.push(cur);
    }
    cur[c.meal] = c;
    void idx;
  });
  const chips = (c) =>
    !c
      ? html`<span class="empty-d">${T.noEntries}</span>`
      : c.ids.length
        ? c.ids.map((id) => {
            const d = dishById(app.state, id);
            return d ? html`<span class="mini" data-cat="${d.cat}">${d.name}</span>` : '';
          })
        : html`<span class="empty-d">${T.noEntries}</span>`;
  return html`<div class="wkgrid" role="table" aria-label="${T.recognizedWeek}">
    <div class="hd" role="columnheader"></div><div class="hd" role="columnheader">${MEAL_LABEL.M}</div><div class="hd" role="columnheader">${MEAL_LABEL.A}</div>
    ${rows.map((r) => html`<div class="dl" role="rowheader">${WEEKDAYS_SHORT[r.day]}</div><div role="cell">${chips(r.M)}</div><div role="cell">${chips(r.A)}</div>`)}
  </div>`;
}

export function render(route) {
  const id = route.parts[0];
  const t = id && templateById(app.state, id);
  if (id && !t) {
    queueMicrotask(() => navigate('#/vorlagen'));
  }
  if (t) {
    const kw = periodShort(app.ui.start, app.state.settings.weekStart);
    return {
      header: html`<div class="page-h">
        <a class="back" href="#/vorlagen">${ic('i-chev-l')}<span>${T.templatesTitle}</span></a>
        <h1 tabindex="-1">${t.name}</h1>
        <p class="sub">${T.filledFields(filledCount(t.meals))}</p>
      </div>`,
      main: html`<div class="content">
        ${miniWeek(t.meals, app.state.settings.weekStart)}
        <div class="btn-col">
          <button type="button" class="btn primary" data-action="apply" data-id="${t.id}">${ic('i-vorlage', 's')}${T.applyTo(kw)}</button>
          <button type="button" class="btn secondary" data-action="rename" data-id="${t.id}" data-focus-key="rename">${T.rename}</button>
          <button type="button" class="btn ghost danger" data-action="delete" data-id="${t.id}">${ic('i-leeren', 's')}${T.deleteTpl}</button>
        </div>
      </div>`,
    };
  }
  return {
    header: html`<div class="page-h">
      <a class="back" href="#/mehr">${ic('i-chev-l')}<span>${T.moreTitle}</span></a>
      <h1 tabindex="-1">${T.templatesTitle}</h1>
    </div>`,
    main: html`<div class="content">
      ${
        app.state.templates.length
          ? html`<div class="rows">${app.state.templates.map(
              (x) => html`<a class="row tpl" href="${'#/vorlagen/' + x.id}" data-focus-key="${'tpl-' + x.id}"><span class="nm"><b>${x.name}</b><span class="sub">${T.filledFields(filledCount(x.meals))}</span></span>${ic('i-chev-r', 's')}</a>`,
            )}</div>`
          : html`<div class="empty-state">${ic('i-vorlage')}<h2>${T.noTemplates}</h2><p>${T.noTemplatesText}</p></div>`
      }
    </div>`,
  };
}

export const actions = {
  apply: (el) => openApplyTemplate(app.ui.start, el.dataset.id),
  rename: (el) => {
    const t = templateById(app.state, el.dataset.id);
    nameDialog({
      title: T.renameTitle,
      value: t.name,
      onSave: (name, ctl) => {
        const r = renameTemplate(structuredClone(app.state), t.id, name);
        if (r.error === 'name') return T.tplNameInvalid;
        if (r.error === 'exists') {
          confirmDialog({ title: T.overwriteTitle(r.existing.name), buttons: [{ key: 'ow', label: T.overwrite, kind: 'danger' }] }).then((res) => {
            if (res !== 'ow') return;
            ctl.close('saved');
            commit((s) => renameTemplate(s, t.id, name, { overwrite: true }), { toastText: T.tplRenamed(name.trim()) });
          });
          return '';
        }
        ctl.close('saved');
        commit((s) => renameTemplate(s, t.id, name), { toastText: T.tplRenamed(r.template.name), focusKey: 'rename' });
        return '';
      },
    });
  },
  delete: async (el) => {
    const t = templateById(app.state, el.dataset.id);
    const r = await confirmDialog({ title: T.deleteTplTitle(t.name), buttons: [{ key: 'del', label: T.del, kind: 'danger' }] });
    if (r !== 'del') return;
    commit((s) => deleteTemplate(s, t.id), { toastText: T.tplDeleted(t.name) });
    navigate('#/vorlagen');
  },
};
