// Steuerung des Scan-Workers (Architektur 3.10): pro Scan ein neuer Worker, danach terminate().
import { decodeWidth, DISPLAY_MAX, imageSize, SCAN_LEVELS } from '../scan-logic.js';

const SCAN_LEVELS_MAX = Math.max(...SCAN_LEVELS);

let jobNo = 0;

export class ScanError extends Error {
  constructor(code, message) {
    super(message || code);
    this.code = code;
  }
}

function runWorker(payload, transfer, { onProgress, signal }) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../scan-worker.js', import.meta.url));
    const job = ++jobNo;
    const done = () => {
      worker.terminate();
      signal?.removeEventListener('abort', abort);
    };
    const abort = () => {
      done();
      reject(new ScanError('aborted'));
    };
    if (signal?.aborted) return abort();
    signal?.addEventListener('abort', abort);
    worker.onmessage = (e) => {
      const d = e.data;
      if (!d || d.job !== job) return;
      if (d.type === 'progress') onProgress?.(d.phase, d.level);
      else if (d.type === 'result') {
        done();
        resolve(d);
      } else if (d.type === 'error') {
        done();
        reject(new ScanError(d.code, d.message));
      }
    };
    worker.onerror = (e) => {
      e.preventDefault?.();
      done();
      reject(new ScanError('internal', e.message));
    };
    worker.postMessage({ type: 'scan', job, ...payload, levels: SCAN_LEVELS, displayMax: DISPLAY_MAX }, transfer);
  });
}

/**
 * Erkennt Marker in einer Bilddatei.
 * → Promise<{ width, height, levels, display }>; Fehler: ScanError mit code 'decode' | 'internal' | 'aborted'
 */
export async function scanFile(file, { onProgress, signal } = {}) {
  // R-07: Grösse aus dem Dateikopf; sehr grosse Fotos werden im Worker verkleinert dekodiert
  let size = null;
  try {
    size = imageSize(new Uint8Array(await file.slice(0, 256 * 1024).arrayBuffer()));
  } catch {
    size = null;
  }
  const resizeWidth = decodeWidth(size, SCAN_LEVELS_MAX);
  try {
    return await runWorker({ file, resizeWidth, origWidth: resizeWidth ? size.width : null }, [], { onProgress, signal });
  } catch (err) {
    if (err.code !== 'decode') throw err;
  }
  // Fallback (R-07): Bilddecoder der Seite über <img> (kann Formate, die createImageBitmap(file) nicht kennt, z. B. HEIC in Safari)
  const bitmap = await decodeViaImg(file, resizeWidth);
  try {
    return await runWorker({ bitmap }, [bitmap], { onProgress, signal });
  } catch (err) {
    bitmap.close?.();
    throw err;
  }
}

async function decodeViaImg(file, resizeWidth) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return await createImageBitmap(img, resizeWidth ? { resizeWidth, resizeQuality: 'high' } : {});
  } catch {
    throw new ScanError('decode');
  } finally {
    URL.revokeObjectURL(url);
  }
}
