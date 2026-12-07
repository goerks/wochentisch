// Gericht-Auswahl (design.md 5.2): Suche, Kategorie-Filter, gruppierte Liste, «neu anlegen».
import { html } from '../html.js';
import { CATEGORIES, cat } from '../categories.js';
import { createDish, findDishByName, effectiveMeal, nextFreeCard, searchDishes, dishById } from '../store.js';
import { isLongName, T, q } from '../texts.js';
import { cleanName } from '../model.js';
import { app, commit } from './state.js';
import { openDialog } from './dialogs.js';
import { glyph, ic } from './icons.js';

export function catRadios(name, current, cls = 'catpick') {
  return html`<div class="${cls}" role="radiogroup" aria-label="${T.category}">
    ${CATEGORIES.map(
      (c) => html`<label class="catopt" data-cat="${c.key}">
        <input type="radio" name="${name}" value="${c.key}" data-input="cat" ${c.key === current ? html`checked` : ''}>
        ${glyph(c.key)}<span>${c.label}</span><span class="radio" aria-hidden="true"></span>
      </label>`,
    )}
  </div>`;
}

export function filterPills(current) {
  return html`<div class="pills" role="group" aria-label="${T.filter}">
    <button type="button" class="pill-f" aria-pressed="${!current}" data-action="filter" data-cat="">${T.filterAll}</button>
    ${CATEGORIES.map(
      (c) => html`<button type="button" class="pill-f" data-cat="${c.key}" aria-pressed="${current === c.key}" data-action="filter">${glyph(c.key, 'xs')}${c.label}</button>`,
    )}
  </div>`;
}

/** Gruppierte Gerichteliste. row(d) → html einer Zeile */
export function groupedList(dishes, row) {
  return CATEGORIES.map((c) => {
    const list = dishes.filter((d) => d.cat === c.key);
    if (!list.length) return '';
    return html`<h3 class="l-sec" data-cat="${c.key}">${glyph(c.key)}<span>${c.label}</span><span class="n">${list.length}</span></h3>
      <div class="rows">${list.map(row)}</div>`;
  });
}

/**
 * Öffnet die Auswahl.
 * opts: { title, date, meal (für «im Feld»), allowCreate, onPick(dishId, ctl) }
 */
