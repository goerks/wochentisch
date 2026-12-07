// Steuerung des Scan-Workers (Architektur 3.10): pro Scan ein neuer Worker, danach terminate().
import { DISPLAY_MAX, SCAN_LEVELS } from '../scan-logic.js';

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
  try {
    return await runWorker({ file }, [], { onProgress, signal });
  } catch (err) {
    if (err.code !== 'decode') throw err;
  }
  // Fallback: Dekodieren im Hauptthread (z. B. wenn der Worker das Format nicht kennt)
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new ScanError('decode');
  }
  return runWorker({ bitmap }, [bitmap], { onProgress, signal });
}
