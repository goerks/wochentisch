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
  print({ html, orientation }) {
    const root = document.getElementById('print-root');
    root.dataset.orientation = orientation;
    root.innerHTML = html; // nur Ausgabe von print.js (dort escaped)
    return new Promise((resolve) => {
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          window.print();
          resolve(true);
        }),
      );
    });
  },

  /** Druckbereich nach dem Druck leeren (R-08). */
  clearPrint() {
    const root = document.getElementById('print-root');
    if (root) root.innerHTML = '';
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
