#!/usr/bin/env python3
"""Journey Teil B: realistisches Foto «Kärtchen gelegt» aus den echten Druck-PDFs der App.

Aufruf: python3 -I tests/journey/foto.py <spec.json>
spec = {
  "raster_pdf": ".../raster.pdf", "cards_pdf": ".../kaertchen.pdf", "out": ".../foto-gelegt.jpg",
  "cells":  { "<data-slot>": {"x","y","w","h"} },            # Rasterfelder in mm (aus dem Druck-DOM)
  "sheet":  [ {"card": 2, "page": 0, "x","y","w","h"} ],       # Kärtchen auf dem Bogen in mm (aus dem Druck-DOM)
  "corners": [[20,20],[277,20],[20,190],[277,190]],           # erwartete Eckmarker-Mittelpunkte (layout.js)
  "place":  [ {"slot": "0M", "pos": 0, "card": 2} ],          # welches Kärtchen wohin (Reihenfolge von oben)
  "seed": 7, "tilt": 22, "roll": 6
}
Ablauf: PDFs mit pdftoppm rendern (300 dpi) → Eckmarker im Raster-Bild nachmessen (OpenCV-ArUco) →
jedes benötigte Exemplar aus dem Bogen-Bild ausschneiden und seine Marker-ID prüfen → leicht verdreht/
verschoben in das Feld legen (mit Schatten) → Blatt auf Holztisch, Kamera 20–25° geneigt (Lochkamera-
Projektion), Licht, Vignette, Unschärfe, Rauschen → JPEG 4032×3024 (12 MP).
Ausgabe (stdout, JSON): Prüfergebnisse (gefundene Marker, Kärtchen-IDs).
"""
import json
import math
import os
import subprocess
import sys
import tempfile

import cv2
import numpy as np

DPI = 300
PX = DPI / 25.4  # Pixel pro mm
BLUR = 1.3  # Unschärfe σ in Pixeln (spec «blur» überschreibt)


def render(pdf):
    d = tempfile.mkdtemp(prefix='journey-')
    subprocess.run(['pdftoppm', '-r', str(DPI), '-png', pdf, os.path.join(d, 'p')], check=True)
    return [cv2.imread(os.path.join(d, f), cv2.IMREAD_COLOR) for f in sorted(os.listdir(d))]


DET = cv2.aruco.ArucoDetector(cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_ARUCO_MIP_36h12), cv2.aruco.DetectorParameters())


def markers(img):
    corners, ids, _ = DET.detectMarkers(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY))
    if ids is None:
        return {}
    return {int(i): c[0].mean(axis=0) / PX for c, i in zip(corners, ids.flatten())}


