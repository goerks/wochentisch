// Druck-Ausweg (E-D51): wenn kein Druckdialog erscheint (iOS-Home-Bildschirm-App, blockierter Druck).
// (a) Druckansicht: die echten Seiten bildschirmfüllend, mit «Nochmals drucken».
// (b) In Safari öffnen: Adresse der App mit Link und «Link kopieren»; dort Teilen → Drucken bzw. PDF.
import { html, raw } from '../html.js';
import { T } from '../texts.js';
import { platform } from '../platform.js';
import { app } from './state.js';
import { openDialog, openDialogs } from './dialogs.js';
import { toast } from './toast.js';
import { ic } from './icons.js';

/** Adresse der App (ohne Abfrage), mit der Route «Drucken». */
export function appUrl() {
  return location.origin + location.pathname + (location.hash.startsWith('#/drucken') ? location.hash : '#/drucken');
}

/**
 * Dialog «Drucken hat nicht geklappt?». getJob() → aktueller Auftrag; printAgain(onNoDialog) druckt über die Aktion
 * der Ansicht (reserviert leere Kärtchen wie gewohnt).
 */
export function openPrintHelp({ getJob, printAgain }) {
  if (openDialogs().some((c) => c.spec.className === 'print-help' || c.spec.className === 'print-view')) return null;
  const url = appUrl();
  return openDialog({
    kind: app.ui.layout === 'compact' ? 'sheet' : 'dialog',
    className: 'print-help',
    render: (ctl) => html`
      <div class="sheet-h"><span></span><h2 id="${ctl.titleId}" tabindex="-1">${T.printFailTitle}</h2>
        <button type="button" class="icon-btn" aria-label="${T.close}" data-action="dlg-close">${ic('i-x', 's')}</button></div>
      <div class="form-body">
        <p class="lead">${T.printFailLead}</p>
        <div class="guide-box"><h3>${T.printViewTitle}</h3><p class="hint">${T.printViewText}</p>
          <button type="button" class="btn primary block" data-action="ph-view">${T.printViewOpen}</button></div>
        ${
          platform.usesPrintFrame()
            ? html`<div class="guide-box"><h3>${T.printPageOpen}</h3><p class="hint">${T.printPageText}</p>
                <button type="button" class="btn secondary block" data-action="ph-tab">${T.printPageOpen}</button></div>`
            : ''
        }
                ${platform.usesPrintFrame() ? '' : html`<div class="guide-box"><h3>${T.printSafariTitle}</h3>
          <ol class="ph-steps"><li>${T.printSafari1}</li><li>${T.printSafari2}</li><li>${T.printSafari3}</li></ol>
          <p class="ph-url"><a href="${url}" target="_blank" rel="noopener">${url}</a></p>
          <button type="button" class="btn secondary block" data-action="ph-copy">${ic('i-kopieren', 's')}${T.printCopyLink}</button>
          <p class="hint">${T.printSafariData}</p></div>`}
      </div>`,
    actions: {
      'ph-view': (el, ev, ctl) => {
        ctl.close('view');
        openPrintView({ getJob, printAgain });
      },
      'ph-tab': () => {
        const job = getJob();
        if (!platform.openPrintPage(job)) toast(T.printPageEmpty, { kind: 'error' });
      },
      'ph-copy': async () => {
        const ok = await platform.copyText(url);
        toast(ok ? T.printLinkCopied : T.printLinkNotCopied, { kind: ok ? 'ok' : 'error' });
      },
    },
  });
}

const MM = 96 / 25.4;

function fit(ctl) {
  const stage = ctl.el.querySelector('.pvw-pages');
  if (!stage) return;
  const avail = stage.clientWidth - 16;
  for (const w of stage.querySelectorAll('.pvw-page')) {
    const pw = w.classList.contains('portrait') ? 210 : 297;
    const ph = w.classList.contains('portrait') ? 297 : 210;
    const s = Math.min(avail / (pw * MM), 1.5);
    const inner = w.firstElementChild;
    Object.assign(inner.style, { width: pw + 'mm', height: ph + 'mm', transform: `scale(${s})` });
    w.style.width = pw * MM * s + 'px';
    w.style.height = ph * MM * s + 'px';
  }
}

/** Druckansicht: alle Seiten des Auftrags skaliert untereinander, «Nochmals drucken». */
export function openPrintView({ getJob, printAgain }) {
  const job = getJob();
  const onResize = () => fit(ctl);
  const ctl = openDialog({
    kind: 'dialog',
    className: 'print-view',
    closeOnScrim: false,
    data: { failed: false },
    render: (c) => html`
      <div class="sheet-h"><span></span><h2 id="${c.titleId}" tabindex="-1">${T.printViewTitle}</h2>
        <button type="button" class="btn ghost" data-action="dlg-close">${T.close}</button></div>
      <div class="pvw-bar">
        <p class="hint">${T.printViewHelp(job.pages.length)}</p>
        ${c.data.failed ? html`<p class="note warn" role="alert">${ic('i-warn', 's')}<span>${T.printViewStillNo}</span></p>` : ''}
        <button type="button" class="btn primary block" data-action="pv-print" data-focus-key="pv-print">${ic('i-drucken', 's')}${T.printAgain}</button>
      </div>
      <div class="pvw-pages" role="region" aria-label="${T.printViewPages(job.pages.length)}">
        ${job.pages.map((pg, i) => html`<div class="pvw-page ${job.orientation}" aria-label="${T.sheetOf(i + 1, job.pages.length)}"><div class="pvw-in">${raw(pg)}</div></div>`)}
      </div>`,
    actions: {
      'pv-print': (el, ev, c) => {
        c.data.failed = false;
        printAgain(() => {
          if (c.closed) return;
          c.data.failed = true;
          c.render();
          fit(c);
        });
      },
    },
    onClose: () => window.removeEventListener('resize', onResize),
  });
  window.addEventListener('resize', onResize);
  fit(ctl);
  return ctl;
}
