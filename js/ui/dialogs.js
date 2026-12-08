// <dialog>-Verwaltung (Architektur 3.6, design.md 6.4): showModal, Titel als Name, Escape, Fokusrückgabe.
import { html, toMarkup } from '../html.js';
import { T } from '../texts.js';

let seq = 0;
const stack = [];

export function openDialogs() {
  return stack;
}

export function closeAllDialogs() {
  for (const c of [...stack].reverse()) c.close('cancel');
}

/**
 * openDialog({ kind: 'sheet'|'dialog'|'alert'|'popover', render(ctl), regions?: { name: (ctl) => html },
 *   actions?: { name(el, ev, ctl) }, inputs?: { name(el, ev, ctl) }, onClose?(result), focus?: selector, data? })
 */
export function openDialog(spec) {
  const id = 'dlg' + ++seq;
  const el = document.createElement('dialog');
  el.className = `dlg ${spec.kind || 'dialog'}${spec.className ? ' ' + spec.className : ''}`;
  el.setAttribute('aria-labelledby', id + '-t');
  const opener = document.activeElement;
  const ctl = {
    el,
    id,
    titleId: id + '-t',
    data: spec.data || {},
    spec,
    result: undefined,
    closed: false,
    returnKey: opener?.dataset?.focusKey || null,
    render() {
      const active = document.activeElement;
      const key = el.contains(active) ? active?.dataset?.focusKey : null;
      const grab = spec.kind === 'sheet' ? '<div class="grabber" aria-hidden="true"></div>' : '';
      el.innerHTML = `<div class="dlg-in">${grab}${toMarkup(spec.render(ctl))}</div>`;
      if (key) el.querySelector(`[data-focus-key="${CSS.escape(key)}"]`)?.focus();
    },
    refresh(region) {
      if (!region) return ctl.render();
      const node = el.querySelector(`[data-region="${region}"]`);
      if (!node || !spec.regions?.[region]) return ctl.render();
      const active = document.activeElement;
      const key = node.contains(active) ? active?.dataset?.focusKey : null;
      node.innerHTML = toMarkup(spec.regions[region](ctl));
      if (key) node.querySelector(`[data-focus-key="${CSS.escape(key)}"]`)?.focus();
    },
    close(result) {
      if (ctl.closed) return;
      ctl.closed = true;
      ctl.result = result;
      if (el.open) el.close();
      el.remove();
      const i = stack.indexOf(ctl);
      if (i >= 0) stack.splice(i, 1);
      if (!stack.length) document.documentElement.classList.remove('dlg-open');
      spec.onClose?.(result, ctl);
      // Fokus zurück zum Auslöser (oder dessen Nachfolger nach dem Neurendern)
      const target =
        (ctl.returnKey && document.querySelector(`[data-focus-key="${CSS.escape(ctl.returnKey)}"]`)) ||
        (opener && opener.isConnected ? opener : null) ||
        (spec.returnFocus && document.querySelector(spec.returnFocus));
      if (target && !stack.length) target.focus({ preventScroll: true });
      else if (stack.length) stack[stack.length - 1].el.querySelector('[data-autofocus], h2')?.focus();
    },
  };
  ctl.render();
  el.addEventListener('cancel', (e) => {
    e.preventDefault();
    ctl.close('cancel');
  });
  el.addEventListener('click', (e) => {
    // Klick auf den Hintergrund (ausserhalb des Inhalts) schliesst, wenn nichts verloren geht
    if (e.target !== el || spec.closeOnScrim === false || spec.kind === 'alert') return;
    // nur echte Klicks auf den Hintergrund (ausserhalb des Rahmens), nicht das Ende einer Wischgeste im Sheet
    const r = el.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) ctl.close('cancel');
  });
  document.getElementById('dialogs').append(el);
  stack.push(ctl);
  document.documentElement.classList.add('dlg-open');
  el.showModal();
  if (spec.kind === 'popover' && spec.anchor) placePopover(el, spec.anchor, ctl);
  if (spec.kind === 'sheet') enableSwipeClose(el, ctl);
  const f = (spec.focus && el.querySelector(spec.focus)) || el.querySelector('[data-autofocus]') || el.querySelector('h2');
  if (f) {
    if (!f.hasAttribute('tabindex') && f.tagName === 'H2') f.setAttribute('tabindex', '-1');
    f.focus();
  }
  spec.afterOpen?.(ctl);
  return ctl;
}

/**
 * iPad-Popover (design.md § 12.5): 320 × max. 560 px neben dem Feld, rechts zuerst, sonst links; Pfeil zum Feld;
 * Feld währenddessen markiert. Kein Abdunkeln (CSS), Klick ausserhalb schliesst.
 */
