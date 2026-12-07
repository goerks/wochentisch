// <dialog>-Verwaltung (Architektur 3.6, design.md 6.4): showModal, Titel als Name, Escape, Fokusrückgabe.
import { html, toMarkup } from '../html.js';
import { T } from '../texts.js';
import { armTapGuard } from './tapguard.js';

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
      el.innerHTML = `<div class="dlg-in">${toMarkup(spec.render(ctl))}</div>`;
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
      armTapGuard(); // T-03: zweiter Tipp auf «Speichern» trifft sonst die Liste darunter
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
    if (e.target === el && spec.closeOnScrim !== false && spec.kind !== 'alert') ctl.close('cancel');
  });
  document.getElementById('dialogs').append(el);
  stack.push(ctl);
  document.documentElement.classList.add('dlg-open');
  el.showModal();
  const f = (spec.focus && el.querySelector(spec.focus)) || el.querySelector('[data-autofocus]') || el.querySelector('h2');
  if (f) {
    if (!f.hasAttribute('tabindex') && f.tagName === 'H2') f.setAttribute('tabindex', '-1');
    f.focus();
  }
  spec.afterOpen?.(ctl);
  return ctl;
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
export function confirmDialog({ title, text = '', extra = '', buttons = [], cancelLabel = T.cancel, kind = 'alert' }) {
  return new Promise((resolve) => {
    openDialog({
      kind,
      focus: '[data-result="cancel"]',
      render: (ctl) => html`
        <h2 class="dlg-title" id="${ctl.titleId}">${title}</h2>
        ${text ? html`<p class="dlg-text">${text}</p>` : ''}
        ${extra ? html`<p class="dlg-text sub">${extra}</p>` : ''}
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
