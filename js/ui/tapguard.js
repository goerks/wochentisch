// Zentraler Schutz vor Doppeltipp (T-02, T-03, T-16, E-D24): Löst ein Tipp eine Aktion aus, die den Inhalt unter dem
// Finger austauscht (Eintrag entfernen, Dialog schliessen oder wechseln, Folgefrage im selben Dialog, Liste rückt nach),
// trifft der zweite Tipp eines Doppeltipps ein anderes Bedienelement. Genau dieser zweite Tipp wird ignoriert.
// Regel: Ein Klick wird verworfen, wenn er höchstens 40 px neben dem vorigen liegt, zum selben Doppeltipp gehört
// (detail ≥ 2 innerhalb 500 ms, oder Touch/Stift innerhalb 300 ms) und ein ANDERES Bedienelement trifft als der
// vorige Klick. Wiederholte Tipps auf denselben Knopf bleiben erlaubt (Stepper «mehr»/«weniger», NFR-34; in der
// Auswahl verwirft picker.js einen zweiten Tipp auf dieselbe Zeile innerhalb von 400 ms, design.md § 12.3).
// data-repeat (Stepper) nimmt ein Element ganz aus. Ein dritter Tipp derselben
// Serie wird ebenfalls verworfen. Tastatur (detail 0) und Maus-Einzelklicks sind nicht betroffen.

const WINDOW_MS = 500;
const FAST_MS = 300;
const RADIUS = 40;
const CONTROL = 'button, a, input, select, textarea, label, summary, [role=button], [role=radio], [role=checkbox], [role=tab], [role=link], [data-action]';
let prev = null;

/** Merkmal des getroffenen Bedienelements (stabil über Neu-Rendern hinweg). */
export function controlSignature(target) {
  let el = target && target.closest ? target.closest(CONTROL) : null;
  if (!el) return 'none';
  // J-05: Label und sein Eingabeelement sind dasselbe Bedienelement (der Browser leitet den Tipp aufs Label als zweiten
  // Klick ans input weiter – das ist dieselbe Geste, kein Doppeltipp)
  if (el.tagName === 'LABEL' && el.control) el = el.control;
  const d = el.dataset || {};
  if (d.focusKey) return 'fk|' + d.focusKey + '|' + (el.getAttribute('aria-label') || ''); // stabil über Neu-Rendern, auch wenn sich der Text ändert (z. B. Zähler)
  return [el.tagName, el.getAttribute('aria-label') || '', d.action || '', d.value || '', d.id || '', d.date || '', d.meal || '', d.index || '', el.getAttribute('href') || '', (el.textContent || '').trim().slice(0, 60)].join('|');
}

/** Reine Entscheidung (testbar): prev/cur = { x, y, t, detail, pointerType, sig } → true = verwerfen */
export function isSecondTap(p, c) {
  if (!p || c.detail === 0) return false;
  const dt = c.t - p.t;
  if (dt < 0 || dt > WINDOW_MS) return false;
  if (Math.hypot(c.x - p.x, c.y - p.y) > RADIUS) return false;
  const sameTap = c.detail >= 2 || (dt <= FAST_MS && c.pointerType && c.pointerType !== 'mouse');
  return sameTap && c.sig !== p.sig && !c.repeat;
}

/** Capture-Handler für jeden Klick: true, wenn der Klick verworfen werden soll. */
export function checkClick(ev) {
  if (ev.detail === 0) return false; // Tastatur, programmatisch
  const cur = { x: ev.clientX, y: ev.clientY, t: ev.timeStamp, detail: ev.detail, pointerType: ev.pointerType, sig: controlSignature(ev.target), repeat: !!ev.target.closest?.('[data-repeat]') };
  // J-05: vom Label weitergeleiteter Klick aufs eigene Steuerelement (gleiche Geste) nie verwerfen
  if (prev && prev.control && prev.control === ev.target && ev.timeStamp - prev.t <= FAST_MS) {
    prev = { ...prev, control: null };
    return false;
  }
  const lab = ev.target.closest?.('label');
  cur.control = lab && lab.control ? lab.control : null;
  if (isSecondTap(prev, cur)) {
    prev = { ...prev, t: cur.t, x: cur.x, y: cur.y }; // Serie fortsetzen: auch der dritte Tipp wird verworfen
    return true;
  }
  prev = cur;
  return false;
}
