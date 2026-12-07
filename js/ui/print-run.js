// Druckauftrag ausführen (Architektur 3.9, P-01): genau eine @page-Regel je Auftrag.
import { platform } from '../platform.js';

let pageSheet = null;
let pageStyle = null;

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

const frame = () => new Promise((r) => requestAnimationFrame(() => r()));

/** job: { orientation, pages: string[] } → true, wenn der Druckdialog geöffnet wurde. */
export async function runPrint(job) {
  if (!platform.canPrint() || !job.pages.length) return false;
  setPage(job.orientation);
  const root = document.getElementById('print-root');
  root.dataset.orientation = job.orientation;
  root.innerHTML = job.pages.join('');
  await frame();
  await frame();
  platform.print();
  return true;
}
