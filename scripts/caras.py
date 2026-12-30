"""Dibuja las caras de los agentes, píxel por píxel, en app/public/agentes. Para sumar uno: agrega su color a COLORES.

  python scripts/caras.py            (necesita Pillow y numpy)
"""
from __future__ import annotations

import colorsys
from pathlib import Path

import numpy as np
from PIL import Image

N, ESCALA = 48, 8
COLORES = {"manu": "#C6C9CF", "ventas": "#F5203A", "growth": "#FB7414", "video": "#8B3DF5", "finanzas": "#1FC24E", "operaciones": "#1F7BF2", "producto": "#F531A4", "editor": "#F4B90B"}
NEGRO, OJO, PANTALLA = "#0A0C12", "#00D2FF", "#0C141F"
Y, X = np.mgrid[0:N, 0:N]
LADO = np.abs(X - 23.5)  # a cuánto está del centro: así los dos lados salen iguales


def tono(color: str, luz: float) -> str:
    h, s, v = colorsys.rgb_to_hsv(*(int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)))
    s, v = (s * (1 - (luz - 1) * 1.6), v * luz) if luz > 1 else (min(1, s * 1.04), v * luz)
    return "#" + "".join(f"{round(min(1, x) * 255):02x}" for x in colorsys.hsv_to_rgb(h, max(0, s), min(1, v)))


def caja(ancho: float, y0: int, y1: int, esquina: int = 0) -> np.ndarray:
    """Un rectángulo centrado, con las esquinas en escalera."""
    alto = np.minimum(Y - y0, y1 - Y)
    return (LADO < ancho) & (alto >= 0) & ((ancho - LADO) + alto >= esquina)


def crecer(m: np.ndarray, veces: int = 1) -> np.ndarray:
    for _ in range(veces):
        p = np.pad(m, 1)
        m = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return m


def cara(quien: str) -> Image.Image:
    c, lienzo = COLORES[quien], np.zeros((N, N, 4), np.uint8)

    def pinta(m: np.ndarray, color: str) -> None:
        lienzo[m] = [int(color[i:i + 2], 16) for i in (1, 3, 5)] + [255]

    baja = 4 if quien == "manu" else 0  # deja lugar para la antena
    a, b = 4 + baja, 29 + baja
    cabeza, orejas = caja(17, a, b, 5), (LADO >= 16) & (LADO < 21) & (Y >= a + 9) & (Y <= b - 6) & ~((LADO > 20) & ((Y == a + 9) | (Y == b - 6)))
    # Terno
    hombros = (Y >= b + 3) & (LADO < 13 + np.minimum(8, (Y - b - 3) * 2))
    pinta(crecer(hombros), NEGRO)
    pinta(hombros, "#1F2A3A")
    pinta(hombros & (LADO > 17) & (Y > b + 8), "#172030")
    pinta(hombros & (Y <= b + 4) & (LADO > 9), "#2D3B50")
    abre = 9.5 - (Y - b - 2) * 0.62  # el escote, en V
    solapa = hombros & (LADO < abre + 4.6 - np.maximum(0, Y - b - 9) * 0.15)
    pinta(crecer(solapa) & hombros, NEGRO)
    pinta(solapa, "#2B394E")
    escote = (Y >= b + 2) & (LADO < abre)
    pinta(crecer(escote) & (Y >= b + 2), NEGRO)
    pinta(escote, "#F3F6FA")
    pinta(escote & (LADO > abre - 1.4) | escote & (Y <= b + 3), "#C9D2DF")
    # Corbata
    nudo = (Y >= b + 4) & (Y <= b + 7) & (LADO < np.where(Y == b + 7, 2, 3))
    pala = (Y >= b + 9) & (LADO < np.minimum(2 + (Y - b - 9) * 0.7, 4)) & (LADO < abre + 1.6)
    pinta(crecer(nudo | pala) & (escote | pala | nudo), "#7A0610")
    pinta(nudo | pala, "#E8121F")
    pinta((nudo & (Y <= b + 5) | pala & (Y <= b + 13)) & (X >= 22) & (X < 24), "#FF5A60")
    pinta(caja(5, b + 1, b + 3), NEGRO)  # cuello
    # Orejeras
    pinta(crecer(orejas), NEGRO)
    pinta(orejas, "#76839A")
    pinta(orejas & (Y <= a + 11), "#C3CCDA")
    pinta(orejas & (Y >= b - 8), "#4C586D")
    # Cabeza
    pinta(crecer(cabeza, 2) & caja(19, a - 2, b + 2, 6), NEGRO)
    pinta(cabeza, c)
    pinta(cabeza & ((LADO > 15) | (Y >= b - 1)), tono(c, 0.74))
    pinta(cabeza & (Y == b - 2) & (LADO <= 15), tono(c, 0.87))
    pinta(cabeza & (Y <= a + 1) & (LADO < 14), tono(c, 1.18))
    pinta(cabeza & (Y == a) & (X > 12) & (X < 22), tono(c, 1.36))
    pantalla = caja(13, a + 5, b - 5, 2)
    pinta(crecer(pantalla), tono(c, 0.84))
    pinta(pantalla, PANTALLA)
    pinta(pantalla & (Y == a + 5), "#182433")
    ojos = (LADO >= 4.5) & (LADO < 9.5) & (Y >= a + 9) & (Y <= a + 15)
    pinta(ojos, OJO)
    if quien == "manu":
        palo, bola = caja(1, 4, a - 1), caja(3, 0, 4, 1)
        pinta(crecer(palo) | crecer(bola), NEGRO)
        pinta(palo, "#76839A")
        pinta(bola, OJO)
        pinta(bola & (Y <= 1) & (X < 24), "#A6F0FF")
    return Image.fromarray(lienzo).resize((N * ESCALA, N * ESCALA), Image.NEAREST)


if __name__ == "__main__":
    destino = Path(__file__).resolve().parent.parent / "app/public/agentes"
    for q in COLORES:
        cara(q).save(destino / f"{q}.webp", lossless=True)
    print(f"Listo: {len(COLORES)} caras en {destino}")
