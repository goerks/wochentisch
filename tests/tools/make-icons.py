"""Erzeugt die App-Icons (eigenes Motiv nach design.md D-04): Aubergine-Fläche, darauf ein helles
Wochenraster (7 Spalten, 2 Zeilen) mit drei farbigen Kärtchen in den Kategoriefarben.
Aufruf: python3 tests/tools/make-icons.py"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / "icons"
ACCENT = (107, 63, 110)
PAPER = (250, 248, 245)
LINE = (214, 196, 216)
CARDS = [((232, 119, 79), (252, 230, 221)), ((111, 168, 74), (229, 240, 221)), ((74, 125, 181), (223, 232, 243))]


def draw(size, safe):
    """safe: Anteil der Kante, der frei bleibt (maskable braucht mehr Rand)."""
    s = 4  # Überabtastung für glatte Kanten
    W = size * s
    im = Image.new("RGB", (W, W), ACCENT)
    d = ImageDraw.Draw(im)
    m = W * safe
    x0, y0, x1, y1 = m, m + W * 0.04, W - m, W - m - W * 0.04
    r = W * 0.035
    d.rounded_rectangle((x0, y0, x1, y1), radius=r, fill=PAPER)
    pad = (x1 - x0) * 0.07
    gx0, gy0, gx1, gy1 = x0 + pad, y0 + pad * 1.6, x1 - pad, y1 - pad
    colw = (gx1 - gx0) / 7
    rowh = (gy1 - gy0) / 2
    lw = max(2, int(W * 0.006))
    for c in range(7):
        for rr in range(2):
            cx0 = gx0 + c * colw + colw * 0.08
            cy0 = gy0 + rr * rowh + rowh * 0.06
            d.rounded_rectangle((cx0, cy0, cx0 + colw * 0.84, cy0 + rowh * 0.88), radius=W * 0.008, outline=LINE, width=lw)
    # drei Kärtchen (Streifen oben, Tönung)
    spots = [(1, 0, 0), (3, 1, 0), (5, 0, 1)]
    for (c, rr, k), (band, tint) in zip(spots, CARDS):
        cx0 = gx0 + c * colw - colw * 0.25
        cy0 = gy0 + rr * rowh + rowh * 0.18 + k * rowh * 0.1
        cw, ch = colw * 1.5, rowh * 0.42
        d.rounded_rectangle((cx0, cy0, cx0 + cw, cy0 + ch), radius=W * 0.01, fill=tint)
        d.rectangle((cx0 + W * 0.004, cy0, cx0 + cw - W * 0.004, cy0 + ch * 0.16), fill=band)
        mk = ch * 0.55
        d.rectangle((cx0 + cw * 0.08, cy0 + ch * 0.3, cx0 + cw * 0.08 + mk, cy0 + ch * 0.3 + mk), fill=(31, 29, 26))
    return im.resize((size, size), Image.LANCZOS)


OUT.mkdir(exist_ok=True)
draw(180, 0.12).save(OUT / "apple-touch-icon-180.png", optimize=True)
draw(192, 0.12).save(OUT / "icon-192.png", optimize=True)
draw(512, 0.12).save(OUT / "icon-512.png", optimize=True)
draw(512, 0.2).save(OUT / "icon-maskable-512.png", optimize=True)
print("Icons erzeugt in", OUT)
