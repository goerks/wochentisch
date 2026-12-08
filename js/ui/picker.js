// Gericht-Auswahl (design.md 5.2): Suche, Kategorie-Filter, gruppierte Liste, «neu anlegen».
import { html } from '../html.js';
import { CATEGORIES, cat } from '../categories.js';
import { createDish, findDishByName, effectiveMeal, matchDish, nextFreeCard, searchDishes, dishById, suggestions } from '../store.js';
import { MEAL_LABEL, weekdayIndex } from '../planweek.js';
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

/** Name mit unterstrichener Trefferstelle (V-03q). */
export function hitName(name, query) {
  const m = query && query.trim() ? matchDish(name, query) : null;
  if (!m || m.start < 0 || m.end <= m.start) return html`${name}`;
  const ch = Array.from(name);
  return html`${ch.slice(0, m.start).join('')}<u class="hit">${ch.slice(m.start, m.end).join('')}</u>${ch.slice(m.end).join('')}`;
}

/** Ergebnisliste mit Suchtext: eine Liste «Treffer» mit Anzahl (nicht nach Kategorie gruppiert). */
export function hitList(dishes, row) {
  return html`<h3 class="l-sec hits"><span>${T.hits}</span><span class="n">${dishes.length}</span></h3><div class="rows">${dishes.map(row)}</div>`;
}

const WD_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

/**
 * Öffnet die Auswahl (design.md § 12.3, V-12).
 * opts: { title, dateLine, date, meal (Feld), allowCreate, onPick(dishId, ctl), onRemove(index), anchor (Feld-Element für das iPad-Popover) }
 */
