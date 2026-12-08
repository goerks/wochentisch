// Gerichte-Verwaltung (design.md 5.3).
import { html } from '../../html.js';
import { cat } from '../../categories.js';
import { createDish, deleteDish, dishById, nextFreeCard, releaseBlank, renameDish, searchDishes, setDishCategory, usage } from '../../store.js';
import { isLongName, T, q } from '../../texts.js';
import { app, commit, requestRender } from '../state.js';
import { confirmDialog, openDialog } from '../dialogs.js';
import { catRadios, filterPills, groupedList, hitList, hitName } from '../picker.js';
import { glyph, ic } from '../icons.js';


export const title = () => T.dishesTitle;

const ui = () => (app.ui.dishes ||= { query: '', filter: null });

function listHtml() {
  const u = ui();
  const res = searchDishes(app.state, u.query, u.filter);
  const row = (d) => html`<button type="button" class="row" data-cat="${d.cat}" data-action="edit" data-id="${d.id}" aria-label="${d.name}" aria-describedby="${'dn-' + d.id}" data-focus-key="${'edit-' + d.id}">
    <span class="sw" aria-hidden="true"></span><span class="nm">${hitName(d.name, u.query)}</span><span class="no" id="${'dn-' + d.id}">${cat(d.cat).label}, ${T.cardNo(d.card)}</span>${ic('i-chev-r', 's end')}
  </button>`;
  let body;
  if (!app.state.dishes.length) {
    body = html`<div class="empty-state">${ic('i-gerichte')}<h2>${T.noDishesTitle}</h2><button type="button" class="btn primary" data-action="new">${ic('i-plus', 's')}${T.newDish}</button></div>`;
  } else if (!res.length) body = html`<p class="empty-t">${u.filter && !u.query.trim() ? T.noInCategory : T.noResult}</p>`;
  else body = u.query.trim() ? hitList(res, row) : groupedList(res, row); // design.md § 12.3: gleiche Suche wie in der Auswahl
  const blanks = app.state.blanks;
  const blankSec =
    blanks.length && !u.query.trim() && !u.filter
      ? html`<h3 class="l-sec" data-cat="blank">${glyph('blank')}<span>${T.blanksTitle}</span><span class="n">${blanks.length}</span></h3>
        <div class="rows">${blanks.map(
          (n) => html`<div class="row blank-row" data-cat="blank"><span class="sw" aria-hidden="true"></span><span class="nm">Nr. ${n}</span><span class="no">${T.blankReserved}</span>
            <button type="button" class="btn ghost" data-action="release" data-card="${n}" data-focus-key="${'rel-' + n}">${T.releaseBlank(n)}</button></div>`,
        )}</div>`
      : '';
  return html`${body}${blankSec}`;
}

export function render() {
  const u = ui();
  const header = html`<div class="page-h">
    <div class="ph-t"><h1 tabindex="-1">${T.dishesTitle}</h1><p class="sub">${T.dishesSub(app.state.dishes.length, app.state.blanks.length)}</p></div>
    <button type="button" class="btn primary" data-action="new" data-focus-key="new" aria-label="${T.newDish}">${ic('i-plus', 's')}<span class="hide-compact">${T.newDish}</span></button>
  </div>`;
  const main = html`<div class="content">
    <div class="search">${ic('i-suche', 's')}<input type="search" aria-label="${T.search}" placeholder="${T.search}" data-input="search" data-focus-key="search" autocomplete="off" value="${u.query}"><button type="button" class="icon-btn clear" aria-label="${T.clearSearch}" data-action="clear-search">${ic('i-x', 's')}</button></div>
    <div data-region="pills">${filterPills(u.filter)}</div>
    <div class="list" data-region="list">${listHtml()}</div>
  </div>`;
  return { header, main };
}

export const regions = { list: () => listHtml(), pills: () => filterPills(ui().filter) };

export const inputs = {
  search: (el, ev, type, refresh) => {
    if (type !== 'input') return;
    ui().query = el.value;
    refresh('list');
  },
};

export const actions = {
  filter: (el, ev, refresh) => {
    ui().filter = el.dataset.cat || null;
    refresh('pills');
    refresh('list');
  },
  'clear-search': (el, ev, refresh) => {
    ui().query = '';
    const i = document.querySelector('#main input[type=search]');
    i.value = '';
    i.focus();
    refresh('list');
  },
  new: () => openDishForm(null),
  edit: (el) => openDishForm(el.dataset.id),
  release: (el) => {
    const n = Number(el.dataset.card);
    commit((s) => releaseBlank(s, n), { undoLabel: T.released(n), focusKey: 'search' });
  },
};

