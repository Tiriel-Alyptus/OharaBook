"""Zou : une île-forêt sur le dos d'un éléphant colossal qui marche dans la mer, sa cité fortifiée et l'arbre-baleine au sommet."""

import math

from lib import TAU, ellipse
from motifs import tree

SKIN = "#988a77"
SKIN_DARK = "#665a4f"
SKIN_LIGHT = "#b9ab95"
CREASE = "#51473f"
IVORY = "#f3ead2"

CAMERA = {"look": 5.2, "zoom": 1.0}

# Le dos : un dôme aplati posé sur l'échine.
BACK_X, BACK_Z, BACK_A, BACK_B, BACK_H = -0.3, 7.25, 3.25, 2.2, 1.0


def back(x, y):
    """Altitude du dos de l'éléphant (repère de l'animal)."""
    d = 1 - ((x - BACK_X) / BACK_A) ** 2 - (y / BACK_B) ** 2
    return BACK_Z + BACK_H * math.sqrt(max(0.0, d))


def leg(k, x, y, stride):
    """Patte démesurée, fine, à deux genoux, qui plonge sous la mer."""
    path = [(x, y * 0.92, 6.0), (x + stride * 0.2, y, 4.6), (x + stride * 0.5, y, 3.5), (x + stride * 0.55, y, 3.1),
            (x + stride * 0.8, y, 1.7), (x + stride * 0.9, y, 1.35), (x + stride, y, 0.25), (x + stride, y, -1.2)]
    k.tube(path, [0.72, 0.52, 0.46, 0.56, 0.42, 0.5, 0.4, 0.5], SKIN_DARK, seg=7, top=SKIN)
    # Plis de peau aux genoux, écume autour de la patte.
    k.torus(0.5, 0.07, CREASE, seg=7, tube_seg=4, x=x + stride * 0.5, y=y, z=3.52, shade=(1, 1))
    k.torus(0.45, 0.06, CREASE, seg=7, tube_seg=4, x=x + stride * 0.82, y=y, z=1.66, shade=(1, 1))
    k.torus(0.66, 0.11, "snow", seg=9, tube_seg=4, x=x + stride, y=y, z=0.0, shade=(1, 1))


def elephant(k):
    # Corps : une peau tendue entre des sections, de la croupe aux épaules.
    stations = [(-3.25, 6.1, 0.55, 0.6), (-2.8, 6.25, 1.45, 1.25), (-1.3, 6.35, 2.0, 1.6), (0.5, 6.4, 2.05, 1.65),
                (1.8, 6.45, 1.85, 1.55), (2.7, 6.55, 1.35, 1.25), (3.2, 6.6, 0.7, 0.7)]
    k.loft([ellipse(x, 0, cz, ry, rz, n=10, plane="yz") for x, cz, ry, rz in stations], SKIN_DARK, top=SKIN_LIGHT)

    # Pattes : celles de devant avancent, celles de derrière suivent.
    leg(k, 1.9, -1.25, 0.7)
    leg(k, 1.9, 1.25, -0.3)
    leg(k, -1.9, -1.25, -0.5)
    leg(k, -1.9, 1.25, 0.5)

    # Tête, front bombé, oreilles.
    k.blob(1.5, SKIN, detail=2, rough=0.1, squash=(1.0, 0.95, 1.05), x=3.75, z=6.55, top=SKIN_LIGHT)
    for sy in (-1, 1):
        k.blob(0.78, SKIN, detail=1, rough=0.1, x=3.75, y=sy * 0.5, z=7.55, top=SKIN_LIGHT)
        k.blob(1.5, SKIN_DARK, detail=2, rough=0.14, squash=(0.85, 0.2, 1.15), x=3.05, y=sy * 1.6, z=6.2, rz=-sy * 0.55,
               top=SKIN)
        k.ball(0.15, "#2a2420", x=4.75, y=sy * 0.95, z=6.85)
        # Défenses.
        k.tube([(4.4, sy * 0.6, 5.75), (5.0, sy * 0.9, 5.0), (5.75, sy * 1.05, 4.75), (6.35, sy * 1.0, 5.15), (6.6, sy * 0.9, 5.65)],
               [0.25, 0.23, 0.18, 0.1, 0.0], IVORY, seg=6)
    # Trompe : elle pend jusqu'à l'eau et se retrousse au bout.
    trunk = [(4.6, 0, 6.3), (5.4, 0, 5.6), (5.85, 0, 4.4), (5.95, 0, 3.0), (5.8, 0, 1.8), (5.95, 0, 0.85), (6.4, 0, 0.42),
             (6.85, 0, 0.62), (7.05, 0, 1.05)]
    k.tube(trunk, [0.72, 0.62, 0.5, 0.42, 0.36, 0.31, 0.27, 0.23, 0.2], SKIN_DARK, seg=7, top=SKIN)
    for (px, _, pz), r in zip(trunk[2:5], (0.52, 0.44, 0.38)):
        k.torus(r, 0.06, CREASE, seg=7, tube_seg=4, x=px, z=pz, shade=(1, 1))
    # Queue.
    k.tube([(-3.2, 0, 6.5), (-3.7, 0, 6.0), (-3.85, 0, 4.9), (-3.8, 0, 4.2)], [0.16, 0.12, 0.08, 0.06], SKIN_DARK, seg=5)
    k.ball(0.17, "#3a332d", x=-3.8, z=4.1)


