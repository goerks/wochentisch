/* Marker-Erkennung im Hintergrund, damit die Oberfläche flüssig bleibt. */
importScripts('../vendor/js-aruco2/cv.js', '../vendor/js-aruco2/aruco.js');

// maxHammingDistance 5: lieber ein Kärtchen übersehen als ein falsches lesen
const detector = new AR.Detector({ dictionaryName: 'ARUCO_MIP_36h12', maxHammingDistance: 5 });

self.onmessage = (e) => {
  const { width, height, buffer, job } = e.data;
  try {
    const markers = detector.detect({ width, height, data: new Uint8ClampedArray(buffer) });
    self.postMessage({ job, markers: markers.map((m) => ({ id: m.id, corners: m.corners.map((c) => ({ x: c.x, y: c.y })) })) });
  } catch (err) {
    self.postMessage({ job, error: String(err && err.message ? err.message : err) });
  }
};
