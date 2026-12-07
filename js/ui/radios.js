// Radiogruppen aus Knöpfen nach WAI-ARIA (T-11): nur die gewählte Option ist in der Tab-Reihenfolge
// («roving tabindex»), Pfeiltasten wählen die vorige/nächste Option, Pos1/Ende die erste/letzte.

const RADIO = '[role=radio]:not([disabled])';

function radiosOf(group) {
  return [...group.querySelectorAll(RADIO)].filter((r) => r.closest('[role=radiogroup]') === group);
}

/** tabindex der Optionen aller Radiogruppen unter root setzen. */
export function updateRoving(root = document) {
  for (const g of root.querySelectorAll('[role=radiogroup]')) {
    const rs = radiosOf(g);
    if (!rs.length) continue;
    const cur = rs.find((r) => r.getAttribute('aria-checked') === 'true') || rs[0];
    for (const r of rs) r.tabIndex = r === cur ? 0 : -1;
  }
}

const KEYS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: 'first', End: 'last' };

/** keydown-Behandlung; true, wenn die Taste verarbeitet wurde. */
export function radioKeydown(e) {
  const r = e.target.closest && e.target.closest('[role=radio]');
  if (!r || !(e.key in KEYS) || e.altKey || e.ctrlKey || e.metaKey) return false;
  const g = r.closest('[role=radiogroup]');
  if (!g) return false;
  const rs = radiosOf(g);
  const i = rs.indexOf(r);
  const k = KEYS[e.key];
  const n = k === 'first' ? 0 : k === 'last' ? rs.length - 1 : (i + k + rs.length) % rs.length;
  e.preventDefault();
  const key = rs[n].dataset.focusKey;
  rs[n].click(); // wählt wie ein Tipp; danach kann neu gerendert worden sein
  const again = (key && document.querySelector(`[data-focus-key="${CSS.escape(key)}"]`)) || rs[n];
  if (again.isConnected) again.focus();
  return true;
}

/** Einmalig beim Start: hält tabindex nach jedem Rendern aktuell. */
export function initRadios() {
  let queued = false;
  const run = () => {
    queued = false;
    updateRoving();
  };
  new MutationObserver(() => {
    if (!queued) {
      queued = true;
      queueMicrotask(run);
    }
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-checked'] });
  document.addEventListener('keydown', (e) => radioKeydown(e), true);
  updateRoving();
}