def wood(w, h, rng):
    """Holztisch: Maserung aus gestreckten Rauschen, warmes Braun."""
    small = rng.normal(0, 1, (h // 40 + 2, w // 4 + 2)).astype(np.float32)
    grain = cv2.resize(small, (w, h), interpolation=cv2.INTER_CUBIC)
    grain = cv2.GaussianBlur(grain, (0, 0), 6)
    stripes = np.sin(np.linspace(0, 60, h)[:, None] + grain * 2.5)
    base = np.stack([np.full((h, w), 60), np.full((h, w), 105), np.full((h, w), 150)], -1).astype(np.float32)  # BGR
    img = base * (0.82 + 0.12 * stripes[..., None] + 0.05 * grain[..., None])
    return np.clip(img, 0, 255).astype(np.uint8)


def paste_card(dst, card, x_mm, y_mm, angle, rng):
    """Kärtchen (BGR) mit linker oberer Ecke bei (x_mm, y_mm), um angle Grad gedreht, mit weichem Schatten."""
    h, w = card.shape[:2]
    cx, cy = x_mm * PX + w / 2, y_mm * PX + h / 2
    M = cv2.getRotationMatrix2D((w / 2, h / 2), angle, 1.0)
    M[0, 2] += cx - w / 2
    M[1, 2] += cy - h / 2
    H, W = dst.shape[:2]
    mask = cv2.warpAffine(np.full((h, w), 255, np.uint8), M, (W, H))
    # Schatten (Karton ist dicker als Papier): leicht versetzt nach rechts unten
    S = M.copy()
    S[0, 2] += 0.35 * PX
    S[1, 2] += 0.45 * PX
    sh = cv2.GaussianBlur(cv2.warpAffine(np.full((h, w), 255, np.uint8), S, (W, H)), (0, 0), 0.5 * PX).astype(np.float32) / 255
    dst[:] = (dst.astype(np.float32) * (1 - 0.28 * sh[..., None])).astype(np.uint8)
    warped = cv2.warpAffine(card, M, (W, H), flags=cv2.INTER_LINEAR)
    m = (mask.astype(np.float32) / 255)[..., None]
    dst[:] = (warped * m + dst * (1 - m)).astype(np.uint8)


def main():
    spec = json.load(open(sys.argv[1], encoding='utf-8'))
    rng = np.random.default_rng(spec.get('seed', 7))
    if spec.get('blur'):
        global BLUR
        BLUR = float(spec['blur'])
    report = {}

    raster = render(spec['raster_pdf'])
    assert len(raster) == 1, 'Raster muss genau 1 Seite haben'
    raster = raster[0]
    found = markers(raster)
    report['raster_px'] = list(raster.shape[:2])
    report['raster_ecken'] = {k: [round(float(v[0]), 2), round(float(v[1]), 2)] for k, v in found.items()}
    dev = []
    # (Entwicklung, Iteration 5) Eck-Nummern aus der Spezifikation (Druckvariante B: 244–247), sonst wie bisher
    for i, (ex, ey) in zip(spec.get('corner_ids', [240, 241, 242, 243]), spec['corners']):
        if i not in found:
            dev.append(f'Eckmarker {i} fehlt im Raster-PDF')
        else:
            d = math.hypot(found[i][0] - ex, found[i][1] - ey)
            if d > 0.6:
                dev.append(f'Eckmarker {i} liegt {d:.2f} mm neben der Sollposition')
    report['raster_abweichungen'] = dev

    sheets = render(spec['cards_pdf'])
    report['bogen_seiten'] = len(sheets)
    # Exemplare je Nummer sammeln (ausschneiden auf der Schnittlinie)
    copies = {}
    ids_ok = []
    for c in spec['sheet']:
        img = sheets[c['page']]
        x0, y0 = int(round(c['x'] * PX)), int(round(c['y'] * PX))
        x1, y1 = int(round((c['x'] + c['w']) * PX)), int(round((c['y'] + c['h']) * PX))
        crop = img[y0:y1, x0:x1].copy()
        # Marker-ID im Ausschnitt nachprüfen (mit weissem Rand, damit der Detektor die Ruhezone sieht)
        pad = cv2.copyMakeBorder(crop, 20, 20, 20, 20, cv2.BORDER_CONSTANT, value=(255, 255, 255))
        got = list(markers(pad).keys())
        ids_ok.append({'card': c['card'], 'erkannt': got})
        copies.setdefault(c['card'], []).append(crop)
    report['ausgeschnitten'] = ids_ok
    report['ausschnitt_fehler'] = [x for x in ids_ok if x['erkannt'] != [x['card']]]

    # Kärtchen legen
    board = raster.copy()
    used = {}
    placed = []
    for p in spec['place']:
        cell = spec['cells'][p['slot']]
        lst = copies.get(p['card'], [])
        k = used.get(p['card'], 0)
        if k >= len(lst):
            raise SystemExit(f"Nicht genug Exemplare von Nr. {p['card']} auf dem Bogen")
        used[p['card']] = k + 1
        card = lst[k]
        cw, ch = card.shape[1] / PX, card.shape[0] / PX
        x = cell['x'] + (cell['w'] - cw) / 2 + rng.uniform(-0.6, 0.6)
        # (Entwicklung, Iteration 5) Kärtchenplätze aus der Spezifikation (B: 1 + Platz × 23 mm), sonst wie bisher
        y = cell['y'] + spec.get('slot_top', 2.5) + p['pos'] * spec.get('slot_pitch', 16.5) + rng.uniform(-1.2, 1.2)
        a = rng.uniform(-3.0, 3.0)
        paste_card(board, card, x, y, a, rng)
        placed.append({**p, 'x': round(x, 2), 'y': round(y, 2), 'winkel': round(a, 2)})
    report['gelegt'] = placed
    report['nicht_benutzt'] = {str(k): len(v) - used.get(k, 0) for k, v in copies.items() if len(v) - used.get(k, 0)}

    # Papier leicht aufhellen/vergilben (Druck auf Normalpapier)
    paper = board.astype(np.float32) * np.array([0.96, 0.98, 1.0], np.float32)

    # ---------- Kamera: Lochkamera, Blatt in der Tischebene, Neigung tilt, Drehung roll ----------
    OW, OH = 4032, 3024
    Hm, Wm = 210.0, 297.0
    tilt = math.radians(spec.get('tilt', 22))
    roll = math.radians(spec.get('roll', 6))
    f = 3000.0  # Brennweite in Pixeln (≈ 26 mm KB-äquivalent bei 4032 px Breite)
    # Blattpunkte (mm, Mittelpunkt = Ursprung), Tischebene z=0
    pts = np.array([[-Wm / 2, -Hm / 2, 0], [Wm / 2, -Hm / 2, 0], [Wm / 2, Hm / 2, 0], [-Wm / 2, Hm / 2, 0]], np.float64)
    Rz = np.array([[math.cos(roll), -math.sin(roll), 0], [math.sin(roll), math.cos(roll), 0], [0, 0, 1]])
    Rx = np.array([[1, 0, 0], [0, math.cos(tilt), -math.sin(tilt)], [0, math.sin(tilt), math.cos(tilt)]])
    dist = 400.0  # mm Abstand Kamera–Blattmitte (30–40 cm laut Anleitung)
    cam = (Rx @ (Rz @ pts.T)).T + np.array([0, 0, dist])
    proj = np.stack([f * cam[:, 0] / cam[:, 2], f * cam[:, 1] / cam[:, 2]], 1)
    # bildfüllend skalieren: Blatt ≈ 86 % der Bildbreite, leicht aus der Mitte
    span = proj.max(0) - proj.min(0)
    s = min(0.86 * OW / span[0], 0.9 * OH / span[1])
    proj = (proj - proj.mean(0)) * s + np.array([OW / 2 + 60, OH / 2 + 40])
    src = np.array([[0, 0], [paper.shape[1], 0], [paper.shape[1], paper.shape[0]], [0, paper.shape[0]]], np.float32)
    Hmat = cv2.getPerspectiveTransform(src, proj.astype(np.float32))
    report['neigung_grad'] = spec.get('tilt', 22)
    report['graustufen'] = bool(spec.get('gray'))
    report['blatt_ecken_px'] = proj.round(1).tolist()

    table = wood(OW, OH, rng).astype(np.float32)
    # Schatten des Blatts auf dem Tisch
    shadow = cv2.warpPerspective(np.full(paper.shape[:2], 255, np.uint8), Hmat, (OW, OH))
    shadow = cv2.GaussianBlur(np.roll(shadow, (14, 10), (0, 1)), (0, 0), 12).astype(np.float32) / 255
    table *= (1 - 0.35 * shadow[..., None])
    warped = cv2.warpPerspective(paper, Hmat, (OW, OH), flags=cv2.INTER_AREA if s < 1 else cv2.INTER_LINEAR)
    mask = cv2.warpPerspective(np.full(paper.shape[:2], 255, np.uint8), Hmat, (OW, OH)).astype(np.float32)[..., None] / 255
    img = warped * mask + table * (1 - mask)

    # Licht: warm, Verlauf von links oben (Fenster), Vignette
    yy, xx = np.mgrid[0:OH, 0:OW].astype(np.float32)
    grad = 0.80 + 0.22 * (1 - (xx / OW * 0.7 + yy / OH * 0.3))
    vig = 1 - 0.22 * (((xx - OW / 2) / (OW / 2)) ** 2 + ((yy - OH / 2) / (OH / 2)) ** 2) / 2
    light = (grad * vig)[..., None] * np.array([0.86, 0.95, 1.04], np.float32)  # BGR: warm
    img = img * light
    # Unschärfe (leichter Fokus-/Wackelfehler) und Sensorrauschen
    img = cv2.GaussianBlur(img, (0, 0), BLUR)
    img += rng.normal(0, 4.5, img.shape).astype(np.float32)
    img = np.clip(img, 0, 255).astype(np.uint8)
    if spec.get('gray'):  # Graustufen-Foto (z. B. Kamera-Filter «Mono»)
        img = cv2.cvtColor(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2BGR)
    cv2.imwrite(spec['out'], img, [cv2.IMWRITE_JPEG_QUALITY, 82])

    # Selbstkontrolle: wie viele Marker findet OpenCV im fertigen Foto?
    small = cv2.resize(img, (OW // 2, OH // 2), interpolation=cv2.INTER_AREA)
    corners, ids, _ = DET.detectMarkers(cv2.cvtColor(small, cv2.COLOR_BGR2GRAY))
    report['foto_marker_opencv'] = sorted(int(i) for i in (ids.flatten() if ids is not None else []))
    report['foto'] = spec['out']
    print(json.dumps(report, ensure_ascii=False))


if __name__ == '__main__':
    main()
