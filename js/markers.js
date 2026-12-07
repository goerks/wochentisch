// ArUco-Marker (Wörterbuch ARUCO_MIP_36h12) als SVG, mit js-aruco2 als Quelle der Codes.
// Liest globalThis.AR (Browser: klassisches Skript vor app.js; Node: vm.runInThisContext).
import { VALID_ID_MAX } from './layout.js';

let codes = null;

function codeList() {
  if (codes) return codes;
  const AR = globalThis.AR;
  if (!AR) throw new Error('js-aruco2 ist nicht geladen');
  codes = AR.DICTIONARIES.ARUCO_MIP_36h12.codeList.map((c) => c.toString(2).padStart(36, '0'));
  return codes;
}

/**
 * SVG eines Markers. Das Bild ist 10×10 Einheiten gross:
 * 1 Einheit weisser Rand, 1 Einheit schwarzer Rahmen, 6×6 Datenfelder.
 * size: CSS-Länge (z. B. '10mm').
 */
export function markerSvg(id, size) {
  if (!Number.isInteger(id) || id < 0 || id > VALID_ID_MAX) throw new RangeError('Ungültige Marker-Nummer ' + id);
  const bits = codeList()[id];
  let d = '';
  for (let y = 0; y < 6; y++) {
    let x = 0;
    while (x < 6) {
      if (bits[y * 6 + x] === '1') {
        let run = 1;
        while (x + run < 6 && bits[y * 6 + x + run] === '1') run++;
        d += `M${x + 2} ${y + 2}h${run}v1h-${run}z`;
        x += run;
      } else x++;
    }
  }
  return (
    `<svg class="mk" viewBox="0 0 10 10" width="${size}" height="${size}" shape-rendering="crispEdges" aria-hidden="true">` +
    `<rect width="10" height="10" fill="#fff"/><rect x="1" y="1" width="8" height="8" fill="#000"/>` +
    `<path d="${d}" fill="#fff"/></svg>`
  );
}
