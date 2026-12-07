// Lädt js-aruco2 in Node wie im Browser (globales this), Architektur 6.1.
import fs from 'node:fs';
import vm from 'node:vm';

if (!globalThis.AR) {
  for (const f of ['cv.js', 'aruco.js']) {
    vm.runInThisContext(fs.readFileSync(new URL(`../../vendor/js-aruco2/${f}`, import.meta.url), 'utf8'), { filename: f });
  }
}
export const AR = globalThis.AR;
