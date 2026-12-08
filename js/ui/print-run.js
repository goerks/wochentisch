// Druckauftrag ausführen (Architektur 3.9, P-01): genau eine @page-Regel je Auftrag.
// Die Seiten gehen als HTML an platform.print (R-12); der Web-Adapter füllt #print-root.
// E-D51: alles synchron im Klick (Nutzeraktivierung für Safari); #print-root bleibt nach «afterprint» gefüllt,
// weil iOS/iPadOS-Safari «afterprint» schon vor dem Schliessen des Druckdialogs meldet (WebKit-Bug 245171)
// und Firefox sofort. Geleert wird beim nächsten Auftrag (überschreibt) und beim Verlassen von «Drucken».
import { platform } from '../platform.js';

let pageSheet = null;
let pageStyle = null;

/** Wartezeit, bis ein Druckdialog sich gemeldet haben muss (beforeprint bzw. matchMedia('print')). */
export const PRINT_DIALOG_MS = 1500;

function setPage(orientation) {
  const rule = `@page { size: A4 ${orientation}; margin: 0 }`;
  try {
    if (!pageSheet) pageSheet = new CSSStyleSheet();
    pageSheet.replaceSync(rule);
    if (!document.adoptedStyleSheets.includes(pageSheet)) document.adoptedStyleSheets = [...document.adoptedStyleSheets, pageSheet];
  } catch {
    // Fallback ohne konstruierte Stylesheets
    if (!pageStyle) {
      pageStyle = document.createElement('style');
      document.head.append(pageStyle);
    }
    pageStyle.textContent = rule;
  }
}

/**
 * job: { orientation, pages: string[] } → true, wenn window.print aufgerufen wurde. Synchron (kein await).
 * onNoDialog(job): wenn innert PRINT_DIALOG_MS weder «beforeprint» noch matchMedia('print') kam (Druckdialog blockiert/fehlt).
 */
export function runPrint(job, { onNoDialog = null } = {}) {
  if (!platform.canPrint() || !job.pages.length) return false;
  setPage(job.orientation);
  let seen = false;
  const mark = () => {
    seen = true;
  };
  const mq = typeof matchMedia === 'function' ? matchMedia('print') : null;
  const onMq = (e) => {
    if (e.matches) seen = true;
  };
  window.addEventListener('beforeprint', mark);
  mq?.addEventListener?.('change', onMq);
  try {
    platform.print({ html: job.pages.join(''), orientation: job.orientation });
  } finally {
    const done = () => {
      window.removeEventListener('beforeprint', mark);
      mq?.removeEventListener?.('change', onMq);
      if (!seen) onNoDialog?.(job);
    };
    if (seen) done();
    else setTimeout(done, PRINT_DIALOG_MS);
  }
  return true;
}