def gate(k):
    """Porte de la cité : deux tours, un porche sombre, des pans de muraille."""
    stone = "#d8cbb2"
    k.box(1.5, 0.3, 0.95, stone, z=-0.3)
    k.box(0.5, 0.34, 0.6, "#3a2c22", z=-0.05)
    k.box(1.6, 0.36, 0.12, "roofOrange", z=0.65)
    for sx in (-1, 1):
        k.cyl(0.26, 0.3, 1.35, stone, seg=7, x=sx * 0.78, z=-0.3)
        k.cone(0.36, 0.5, "roofOrange", seg=7, x=sx * 0.78, z=1.05)
        with k.at(sx * 1.5, 0.24, rz=-sx * 0.42):
            k.box(1.25, 0.24, 0.75, stone, z=-0.35)
            for i in range(3):
                k.box(0.2, 0.24, 0.12, stone, x=(i - 1) * 0.45, z=0.4)


def hut(k, x, y, roof):
    """Maison ronde des Minks."""
    with k.at(x, y, z=back(x, y) - 0.1):
        k.cyl(0.26, 0.3, 0.5, "wallWarm", seg=7)
        k.cone(0.42, 0.5, roof, seg=7, z=0.45)


def whale_tree(k, x, y):
    """L'arbre-baleine : un tronc épais, un feuillage en forme de baleine, la queue dressée."""
    with k.at(x, y, z=back(x, y) - 0.2):
        k.tube([(0, 0, 0), (0.05, 0, 1.0), (0.25, 0, 1.9)], [0.52, 0.38, 0.44], "wood", seg=7)
        k.tube([(-0.1, 0, 0.9), (-1.0, 0, 1.7), (-1.5, 0, 2.2)], [0.24, 0.2, 0.2], "wood", seg=5)
        with k.at(0.1, 0, 2.5, s=1.14):
            body = [(2.05, 0.0, 0.3, 0.26), (1.65, 0.12, 0.84, 0.7), (0.6, 0.22, 1.08, 0.94), (-0.5, 0.18, 0.92, 0.82),
                    (-1.4, 0.18, 0.58, 0.5), (-2.0, 0.42, 0.34, 0.28), (-2.38, 0.86, 0.22, 0.17), (-2.5, 1.25, 0.2, 0.1)]
            k.loft([ellipse(px, 0, cz, ry, rz, n=8, plane="yz", squash_bottom=0.8) for px, cz, ry, rz in body], "#3f9a58",
                   top="#a8dc7e")
            for sy in (-1, 1):
                # Nageoires de la queue, puis nageoires latérales.
                k.blob(0.56, "#57b56a", detail=1, rough=0.12, squash=(0.62, 1.35, 0.3), x=-2.58, y=sy * 0.52, z=1.4, rx=-sy * 0.4,
                       rz=sy * 0.5, top="#a8dc7e")
                k.blob(0.44, "#3f9a58", detail=1, rough=0.12, squash=(0.8, 1.25, 0.32), x=0.9, y=sy * 1.05, z=-0.2, rx=sy * 0.5)


def build(k):
    k.footprint(6.6)
    # L'animal avance vers le lecteur, de trois quarts : la tête, les pattes et le dos se lisent ensemble.
    with k.at(-1.4, 1.0, rz=-0.62, s=(1.1, 1.1, 1.0), ground=False):
        elephant(k)

        # L'île : un socle de terre et de mousse sur l'échine, d'où pendent des lianes.
        k.lathe([(0.86, -0.75), (1.04, -0.12), (1.0, 0.05)], "#6f5f4c", seg=14, x=BACK_X, z=BACK_Z, s=(BACK_A, BACK_B, 1), top="#8b7a5c")
        k.dome(1.0, "grassDeep", seg=14, rings=3, x=BACK_X, z=BACK_Z, s=(BACK_A, BACK_B, BACK_H), top="grassLight")
        for a in (0.5, 1.2, 2.2, 2.9, 3.7, 4.3, 4.9, 5.5, 6.1):
            x, y = BACK_X + math.cos(a) * BACK_A * 0.97, math.sin(a) * BACK_B * 0.97
            k.blob(0.5, "grassDeep", detail=1, rough=0.25, squash=(0.9, 0.9, 1.0 + 0.6 * k.rand()), x=x, y=y, z=BACK_Z - 0.2,
                   rz=a, top="leaf")

        # L'arbre-baleine au sommet, la porte de la cité tournée vers le lecteur.
        whale_tree(k, -0.3, 0.3)
        gx, gy = 0.75, -1.65
        with k.at(gx, gy, z=back(gx, gy) + 0.05, rz=0.2):
            gate(k)
        for x, y, roof in ((0.15, -1.0, "roofRed"), (1.25, -0.85, "roofBlue"), (0.75, -0.4, "gold")):
            hut(k, x, y, roof)

        # La forêt : dense, jusqu'au bord du dos.
        spots = [(-0.3, 0.3, 0.75), (gx, gy + 0.4, 1.3)]
        placed = 0
        for _ in range(900):
            if placed >= 28:
                break
            a, d = k.rand(0, TAU), math.sqrt(k.rand(0.02, 0.84))
            x, y = BACK_X + math.cos(a) * d * BACK_A, math.sin(a) * d * BACK_B
            if any(math.hypot(x - ox, y - oy) < r for ox, oy, r in spots):
                continue
            spots.append((x, y, 0.64))
            with k.at(0, 0, z=back(x, y) - 0.12):
                tree(k, x, y, s=k.rand(0.75, 1.1), leaf=("leaf", "leafDark", "grassDeep")[placed % 3])
            placed += 1
