"""Draws the agents' faces, pixel by pixel, in app/public/agents. To add one: put its color in COLORS.

  python scripts/faces.py            (needs Pillow and numpy)
"""
from __future__ import annotations

import colorsys
from pathlib import Path

import numpy as np
from PIL import Image

N, SCALE = 48, 8
COLORS = {"coordinator": "#C6C9CF", "sales": "#F5203A", "growth": "#FB7414", "video": "#8B3DF5", "finance": "#1FC24E", "operations": "#1F7BF2", "product": "#F531A4"}
BLACK, EYE, SCREEN = "#0A0C12", "#00D2FF", "#0C141F"
Y, X = np.mgrid[0:N, 0:N]
SIDE = np.abs(X - 23.5)  # how far from the center: that way both sides come out the same


def shade(color: str, light: float) -> str:
    h, s, v = colorsys.rgb_to_hsv(*(int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)))
    s, v = (s * (1 - (light - 1) * 1.6), v * light) if light > 1 else (min(1, s * 1.04), v * light)
    return "#" + "".join(f"{round(min(1, x) * 255):02x}" for x in colorsys.hsv_to_rgb(h, max(0, s), min(1, v)))


def box(width: float, y0: int, y1: int, corner: int = 0) -> np.ndarray:
    """A centered rectangle, with stepped corners."""
    height = np.minimum(Y - y0, y1 - Y)
    return (SIDE < width) & (height >= 0) & ((width - SIDE) + height >= corner)


def grow(m: np.ndarray, times: int = 1) -> np.ndarray:
    for _ in range(times):
        p = np.pad(m, 1)
        m = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return m


def face(who: str) -> Image.Image:
    c, canvas = COLORS[who], np.zeros((N, N, 4), np.uint8)

    def paint(m: np.ndarray, color: str) -> None:
        canvas[m] = [int(color[i:i + 2], 16) for i in (1, 3, 5)] + [255]

    lower = 4 if who == "coordinator" else 0  # leaves room for the antenna
    a, b = 4 + lower, 29 + lower
    head, ears = box(17, a, b, 5), (SIDE >= 16) & (SIDE < 21) & (Y >= a + 9) & (Y <= b - 6) & ~((SIDE > 20) & ((Y == a + 9) | (Y == b - 6)))
    # Suit
    shoulders = (Y >= b + 3) & (SIDE < 13 + np.minimum(8, (Y - b - 3) * 2))
    paint(grow(shoulders), BLACK)
    paint(shoulders, "#1F2A3A")
    paint(shoulders & (SIDE > 17) & (Y > b + 8), "#172030")
    paint(shoulders & (Y <= b + 4) & (SIDE > 9), "#2D3B50")
    opening = 9.5 - (Y - b - 2) * 0.62  # the neckline, in a V
    lapel = shoulders & (SIDE < opening + 4.6 - np.maximum(0, Y - b - 9) * 0.15)
    paint(grow(lapel) & shoulders, BLACK)
    paint(lapel, "#2B394E")
    neckline = (Y >= b + 2) & (SIDE < opening)
    paint(grow(neckline) & (Y >= b + 2), BLACK)
    paint(neckline, "#F3F6FA")
    paint(neckline & (SIDE > opening - 1.4) | neckline & (Y <= b + 3), "#C9D2DF")
    # Tie
    knot = (Y >= b + 4) & (Y <= b + 7) & (SIDE < np.where(Y == b + 7, 2, 3))
    blade = (Y >= b + 9) & (SIDE < np.minimum(2 + (Y - b - 9) * 0.7, 4)) & (SIDE < opening + 1.6)
    paint(grow(knot | blade) & (neckline | blade | knot), "#7A0610")
    paint(knot | blade, "#E8121F")
    paint((knot & (Y <= b + 5) | blade & (Y <= b + 13)) & (X >= 22) & (X < 24), "#FF5A60")
    paint(box(5, b + 1, b + 3), BLACK)  # neck
    # Ear pieces
    paint(grow(ears), BLACK)
    paint(ears, "#76839A")
    paint(ears & (Y <= a + 11), "#C3CCDA")
    paint(ears & (Y >= b - 8), "#4C586D")
    # Head
    paint(grow(head, 2) & box(19, a - 2, b + 2, 6), BLACK)
    paint(head, c)
    paint(head & ((SIDE > 15) | (Y >= b - 1)), shade(c, 0.74))
    paint(head & (Y == b - 2) & (SIDE <= 15), shade(c, 0.87))
    paint(head & (Y <= a + 1) & (SIDE < 14), shade(c, 1.18))
    paint(head & (Y == a) & (X > 12) & (X < 22), shade(c, 1.36))
    screen = box(13, a + 5, b - 5, 2)
    paint(grow(screen), shade(c, 0.84))
    paint(screen, SCREEN)
    paint(screen & (Y == a + 5), "#182433")
    eyes = (SIDE >= 4.5) & (SIDE < 9.5) & (Y >= a + 9) & (Y <= a + 15)
    paint(eyes, EYE)
    if who == "coordinator":
        stick, ball = box(1, 4, a - 1), box(3, 0, 4, 1)
        paint(grow(stick) | grow(ball), BLACK)
        paint(stick, "#76839A")
        paint(ball, EYE)
        paint(ball & (Y <= 1) & (X < 24), "#A6F0FF")
    return Image.fromarray(canvas).resize((N * SCALE, N * SCALE), Image.NEAREST)


if __name__ == "__main__":
    target = Path(__file__).resolve().parent.parent / "app/public/agents"
    for q in COLORS:
        face(q).save(target / f"{q}.webp", lossless=True)
    print(f"Ready: {len(COLORS)} faces in {target}")