export function openDishPicker(opts) {
  const inField = () => (opts.date ? effectiveMeal(app.state, opts.date, opts.meal) : []);
  const names = (ids) => ids.map((id) => dishById(app.state, id)?.name).filter(Boolean).join(', ');
  // Live-Region (visuell versteckt): «Pizza hinzugefügt. Im Feld: Pizza, Salat»
  const summary = (ctl) => {
    if (!opts.date) return '';
    const ids = inField();
    const st = ids.length ? T.inField(names(ids)) : T.fieldEmpty;
    return ctl?.data.last ? `${ctl.data.last} ${st}` : st;
  };
  const chips = () => {
    const ids = inField();
    if (!opts.date || !ids.length) return '';
    return html`<h3 class="l-sec xs">${T.inFieldHead}</h3><ul class="field-chips" aria-label="${T.inFieldHead}">${ids.map((id, i) => {
      const d = dishById(app.state, id);
      if (!d) return '';
      return html`<li class="fchip" data-cat="${d.cat}">${glyph(d.cat, 'xs')}<span class="nm">${d.name}</span><button type="button" class="fchip-x" aria-label="${T.remove(d.name)}" data-action="field-remove" data-index="${i}" data-focus-key="${'frm-' + i}">${ic('i-x', 's')}</button></li>`;
    })}</ul>`;
  };
  const list = (ctl) => {
    const { query = '', filter = null, creating = false, newCat = 'haupt' } = ctl.data;
    const typing = !!query.trim();
    const res = searchDishes(app.state, query, typing ? null : filter);
    const exact = typing ? findDishByName(app.state, query) : null;
    const field = inField();
    const row = (d, hint = '', prefix = 'pick-') => {
      const n = field.filter((x) => x === d.id).length;
      const did = 'pd-' + ctl.id + prefix + d.id;
      return html`<button type="button" class="row${exact && exact.id === d.id ? ' exact' : ''}" data-cat="${d.cat}" data-action="pick" data-id="${d.id}" aria-label="${d.name}" aria-describedby="${did}" data-focus-key="${prefix + d.id}">
        <span class="sw" aria-hidden="true"></span><span class="nm">${hitName(d.name, query)}</span>
        <span class="meta" id="${did}">${exact && exact.id === d.id ? html`<span class="badge info">${T.exists}</span>` : ''}${
          n ? html`<span class="in">${ic('i-check', 'xs')}${n > 1 ? T.badgeInN(n) : T.badgeIn}</span>` : ''
        }${hint ? html`<span class="why">${hint}</span>` : html`<span class="no">${T.cardNo(d.card)}</span>`}</span>
      </button>`;
    };
    let body;
    if (!app.state.dishes.length && !typing) body = html`<p class="empty-t">${T.noDishes}</p>`;
    else if (typing) {
      const ordered = exact ? [exact, ...res.filter((d) => d.id !== exact.id)] : res;
      body = ordered.length ? hitList(ordered, (d) => row(d)) : html`<p class="empty-t">${T.noResult}</p>`;
    } else {
      // Vorschläge aus der Historie (nur bei leerem Suchfeld)
      let sug = '';
      if (opts.date) {
        const list = suggestions(app.state, opts.date, opts.meal, 6);
        const wd = WD_SHORT[weekdayIndex(opts.date)];
        if (list.length)
          sug = html`<h3 class="l-sec sug">${T.suggestions}</h3><div class="rows">${list.map((x) =>
            row(x.dish, x.often ? T.sugOften : x.weeksAgo === 1 ? T.sugLast(wd, MEAL_LABEL[opts.meal]) : T.sugWeeks(x.weeksAgo), 'sug-'),
          )}</div>`;
      }
      const all = res.length ? groupedList(res, (d) => row(d)) : html`<p class="empty-t">${filter ? T.noInCategory : T.noResult}</p>`;
      body = html`${sug}<h3 class="l-sec all"><span>${T.allDishes}</span><span class="n">${app.state.dishes.length}</span></h3>${filterPills(filter)}${all}`;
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
  const search = (ctl) => ctl.el.querySelector('input[type=search]');
  const afterAdd = (ctl, id) => {
    ctl.data.last = T.added(dishById(app.state, id)?.name || '');
    // V-02q: Suche leeren, Fokus bleibt im Suchfeld (nicht bei leerem Suchtext: Liste behält Scrollposition)
    if (ctl.data.query) {
      ctl.data.query = '';
      ctl.data.creating = false;
      const i = search(ctl);
      if (i) {
        i.value = '';
        i.focus();
      }
      ctl.el.classList.remove('typing');
      ctl.refresh('list');
    } else ctl.refresh('list');
    ctl.refresh('chips');
    ctl.refresh('summary');
  };
  const pickId = (ctl, id) => {
    opts.onPick(id, ctl);
    if (ctl.closed) return;
    afterAdd(ctl, id);
  };
  let lastPick = { id: null, t: -1e9 };
  const popover = !!opts.anchor && layoutIsWide();

  return openDialog({
    kind: popover ? 'popover' : 'sheet',
    className: 'picker',
    focus: 'input[type=search]', // V-01q
    anchor: popover ? opts.anchor : null,
    data: { query: '', filter: null, creating: false, newCat: 'haupt', last: '' },
    render: (ctl) => html`
      <div class="sheet-h">
        <span></span>
        <h2 id="${ctl.titleId}" tabindex="-1">${opts.title}</h2>
        <button type="button" class="btn ghost" data-action="dlg-close" data-result="done">${T.done}</button>
      </div>
      ${opts.dateLine ? html`<p class="sheet-date">${opts.dateLine}</p>` : ''}
      ${opts.date ? html`<p class="vh" aria-live="polite" data-region="summary">${summary(ctl)}</p>` : ''}
      <div class="chips-wrap" data-region="chips">${chips()}</div>
      <div class="search">${ic('i-suche', 's')}<input type="search" aria-label="${T.search}" placeholder="${T.search}" data-input="search" data-focus-key="search" autocomplete="off" enterkeyhint="search" value="${ctl.data.query}"><button type="button" class="icon-btn clear" aria-label="${T.clearSearch}" data-action="clear-search">${ic('i-x', 's')}</button></div>
      <div class="list" data-region="list">${list(ctl)}</div>`,
    regions: { list, summary: (ctl) => html`${summary(ctl)}`, chips },
    afterOpen: (ctl) => {
      // Scrollen der Liste schliesst die Tastatur (design.md § 12.3)
      ctl.el.querySelector('.list')?.addEventListener('scroll', () => {
        const i = search(ctl);
        if (i && document.activeElement === i && !ctl.data.query) i.blur();
      }, { passive: true });
      search(ctl)?.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const res = searchDishes(app.state, ctl.data.query);
        if (ctl.data.query.trim() && res.length === 1) pickId(ctl, res[0].id); // nur bei genau einem Treffer
      });
    },
    inputs: {
      search: (el, ev, ctl, type) => {
        if (type !== 'input') return;
        ctl.data.query = el.value;
        ctl.data.creating = false;
        ctl.el.classList.toggle('typing', !!el.value.trim()); // V-04q: Platz für Treffer
        ctl.refresh('list');
      },
      cat: (el, ev, ctl) => {
        ctl.data.newCat = el.value;
      },
    },
    actions: {
      filter: (el, ev, ctl) => {
        ctl.data.filter = el.dataset.cat || null;
        ctl.refresh('list');
      },
      'clear-search': (el, ev, ctl) => {
        ctl.data.query = '';
        ctl.data.creating = false;
        const i = search(ctl);
        i.value = '';
        i.focus();
        ctl.refresh('list');
      },
      pick: (el, ev, ctl) => {
        // V-09q: zweiter Tipp auf dieselbe Zeile innerhalb von 400 ms wird ignoriert
        const t = ev?.timeStamp ?? 0;
        if (ev?.detail !== 0 && lastPick.id === el.dataset.id && t - lastPick.t < 400) return;
        lastPick = { id: el.dataset.id, t };
        pickId(ctl, el.dataset.id);
      },
      'field-remove': (el, ev, ctl) => {
        const idx = Number(el.dataset.index);
        const d = dishById(app.state, inField()[idx]);
        opts.onRemove?.(idx);
        ctl.data.last = T.removedName(d?.name || '');
        ctl.refresh('chips');
        ctl.refresh('list');
        ctl.refresh('summary');
        const next = ctl.el.querySelector(`[data-focus-key="frm-${Math.min(idx, inField().length - 1)}"]`);
        (next || search(ctl))?.focus();
      },
      'start-create': (el, ev, ctl) => {
        ctl.data.creating = true;
        ctl.refresh('list');
        ctl.el.querySelector('.newbox input:checked')?.focus();
      },
      create: (el, ev, ctl) => {
        const r = commit((s) => createDish(s, { name: ctl.data.query, cat: ctl.data.newCat }));
        const id = r.error === 'duplicate' ? r.existing.id : r.dish?.id;
        if (id) pickId(ctl, id);
      },
    },
  });
}

/** iPad (Raster oder «Tage» auf breitem Bildschirm): Popover statt Sheet. */
function layoutIsWide() {
  return app.ui.layout === 'raster' || app.ui.layout === 'regular';
}

export { cat };
