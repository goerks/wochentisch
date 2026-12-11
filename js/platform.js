// Plattform-Adapter (Architektur 3.12, NFR-30): einzige Stelle mit localStorage, Teilen, Datei-Auswahl,
// Druck, navigator.storage und display-mode. Phase 2 (Capacitor) ersetzt nur dieses Modul.

function makeStorage() {
  let ls = null;
  try {
    ls = window.localStorage;
  } catch {
    ls = null;
  }
  const mem = new Map();
  return {
    getItem(k) {
      if (!ls) return mem.has(k) ? mem.get(k) : null;
      return ls.getItem(k);
    },
    setItem(k, v) {
      if (!ls) throw Object.assign(new Error('Speicher nicht verfügbar'), { name: 'SecurityError' });
      ls.setItem(k, v);
    },
    removeItem(k) {
      if (ls) ls.removeItem(k);
      else mem.delete(k);
    },
    keys() {
      if (!ls) return [...mem.keys()];
      const out = [];
      for (let i = 0; i < ls.length; i++) out.push(ls.key(i));
      return out;
    },
  };
}

function download(file) {
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement('a'), { href: url, download: file.name, hidden: true });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// E-D64: Druckrahmen und @page als <style> (keine konstruierten Stylesheets)
let printFrame = null;
const PRINT_JOB_KEY = 'wochentisch:print-job';
function setPageRule(doc, orientation) {
  let st = doc.getElementById('page-rule');
  if (!st) {
    st = doc.createElement('style');
    st.id = 'page-rule';
    doc.head.append(st);
  }
  st.textContent = `@page { size: A4 ${orientation}; margin: 0 }`;
}

export const platform = {
  storage: makeStorage(),

  /**
   * Vorbereitung vor dem Start (R-12). Web: sofort erfüllt. Phase 2 (Capacitor): asynchronen Speicher in eine Map
   * vorladen, damit storage synchron bleibt; Schreiben läuft dann im Hintergrund.
   */
  async init() {},

  /** Text in die Zwischenablage (B-07). → true | false (verweigert oder nicht verfügbar) */
  async copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  },

  /** Datei aus Text erzeugen und teilen bzw. herunterladen (R-12: einzige Stelle mit new File). */
  shareFile({ name, type, text }) {
    return this.shareOrDownload(new File([text], name, { type }));
  },

  /** Teilen-Menü (iOS) oder Download (3.11). Ohne await vor share() aufrufen (Nutzeraktivierung). */
  async shareOrDownload(file) {
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: file.name });
        return 'shared';
      } catch (e) {
        if (e && e.name === 'AbortError') return 'cancelled';
      }
    }
    download(file);
    return 'downloaded';
  },

  /** Datei wählen; capture 'environment' öffnet die Rückkamera. → Promise<File|null> */
  pickFile({ accept = '*/*', capture = null } = {}) {
    return new Promise((resolve) => {
      const input = Object.assign(document.createElement('input'), { type: 'file', accept, hidden: true });
      if (capture) input.setAttribute('capture', capture);
      let settled = false;
      const finish = (f) => {
        if (settled) return;
        settled = true;
        input.remove();
        resolve(f);
      };
      input.addEventListener('change', () => finish(input.files?.[0] || null));
      input.addEventListener('cancel', () => finish(null));
      document.body.append(input);
      input.click();
    });
  },

  canPrint() {
    return typeof window.print === 'function';
  },

  /**
   * Druckt fertige Seiten (R-12). Web: füllt #print-root (Ausrichtung über print-run.js) und öffnet den Druckdialog.
   * Phase 2: ein Druck-Plugin erhält dasselbe HTML.
   */
  /**
   * E-D64: Auf Desktop-Browsern (Chromium/Edge/Chrome, Firefox) wird in einem unsichtbaren, gleich-originigen Rahmen
   * (print-frame.html) gedruckt statt das ganze App-Dokument (Absturz von Edge unter Windows). iOS/iPadOS (alle
   * Browser sind WebKit) druckt weiter das App-Dokument: dort druckt iframe.print() oft das Elterndokument.
   */
  usesPrintFrame() {
    return !this.isIosDevice() && typeof window.print === 'function';
  },

  /** iPhone/iPad (auch iPadOS mit Desktop-UA), unabhängig vom Browser. */
  isIosDevice() {
    const ua = navigator.userAgent || '';
    return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  },

  /** Druckrahmen vorbereiten (beim Öffnen von «Drucken»), damit der Druck später synchron im Klick möglich ist. */
  preparePrint() {
    if (!this.usesPrintFrame() || printFrame) return;
    printFrame = document.createElement('iframe');
    printFrame.id = 'print-frame';
    printFrame.title = 'Druck';
    printFrame.setAttribute('aria-hidden', 'true');
    printFrame.tabIndex = -1;
    Object.assign(printFrame.style, { position: 'fixed', left: '-10000px', top: '0', width: '1px', height: '1px', border: '0', opacity: '0', pointerEvents: 'none' });
    printFrame.dataset.ready = '';
    printFrame.addEventListener('load', () => {
      if (printFrame) printFrame.dataset.ready = '1';
    });
    printFrame.src = 'print-frame.html';
    document.body.append(printFrame);
  },

  /** Fenster, das gedruckt wird: bereiter Druckrahmen, sonst das App-Fenster. */
  printWindow() {
    const f = printFrame;
    if (f && f.dataset.ready === '1' && f.contentWindow && f.contentDocument?.getElementById('print-root')) return f.contentWindow;
    return window;
  },

  /**
   * Druckt fertige Seiten (R-12). Füllt #print-root der App (Vorschau, Druckansicht, Ausweg) und, auf Desktop, den
   * Druckrahmen; ruft dann print() des Zielfensters synchron auf (Nutzeraktivierung, E-D51). target aus printWindow().
   */
  print({ html, orientation, target = window }) {
    const root = document.getElementById('print-root');
    root.dataset.orientation = orientation;
    root.innerHTML = html; // nur Ausgabe von print.js (dort escaped)
    setPageRule(document, orientation);
    if (target !== window) {
      const d = target.document;
      d.getElementById('print-root').innerHTML = html;
      setPageRule(d, orientation);
    }
    target.print();
    return true;
  },

  /** Druckbereich und Druckrahmen leeren (R-08, E-D51: beim Verlassen von «Drucken»; E-D64: Rahmen entfernen). */
  clearPrint() {
    const root = document.getElementById('print-root');
    if (root) root.innerHTML = '';
    printFrame?.remove();
    printFrame = null;
    try {
      localStorage.removeItem(PRINT_JOB_KEY); // Platz im Speicher freigeben (die Druckseite ist dann schon offen)
    } catch {
      /* */
    }
  },

  /** E-D64: Druckseite in neuem Tab (gleicher Browser, Auftrag über localStorage). → true, wenn geöffnet. */
  openPrintPage({ pages, orientation }) {
    try {
      localStorage.setItem(PRINT_JOB_KEY, JSON.stringify({ orientation, pages }));
    } catch {
      return false;
    }
    return !!window.open('print.html', '_blank');
  },

  async requestPersist() {
    try {
      return (await navigator.storage?.persist?.()) ?? false;
    } catch {
      return false;
    }
  },

  isStandalone() {
    try {
      return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    } catch {
      return false;
    }
  },

  isIosSafari() {
    const ua = navigator.userAgent || '';
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  },

  isIpad() {
    const ua = navigator.userAgent || '';
    return /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  },

  canUseServiceWorker() {
    return 'serviceWorker' in navigator && window.isSecureContext && location.protocol.startsWith('http');
  },
};
