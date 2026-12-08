// Meldung mit optionaler Aktion (design.md 6.6). Nur ein Toast gleichzeitig; Timer pausiert bei Fokus/Berührung.
import { html, toMarkup } from '../html.js';
import { ic } from './icons.js';

let timer = null;
let current = null;

function region() {
  return document.getElementById('toast');
}

export function hideToast() {
  clearTimeout(timer);
  timer = null;
  current = null;
  const r = region();
  if (r) r.innerHTML = '';
}

/** toast(text, { action, onAction, ms }) */
export function toast(text, { action = null, onAction = null, ms = 6000, kind = 'ok', keepOnRoute = false } = {}) {
  const r = region();
  if (!r) return;
  clearTimeout(timer);
  const id = Symbol('toast');
  current = { id, onAction, ms, remaining: ms, started: Date.now(), keep: keepOnRoute };
  r.innerHTML = toMarkup(html`<div class="toast${kind === 'warn' ? ' warn' : ''}">${ic(kind === 'warn' ? 'i-warn' : 'i-check', 's')}<span class="t">${text}</span>${
    action ? html`<button type="button" class="btn toast-btn" data-toast-action>${action}</button>` : ''
  }</div>`);
  const start = () => {
    clearTimeout(timer);
    current.started = Date.now();
    timer = setTimeout(() => {
      if (current?.id === id) hideToast();
    }, current.remaining);
  };
  start();
  const el = r.firstElementChild;
  const pause = () => {
    if (current?.id !== id) return;
    clearTimeout(timer);
    current.remaining = Math.max(1500, current.remaining - (Date.now() - current.started));
  };
  const resume = () => current?.id === id && start();
  el.addEventListener('focusin', pause);
  el.addEventListener('focusout', resume);
  el.addEventListener('pointerenter', pause);
  el.addEventListener('pointerleave', resume);
  el.querySelector('[data-toast-action]')?.addEventListener('click', () => {
    const fn = current?.onAction;
    hideToast();
    fn?.();
  });
}

/** V-07q: Beim Wechsel des Hauptbereichs schliessen Toasts; ausser einem, der den Wechsel selbst auslöst (Import). */
export function onAreaChange() {
  if (!current) return;
  if (current.keep) current.keep = false;
  else hideToast();
}

/** Ansage nur für Screenreader. */
export function announce(text) {
  const l = document.getElementById('live');
  if (!l) return;
  l.textContent = '';
  setTimeout(() => (l.textContent = text), 30);
}
