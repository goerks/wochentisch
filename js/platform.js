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

  print() {
    window.print();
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
