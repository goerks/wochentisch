#!/usr/bin/env python3
"""QA: Druck-PDFs unabhängig nachmessen (NFR-20/21, US-16/17).

Rendert jede PDF-Seite mit pdftoppm (600 dpi), sucht ArUco-Marker (ARUCO_MIP_36h12, OpenCV)
und misst Kantenlänge des schwarzen Quadrats, Mittelpunkte, Abstände und die 100-mm-Linie.
Aufruf: python3 -I tests/qa/pdf_messen.py tests/qa/out/pdf/*.pdf  → JSON auf stdout
"""
import json
import subprocess
import sys
import tempfile
import os

import cv2
import numpy as np

DPI = 600
MM = DPI / 25.4


def render(pdf):
    d = tempfile.mkdtemp()
    subprocess.run(['pdftoppm', '-r', str(DPI), '-gray', '-png', pdf, os.path.join(d, 'p')], check=True)
    return [os.path.join(d, f) for f in sorted(os.listdir(d))]


def markers(img):
    dic = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_ARUCO_MIP_36h12)
    par = cv2.aruco.DetectorParameters()
    det = cv2.aruco.ArucoDetector(dic, par)
    corners, ids, _ = det.detectMarkers(img)
    out = []
    if ids is None:
        return out
    for c, i in zip(corners, ids.flatten()):
        q = c[0]
        sides = [np.linalg.norm(q[k] - q[(k + 1) % 4]) / MM for k in range(4)]
        ctr = q.mean(axis=0) / MM
        out.append({'id': int(i), 'side_mm': round(float(np.mean(sides)), 3), 'side_min': round(float(min(sides)), 3), 'side_max': round(float(max(sides)), 3), 'cx': round(float(ctr[0]), 2), 'cy': round(float(ctr[1]), 2)})
    return sorted(out, key=lambda m: m['id'])


def control_line(img):
    """Längste horizontale schwarze Linie (Kontrolllinie 100 mm)."""
    bw = (img < 128).astype(np.uint8)
    best = 0
    for y in range(bw.shape[0]):
        row = bw[y]
        if row.sum() < 50 * MM:
            continue
        # längster zusammenhängender Lauf
        d = np.diff(np.concatenate(([0], row, [0])))
        starts = np.where(d == 1)[0]
        ends = np.where(d == -1)[0]
        run = (ends - starts).max()
        best = max(best, run)
    return round(best / MM, 2)


res = {}
for pdf in sys.argv[1:]:
    pages = []
    for png in render(pdf):
        img = cv2.imread(png, cv2.IMREAD_GRAYSCALE)
        h, w = img.shape
        # Inhalte nahe am Rand (< 5 mm)?
        ink = np.where(img < 200)
        margin = None
        if len(ink[0]):
            margin = round(min(ink[0].min(), ink[1].min(), h - 1 - ink[0].max(), w - 1 - ink[1].max()) / MM, 2)
        pages.append({'w_mm': round(w / MM, 1), 'h_mm': round(h / MM, 1), 'min_rand_mm': margin, 'linie_mm': control_line(img), 'marker': markers(img)})
    res[os.path.basename(pdf)] = pages
print(json.dumps(res, indent=1))