function placePopover(el, anchor, ctl) {
  const place = () => {
    if (!anchor.isConnected) return;
    const a = anchor.getBoundingClientRect();
    const w = Math.min(320, window.innerWidth - 24);
    const h = Math.min(560, window.innerHeight - 24);
    const right = a.right + 12 + w <= window.innerWidth - 8;
    const left = right ? a.right + 12 : Math.max(8, a.left - 12 - w);
    const top = Math.max(12, Math.min(a.top, window.innerHeight - h - 12));
    Object.assign(el.style, { position: 'fixed', margin: '0', left: left + 'px', top: top + 'px', width: w + 'px', maxHeight: h + 'px' });
    el.classList.toggle('arrow-left', right);
    el.classList.toggle('arrow-right', !right);
    el.style.setProperty('--arrow-y', Math.max(16, Math.min(h - 24, a.top + 20 - top)) + 'px');
  };
  anchor.classList.add('popover-anchor');
  place();
  const onResize = () => place();
  window.addEventListener('resize', onResize);
  const prev = ctl.spec.onClose;
  ctl.spec.onClose = (r, c) => {
    window.removeEventListener('resize', onResize);
    document.querySelectorAll('.popover-anchor').forEach((n) => n.classList.remove('popover-anchor'));
    prev?.(r, c);
  };
  // Klick ausserhalb (auf den transparenten Hintergrund) = «Fertig»
  el.addEventListener('click', (e) => {
    if (e.target !== el) return;
    const r = el.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) ctl.close('done');
  });
}

/**
 * Sheets (iPhone): Wischen nach unten auf Grabber oder Kopf schliesst wie «Fertig» (design.md § 12.3, V-05q).
 * Schwelle 80 px oder > 0,5 px/ms; darunter federt das Sheet zurück.
 */
function enableSwipeClose(el, ctl) {
  let start = null;
  el.addEventListener('pointerdown', (e) => {
    if (!matchMedia('(max-width: 699px)').matches) return;
    const head = e.target.closest('.grabber, .sheet-h');
    if (!head || e.target.closest('button, input, a')) return;
    start = { y: e.clientY, t: e.timeStamp, id: e.pointerId };
    el.setPointerCapture?.(e.pointerId);
    el.style.transition = 'none';
  });
  el.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dy = Math.max(0, e.clientY - start.y);
    el.style.transform = dy ? `translateY(${dy}px)` : '';
  });
  const end = (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dy = e.clientY - start.y;
    const v = dy / Math.max(1, e.timeStamp - start.t);
    start = null;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.style.transition = reduce ? 'none' : 'transform 0.2s ease';
    el.style.transform = '';
    if (dy >= 80 || (dy > 10 && v > 0.5)) ctl.close(ctl.spec.swipeResult || 'done');
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', (e) => {
    if (start && e.pointerId === start.id) {
      start = null;
      el.style.transform = '';
    }
  });
}

/** Delegierte Ereignisse für Dialoge; → true, wenn behandelt. */
export function dispatchDialogEvent(type, target, ev) {
  const dlgEl = target.closest?.('dialog.dlg');
  if (!dlgEl) return false;
  const ctl = stack.find((c) => c.el === dlgEl);
  if (!ctl) return false;
  if (type === 'click') {
    const a = target.closest('[data-action]');
    if (!a || !dlgEl.contains(a)) return true;
    if (a.getAttribute('aria-disabled') === 'true' && !a.hasAttribute('data-allow-disabled')) return true;
    const name = a.dataset.action;
    if (name === 'dlg-close') {
      ctl.close(a.dataset.result || 'cancel');
      return true;
    }
    ctl.spec.actions?.[name]?.(a, ev, ctl);
    return true;
  }
  const inp = target.closest('[data-input]');
  if (inp && dlgEl.contains(inp)) {
    const h = ctl.spec.inputs?.[inp.dataset.input];
    if (h) h(inp, ev, ctl, type);
  }
  return true;
}

/**
 * Bestätigung (Alert). buttons: [{ key, label, kind: 'danger'|'primary'|'secondary', keepOpen? , onClick? }]
 * → Promise<key | 'cancel'>; Fokus startet auf «Abbrechen».
 */
export function confirmDialog({ title, text = '', extra = '', body = '', buttons = [], cancelLabel = T.cancel, kind = 'alert' }) {
  return new Promise((resolve) => {
    openDialog({
      kind,
      focus: '[data-result="cancel"]',
      render: (ctl) => html`
        <h2 class="dlg-title" id="${ctl.titleId}">${title}</h2>
        ${text ? html`<p class="dlg-text">${text}</p>` : ''}
        ${extra ? html`<p class="dlg-text sub">${extra}</p>` : ''}
        ${body}
        <div class="dlg-actions${buttons.length > 1 ? ' many' : ''}">
          <button type="button" class="btn tonal" data-action="dlg-close" data-result="cancel" data-focus-key="cancel">${cancelLabel}</button>
          ${buttons.map(
            (b) => html`<button type="button" class="btn ${b.kind || 'primary'}" data-action="confirm-btn" data-key="${b.key}" data-focus-key="${'b-' + b.key}">${
              ctl.data.labels?.[b.key] || b.label
            }</button>`,
          )}
        </div>`,
      actions: {
        'confirm-btn': (el, ev, ctl) => {
          const b = buttons.find((x) => x.key === el.dataset.key);
          if (b?.keepOpen) {
            b.onClick?.(ctl);
            return;
          }
          ctl.close(el.dataset.key);
        },
      },
      onClose: (r) => resolve(r),
    });
  });
}
