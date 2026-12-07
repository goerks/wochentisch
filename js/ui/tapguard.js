// Schutz vor Doppeltipp (T-02, T-03): Nach einem Tipp, der die Oberfläche unter dem Finger verändert
// (Eintrag entfernen, Dialog schliessen), wird der unmittelbar folgende Tipp an derselben Stelle ignoriert,
// wenn er zum selben Doppeltipp gehört. Zeiten aus Event.timeStamp (unabhängig von der Uhr der App).

const WINDOW_MS = 500; // zweiter Klick eines Doppelklicks (detail ≥ 2)
const FAST_MS = 300; // Touch melden nicht alle Browser mit detail: sehr schneller zweiter Tipp (nicht bei Maus)
const RADIUS = 40;
let last = null;
let armed = null;

/** Jeden Klick merken (Capture-Phase, nach der Prüfung). */
export function noteClick(ev) {
  if (ev.detail === 0) return; // Tastatur
  last = { x: ev.clientX, y: ev.clientY, t: ev.timeStamp };
}

/** Nach einer verändernden Aktion aufrufen; massgebend ist der auslösende Tipp. */
export function armTapGuard() {
  armed = last;
}

/** true, wenn dieser Klick der ungewollte zweite Tipp ist. Jeder Klick hebt den Schutz auf. */
export function blockedByTapGuard(ev) {
  if (!armed || ev.detail === 0) return false;
  const a = armed;
  armed = null;
  const dt = ev.timeStamp - a.t;
  return dt >= 0 && dt <= WINDOW_MS && Math.hypot(ev.clientX - a.x, ev.clientY - a.y) <= RADIUS && (ev.detail >= 2 || (dt <= FAST_MS && ev.pointerType !== 'mouse'));
}
