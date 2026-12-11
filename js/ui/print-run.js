// Druckauftrag ausführen (Architektur 3.9, P-01): genau eine @page-Regel je Auftrag (als <style>, E-D64).
// Die Seiten gehen als HTML an platform.print (R-12); der Web-Adapter füllt #print-root.
// E-D51: alles synchron im Klick (Nutzeraktivierung für Safari); #print-root bleibt nach «afterprint» gefüllt,
// weil iOS/iPadOS-Safari «afterprint» schon vor dem Schliessen des Druckdialogs meldet (WebKit-Bug 245171)
// und Firefox sofort. Geleert wird beim nächsten Auftrag (überschreibt) und beim Verlassen von «Drucken».
import { platform } from '../platform.js';

/** Wartezeit, bis ein Druckdialog sich gemeldet haben muss (beforeprint bzw. matchMedia('print')). */
export const PRINT_DIALOG_MS = 1500;

/**
 * job: { orientation, pages: string[] } → true, wenn window.print aufgerufen wurde. Synchron (kein await).
 * onNoDialog(job): wenn innert PRINT_DIALOG_MS weder «beforeprint» noch matchMedia('print') kam (Druckdialog blockiert/fehlt).
 */
export function runPrint(job, { onNoDialog = null } = {}) {
  if (!platform.canPrint() || !job.pages.length) return false;
  // E-D64: Zielfenster (Druckrahmen auf Desktop, sonst App); @page als <style> setzt platform.print
  const target = platform.printWindow();
  let seen = false;
  const mark = () => {
    seen = true;
  };
  const mq = typeof target.matchMedia === 'function' ? target.matchMedia('print') : null;
  const onMq = (e) => {
    if (e.matches) seen = true;
  };
  target.addEventListener('beforeprint', mark);
  mq?.addEventListener?.('change', onMq);
  try {
    platform.print({ html: job.pages.join(''), orientation: job.orientation, target });
  } finally {
    const done = () => {
      target.removeEventListener('beforeprint', mark);
      mq?.removeEventListener?.('change', onMq);
      if (!seen) onNoDialog?.(job);
    };
    if (seen) done();
    else setTimeout(done, PRINT_DIALOG_MS);
  }
  return true;
}
