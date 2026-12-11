// Druckseite in eigenem Tab (E-D64): zeigt den letzten Druckauftrag (localStorage, gleicher Browser) und druckt ihn.
// Nur Ausgabe von print.js (dort escaped); keine weiteren Daten.
import { T } from './texts.js';

const KEY = 'wochentisch:print-job';
let job = null;
try {
  job = JSON.parse(localStorage.getItem(KEY) || 'null');
} catch {
  job = null;
}
const root = document.getElementById('print-root');
const hint = document.getElementById('hint');
document.getElementById('go').textContent = T.print;
if (job && Array.isArray(job.pages) && job.pages.length && /^(landscape|portrait)$/.test(job.orientation)) {
  document.getElementById('page-rule').textContent = `@page { size: A4 ${job.orientation}; margin: 0 }`;
  root.innerHTML = job.pages.join('');
  hint.textContent = T.printPageHint(job.pages.length);
  document.title = T.printPageTitle;
} else {
  hint.textContent = T.printPageEmpty;
  document.getElementById('go').hidden = true;
}
document.getElementById('go').addEventListener('click', () => window.print());
