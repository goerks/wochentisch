// Anleitung Drucken / Anleitung Scannen (design.md 5.9, US-40): Dialog, beim ersten Besuch automatisch.
import { html } from '../html.js';
import { T } from '../texts.js';
import { app, savePrefs } from './state.js';
import { openDialog, openDialogs } from './dialogs.js';
import { ic } from './icons.js';

const FLAG = { print: 'guidePrintSeen', scan: 'guideScanSeen' };

export function guideBody(g, headingLevel = 'h3') {
  return html`<p class="dlg-text">${g.intro}</p>
    <ol class="guide-steps">${g.steps.map(
      ([t, d], i) => html`<li><span class="num" aria-hidden="true">${i + 1}</span><div><b>${t}</b><p>${d}</p></div></li>`,
    )}</ol>
    <section class="guide-box" aria-label="${g.boxTitle}">${headingLevel === 'h2' ? html`<h2>${g.boxTitle}</h2>` : html`<h3>${g.boxTitle}</h3>`}<ul>${g.box.map((b) => html`<li>${b}</li>`)}</ul></section>`;
}

/** Öffnet die Anleitung; returnKey: data-focus-key des Elements, das danach den Fokus bekommt. */
export function openGuide(kind, { returnKey = 'guide' } = {}) {
  const g = kind === 'print' ? T.guidePrint : T.guideScan;
  const ctl = openDialog({
    kind: 'sheet',
    className: 'guide-dlg',
    render: (c) => html`
      <div class="sheet-h"><span></span><h2 id="${c.titleId}" tabindex="-1">${g.title}</h2>
        <button type="button" class="icon-btn" aria-label="${T.guideClose}" data-action="dlg-close" data-result="close">${ic('i-x', 's')}</button></div>
      <div class="form-body">${guideBody(g)}</div>
      <div class="guide-foot"><button type="button" class="btn primary block" data-action="dlg-close" data-result="ok">${T.guideOk}</button></div>`,
    onClose: () => {
      app.prefs[FLAG[kind]] = true;
      savePrefs();
    },
  });
  ctl.returnKey = returnKey;
  return ctl;
}

/** Beim ersten Besuch des Bereichs automatisch öffnen. */
export function autoGuide(kind) {
  if (app.prefs[FLAG[kind]] || openDialogs().length) return;
  openGuide(kind);
}
