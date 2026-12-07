// Druckauftrag ausführen (Architektur 3.9, P-01): genau eine @page-Regel je Auftrag.
// Die Seiten gehen als HTML an platform.print (R-12); der Web-Adapter füllt #print-root.
import { platform } from '../platform.js';

let pageSheet = null;
let pageStyle = null;
let cleanup = false;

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

/** job: { orientation, pages: string[] } → true, wenn der Druckdialog geöffnet wurde. */
export async function runPrint(job) {
  if (!platform.canPrint() || !job.pages.length) return false;
  setPage(job.orientation);
  // R-08: nach dem Druck leeren, damit ein späterer Druck über das Browsermenü nicht den alten Auftrag druckt
  if (!cleanup) {
    cleanup = true;
    window.addEventListener('afterprint', () => platform.clearPrint());
  }
  await platform.print({ html: job.pages.join(''), orientation: job.orientation });
  return true;
}