export function openDishForm(id, { name = '', onCreated } = {}) {
  const d = id ? dishById(app.state, id) : null;
  openDialog({
    kind: 'sheet',
    className: 'dish-form',
    focus: d ? 'h2' : 'input[type=text]',
    data: { name: d ? d.name : name, cat: d ? d.cat : 'haupt', error: '', dup: null },
    render: (ctl) => {
      const no = d ? d.card : nextFreeCard(app.state);
      const describedBy = [ctl.data.error ? ctl.id + '-e' : '', isLongName(ctl.data.name) ? ctl.id + '-lh' : ''].filter(Boolean).join(' ');
      return html`
      <form class="form" data-input="form" novalidate>
        <div class="sheet-h">
          <button type="button" class="btn ghost" data-action="dlg-close">${T.cancel}</button>
          <h2 id="${ctl.titleId}" tabindex="-1">${d ? T.editDish : T.newDish}</h2>
          <button type="submit" class="btn ghost strong">${T.save}</button>
        </div>
        <div class="form-body">
          <label class="lbl" for="${ctl.id + '-n'}">${T.name}</label>
          <input class="input${ctl.data.error ? ' invalid' : ''}" id="${ctl.id + '-n'}" type="text" maxlength="80" autocomplete="off" data-input="name" value="${ctl.data.name}" ${ctl.data.error ? html`aria-invalid="true"` : ''} ${describedBy ? html`aria-describedby="${describedBy}"` : ''}>
          <p class="hint len-hint" id="${ctl.id + '-lh'}" aria-live="polite">${isLongName(ctl.data.name) ? T.longNameHint : ''}</p>
          ${
            ctl.data.error
              ? html`<div class="field-err" id="${ctl.id + '-e'}">${ic('i-warn', 's')}<span>${ctl.data.error}</span>${
                  ctl.data.dup ? html`<button type="button" class="btn ghost" data-action="to-dup">${T.toDish}</button>` : ''
                }</div>`
              : ''
          }
          <span class="lbl">${T.category}</span>
          ${catRadios(ctl.id + '-cat', ctl.data.cat)}
          <p class="cardno">${d ? T.cardNoRow(no) : T.cardNoNew(no)}</p>
          ${no === null && !d ? html`<p class="hint warn">${T.noCardFree}</p>` : ''}
          <button type="submit" class="btn primary block">${T.saveDish}</button>
          ${d ? html`<button type="button" class="btn ghost danger block" data-action="delete">${ic('i-leeren', 's')}${T.deleteDish}</button>` : ''}
        </div>
      </form>`;
    },
    inputs: {
      name: (el, ev, ctl) => {
        ctl.data.name = el.value;
        // T-08/T-17: Hinweis sofort beim Tippen, angekündigt (aria-live) und mit dem Feld verknüpft
        const h = ctl.el.querySelector('.len-hint');
        const long = isLongName(el.value);
        if (h && (h.textContent !== '') !== long) h.textContent = long ? T.longNameHint : '';
        const ids = (el.getAttribute('aria-describedby') || '').split(' ').filter((x) => x && x !== h?.id);
        if (long && h) ids.push(h.id);
        if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
        else el.removeAttribute('aria-describedby');
      },
      cat: (el, ev, ctl) => {
        ctl.data.cat = el.value;
      },
      form: (el, ev, ctl, type) => {
        if (type !== 'submit') return;
        ev.preventDefault();
        ctl.data.name = ctl.el.querySelector('input[type=text]').value;
        save(ctl);
      },
    },
    actions: {
      'to-dup': (el, ev, ctl) => {
        const dupId = ctl.data.dup;
        ctl.close('dup');
        openDishForm(dupId);
      },
      delete: async (el, ev, ctl) => {
        const u = usage(app.state, d.id);
        const used = u.fields || u.templates;
        const r = await confirmDialog({
          title: used ? T.delTitleUsed(d.name, u.fields, u.templates) : T.delTitleUnused(d.name),
          text: used ? T.delTextUsed(d.card) : T.delTextUnused(d.card),
          buttons: [{ key: 'del', label: T.del, kind: 'danger' }],
        });
        if (r !== 'del') return;
        ctl.close('deleted');
        commit((s) => deleteDish(s, d.id), { toastText: T.deleted(d.name), focusKey: 'new' });
      },
    },
  });

  function save(ctl) {
    const fail = (msg, dup = null) => {
      ctl.data.error = msg;
      ctl.data.dup = dup;
      ctl.render();
      ctl.el.querySelector('input[type=text]')?.focus();
    };
    const nm = ctl.data.name;
    if (!nm.trim()) return fail(T.errEmptyName);
    if (Array.from(nm.trim()).length > 80) return fail(T.errTooLong);
    if (d) {
      const test = renameDish(structuredClone(app.state), d.id, nm);
      if (test.error === 'duplicate') return fail(T.errDuplicate(test.existing.name, test.existing.card), test.existing.id);
      const renamed = d.name !== nm.trim();
      ctl.close('saved');
      commit(
        (s) => {
          renameDish(s, d.id, nm);
          setDishCategory(s, d.id, ctl.data.cat);
        },
        { toastText: renamed ? T.renamed(d.card) : T.saved, focusKey: 'edit-' + d.id },
      );
    } else {
      const test = createDish(structuredClone(app.state), { name: nm, cat: ctl.data.cat });
      if (test.error === 'duplicate') return fail(T.errDuplicate(test.existing.name, test.existing.card), test.existing.id);
      ctl.close('created');
      const r = commit((s) => createDish(s, { name: nm, cat: ctl.data.cat }), { toastText: test.dish && test.dish.card === null ? T.createdNoCard(nm.trim()) : T.created(nm.trim()) }); // US-13 AK2
      if (r?.dish) {
        app.ui.focusKey = 'edit-' + r.dish.id;
        onCreated?.(r.dish);
      }
    }
    requestRender();
  }
}