export function openDishPicker(opts) {
  const inField = () => (opts.date ? effectiveMeal(app.state, opts.date, opts.meal) : []);
  const summary = () => {
    const ids = inField();
    if (!opts.date) return '';
    return ids.length ? T.inField(ids.map((id) => dishById(app.state, id)?.name).filter(Boolean).join(', ')) : T.fieldEmpty;
  };
  const list = (ctl) => {
    const { query = '', filter = null, creating = false, newCat = 'haupt' } = ctl.data;
    const res = searchDishes(app.state, query, filter);
    const exact = query.trim() ? findDishByName(app.state, query) : null;
    const field = inField();
    const row = (d) => {
      const n = field.filter((x) => x === d.id).length;
      return html`<button type="button" class="row${exact && exact.id === d.id ? ' exact' : ''}" data-cat="${d.cat}" data-action="pick" data-repeat data-id="${d.id}" aria-label="${d.name}" aria-describedby="${'pd-' + ctl.id + d.id}" data-focus-key="${'pick-' + d.id}">
        <span class="sw" aria-hidden="true"></span><span class="nm">${d.name}</span>
        <span class="meta" id="${'pd-' + ctl.id + d.id}">${exact && exact.id === d.id ? html`<span class="badge info">${T.exists}</span>` : ''}${
          n ? html`<span class="in">${ic('i-check', 'xs')}${n > 1 ? T.badgeInN(n) : T.badgeIn}</span>` : ''
        }<span class="no">${T.cardNo(d.card)}</span></span>
      </button>`;
    };
    let body;
    if (!app.state.dishes.length && !query.trim()) body = html`<p class="empty-t">${T.noDishes}</p>`;
    else if (!res.length) body = html`<p class="empty-t">${filter && !query.trim() ? T.noInCategory : T.noResult}</p>`;
    else {
      const ordered = exact ? [exact, ...res.filter((d) => d.id !== exact.id)] : res;
      body = exact
        ? html`<div class="rows">${row(exact)}</div>${groupedList(ordered.slice(1), row)}`
        : groupedList(ordered, row);
    }
    const name = cleanName(query, 80);
    let create = '';
    if (opts.allowCreate && name && !exact) {
      if (!creating) {
        create = html`<div class="rows create-rows"><button type="button" class="row create" data-action="start-create" data-focus-key="start-create" ${isLongName(name) ? html`aria-describedby="${ctl.id + '-lh0'}"` : ''}>${ic('i-plus')}<span class="nm">${T.createNew(name)}</span></button>${isLongName(name) ? html`<p class="hint len-hint" id="${ctl.id + '-lh0'}">${T.longNameHint}</p>` : ''}</div>`;
      } else {
        const no = nextFreeCard(app.state);
        create = html`<div class="newbox" role="group" aria-labelledby="${ctl.id + '-nb'}">
          <h3 id="${ctl.id + '-nb'}">${T.createNew(name)}</h3>
          <p>${no === null ? T.noCardFree : T.createText(no)}</p>
          ${isLongName(name) ? html`<p class="hint len-hint" id="${ctl.id + '-lh'}">${T.longNameHint}</p>` : ''}
          ${catRadios(ctl.id + '-cat', newCat)}
          <button type="button" class="btn primary block" data-action="create" data-focus-key="create" ${isLongName(name) ? html`aria-describedby="${ctl.id + '-lh'}"` : ''}>${T.createAdd}</button>
        </div>`;
      }
    }
    return html`${body}${create}<p class="tonote">${ic('i-info', 's')}<span>${T.pickHelp}</span></p>`;
  };

  return openDialog({
    kind: 'sheet',
    className: 'picker',
    data: { query: '', filter: null, creating: false, newCat: 'haupt' },
    render: (ctl) => html`
      <div class="sheet-h">
        <span></span>
        <h2 id="${ctl.titleId}" tabindex="-1">${opts.title}</h2>
        <button type="button" class="btn ghost" data-action="dlg-close" data-result="done">${T.done}</button>
      </div>
      ${opts.dateLine ? html`<p class="sheet-date">${opts.dateLine}</p>` : ''}
      ${opts.date ? html`<p class="sheet-sub" aria-live="polite" data-region="summary">${summary()}</p>` : ''}
      <div class="search">${ic('i-suche', 's')}<input type="search" aria-label="${T.search}" placeholder="${T.search}" data-input="search" data-focus-key="search" autocomplete="off" enterkeyhint="search" value="${ctl.data.query}"><button type="button" class="icon-btn clear" aria-label="${T.clearSearch}" data-action="clear-search">${ic('i-x', 's')}</button></div>
      <div data-region="pills">${filterPills(ctl.data.filter)}</div>
      <div class="list" data-region="list">${list(ctl)}</div>`,
    regions: { list, summary: () => html`${summary()}`, pills: (ctl) => filterPills(ctl.data.filter) },
    inputs: {
      search: (el, ev, ctl, type) => {
        if (type !== 'input') return;
        ctl.data.query = el.value;
        ctl.data.creating = false;
        ctl.refresh('list');
      },
      cat: (el, ev, ctl) => {
        ctl.data.newCat = el.value;
      },
    },
    actions: {
      filter: (el, ev, ctl) => {
        ctl.data.filter = el.dataset.cat || null;
        ctl.refresh('pills');
        ctl.refresh('list');
      },
      'clear-search': (el, ev, ctl) => {
        ctl.data.query = '';
        ctl.data.creating = false;
        const i = ctl.el.querySelector('input[type=search]');
        i.value = '';
        i.focus();
        ctl.refresh('list');
      },
      pick: (el, ev, ctl) => {
        opts.onPick(el.dataset.id, ctl);
        if (ctl.closed) return;
        el.classList.add('flash');
        ctl.refresh('summary');
        ctl.refresh('list');
      },
      'start-create': (el, ev, ctl) => {
        ctl.data.creating = true;
        ctl.refresh('list');
        ctl.el.querySelector('.newbox input:checked')?.focus();
      },
      create: (el, ev, ctl) => {
        const r = commit((s) => createDish(s, { name: ctl.data.query, cat: ctl.data.newCat }));
        if (r.error === 'duplicate') {
          opts.onPick(r.existing.id, ctl);
        } else if (r.dish) {
          opts.onPick(r.dish.id, ctl);
        }
        if (ctl.closed) return;
        ctl.data.query = '';
        ctl.data.creating = false;
        const i = ctl.el.querySelector('input[type=search]');
        if (i) i.value = '';
        ctl.refresh('summary');
        ctl.refresh('list');
        ctl.el.querySelector('h2')?.focus();
      },
    },
  });
}

export { cat };
