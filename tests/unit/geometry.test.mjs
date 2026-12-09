import test from 'node:test';
import assert from 'node:assert/strict';
import { solve, homography, invert, project, quadCenter, quadSide, isConvexClockwise, markerFrame, cardCenter } from '../../js/geometry.js';
import { camera, cardMarker } from './_scene.mjs';
import { CARD, MARKER_BLACK } from '../../js/layout.js';

const close = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg}: ${a} ≠ ${b}`);
const sq = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];

test('solve: singulär → null, regulär korrekt', () => {
  assert.equal(solve([[1, 2], [2, 4]], [1, 2]), null);
  assert.deepEqual(solve([[2, 0], [0, 4]], [2, 8]), [1, 2]);
});

test('Homographie identisch, affin, perspektivisch (Rundreise)', () => {
  assert.deepEqual(homography(sq, sq).map((v) => Math.round(v * 1e9) / 1e9), [1, 0, 0, 0, 1, 0, 0, 0, 1]);
  const aff = sq.map((p) => ({ x: 2 * p.x + 3, y: 3 * p.y - 1 }));
  const Ha = homography(sq, aff);
  const p = project(Ha, { x: 0.5, y: 0.25 });
  close(p.x, 4, 1e-9, 'x');
  close(p.y, -0.25, 1e-9, 'y');
  const per = [{ x: 10, y: 5 }, { x: 90, y: 12 }, { x: 110, y: 95 }, { x: -5, y: 80 }];
  const H = homography(sq, per);
  const Hi = invert(H);
  for (const q of [{ x: 0.3, y: 0.7 }, { x: 0.9, y: 0.1 }, ...sq]) {
    const r = project(Hi, project(H, q));
    close(r.x, q.x, 1e-6, 'rx');
    close(r.y, q.y, 1e-6, 'ry');
  }
  assert.equal(homography([sq[0], sq[0], sq[0], sq[0]], per), null);
});

test('8000-px-Koordinaten (48 MP): Genauigkeit ≤ 0,05 mm (G-06)', () => {
  const mm = [{ x: 20, y: 20 }, { x: 277, y: 20 }, { x: 20, y: 190 }, { x: 277, y: 190 }];
  const img = [{ x: 712.3, y: 655.1 }, { x: 7801.7, y: 402.9 }, { x: 402.2, y: 5701.4 }, { x: 7950.8, y: 5899.6 }];
  const H = homography(img, mm);
  for (let i = 0; i < 4; i++) {
    const p = project(H, img[i]);
    close(p.x, mm[i].x, 0.05, 'x');
    close(p.y, mm[i].y, 0.05, 'y');
  }
});

test('invert singulär → null', () => {
  assert.equal(invert([0, 0, 0, 0, 0, 0, 0, 0, 1]), null);
});

test('quadCenter = Diagonalenschnitt, quadSide', () => {
  const q = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 3, y: 2 }, { x: 1, y: 2 }];
  const c = quadCenter(q);
  close(c.x, 2, 1e-9, 'cx');
  close(c.y, 4 / 3, 1e-9, 'cy');
  assert.equal(quadSide(sq), 1);
  const deg = quadCenter([{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 2, y: 2 }, { x: 2, y: 2 }]);
  assert.deepEqual(deg, { x: 1, y: 1 });
});

test('isConvexClockwise: richtig, gespiegelt, nicht konvex', () => {
  const tlTrBrBl = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 8 }, { x: 0, y: 8 }];
  assert.equal(isConvexClockwise(tlTrBrBl), true);
  assert.equal(isConvexClockwise([...tlTrBrBl].reverse()), false);
  assert.equal(isConvexClockwise([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 8 }]), false);
});

test('cardCenter für 0/90/180/270° und 30° Neigung (G-01)', () => {
  for (const persp of [0, 0.0015]) {
    const H = camera({ persp, rot: 0.3 });
    const Hinv = invert(H);
    for (const deg of [0, 90, 180, 270, 17]) {
      const m = cardMarker(H, 5, 100, 50, deg);
      const f = markerFrame(Hinv, m.corners, MARKER_BLACK.card);
      const c = cardCenter(f);
      close(c.x, 100 + CARD.w / 2, 0.05, `x ${deg}°`);
      close(c.y, 50 + CARD.h / 2, 0.05, `y ${deg}°`);
      close(f.side, MARKER_BLACK.card, 0.05, 'Kante');
    }
  }
});
