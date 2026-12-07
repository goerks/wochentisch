/* Marker-Erkennung im Hintergrund (klassischer Worker, ADR-06, W-01 bis W-04).
 * Erhält die Bilddatei (oder ein Bitmap), dekodiert mit EXIF-Ausrichtung, skaliert auf mehrere Stufen
 * und liefert die Marker in Originalpixeln. Die Auswertung macht der Hauptthread (scan-logic.js).
 * Fotos werden nur im Speicher verarbeitet und danach freigegeben (NFR-10).
 */
importScripts('../vendor/js-aruco2/cv.js', '../vendor/js-aruco2/aruco.js');

// maxHammingDistance 5: js-aruco2 vergleicht mit «<», also werden höchstens 4 Bitfehler korrigiert (E-08).
// Lieber ein Kärtchen übersehen als ein falsches lesen.
var detector = new AR.Detector({ dictionaryName: 'ARUCO_MIP_36h12', maxHammingDistance: 5 });
var VALID_ID_MAX = 243;
var CORNERS = [240, 241, 242, 243];

function canvasFor(bitmap, scale) {
  var w = Math.max(1, Math.round(bitmap.width * scale));
  var h = Math.max(1, Math.round(bitmap.height * scale));
  var c = new OffscreenCanvas(w, h);
  var ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, w, h);
  return { c: c, ctx: ctx, w: w, h: h };
}

function detectLevel(bitmap, level) {
  var scale = Math.min(1, level / Math.max(bitmap.width, bitmap.height));
  var cv = canvasFor(bitmap, scale);
  var img = cv.ctx.getImageData(0, 0, cv.w, cv.h);
  var found = detector.detect(img);
  var sx = bitmap.width / cv.w;
  var sy = bitmap.height / cv.h;
  var markers = [];
  for (var i = 0; i < found.length; i++) {
    var m = found[i];
    if (m.id < 0 || m.id > VALID_ID_MAX) continue; // G-02
    markers.push({
      id: m.id,
      hammingDistance: m.hammingDistance,
      corners: m.corners.map(function (p) { return { x: p.x * sx, y: p.y * sy }; }),
    });
  }
  return { level: level, scale: 1 / sx, markers: markers };
}

self.onmessage = async function (e) {
  var d = e.data || {};
  if (d.type !== 'scan') return;
  var job = d.job;
  var bitmap = null;
  try {
    self.postMessage({ type: 'progress', job: job, phase: 'prepare' });
    if (d.bitmap) bitmap = d.bitmap;
    else {
      try {
        bitmap = await createImageBitmap(d.file, { imageOrientation: 'from-image' });
      } catch (err) {
        self.postMessage({ type: 'error', job: job, code: 'decode', message: String(err && err.message ? err.message : err) });
        return;
      }
    }
    var levels = d.levels || [1600, 2400, 1100];
    var results = [];
    var seen = {};
    for (var i = 0; i < levels.length; i++) {
      var lv = levels[i];
      var isFallback = i >= 2;
      if (isFallback && CORNERS.every(function (id) { return seen[id]; })) break; // 1100 nur bei fehlender Ecke
      self.postMessage({ type: 'progress', job: job, phase: 'detect', level: lv });
      var r = detectLevel(bitmap, lv);
      r.markers.forEach(function (m) { seen[m.id] = true; });
      results.push(r);
    }
    self.postMessage({ type: 'progress', job: job, phase: 'analyze' });
    var dScale = Math.min(1, (d.displayMax || 1600) / Math.max(bitmap.width, bitmap.height));
    var dc = canvasFor(bitmap, dScale);
    var display = dc.c.transferToImageBitmap();
    var width = bitmap.width;
    var height = bitmap.height;
    bitmap.close();
    bitmap = null;
    self.postMessage({ type: 'result', job: job, width: width, height: height, levels: results, display: display }, [display]);
  } catch (err) {
    if (bitmap && bitmap.close) bitmap.close();
    self.postMessage({ type: 'error', job: job, code: 'internal', message: String(err && err.message ? err.message : err) });
  }
};
