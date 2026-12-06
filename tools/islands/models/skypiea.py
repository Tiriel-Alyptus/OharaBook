"""Skypiea : une île de jungle portée par une mer de nuages, sa tige de haricot géante en spirale, une porte de pierre et des ruines sous les grands arbres."""

import math

from lib import TAU, arc, loft_piece
from motifs import bush, palm, rock, tree

CLOUD = "#f4f8ff"
CLOUD_LOW = "#c9dcf4"
EARTH = "#a8744a"
RUIN = "#d8b888"
RUIN_DARK = "#9c8460"
VINE = "#6db33a"
VINE_LIGHT = "#c8ea6e"

# La terre : centre et rayon moyen.
CX, CY, CR = 0.0, 0.7, 4.1
# Le pied de la tige géante.
BX, BY = -0.5, 1.7


def rim(a):
    return CR * (1 + 0.09 * math.sin(2 * a + 0.6) + 0.06 * math.sin(3 * a + 2.0))


def land(x, y):
    """Altitude de la terre en (x, y), ou None hors de l'île."""
    dx, dy = x - CX, y - CY
    rho = math.hypot(dx, dy)
    t = rho / rim(math.atan2(dy, dx))
    if t >= 1:
        return None
    return 1.8 + 0.5 * (1 - t ** 3) + 0.9 * math.exp(-((x - BX) ** 2 + (y - BY) ** 2) / 3.2)


def ground(k):
    """La terre : un dessus d'herbe bombé, un dessous de roche qui plonge dans les nuages."""
    seg = 18

    def ring(t, z=None):
        pts = []
        for i in range(seg):
            a = i / seg * TAU
            x, y = CX + math.cos(a) * rim(a) * t, CY + math.sin(a) * rim(a) * t
            pts.append((x, y, land(x, y) if z is None else z))
        return pts

    k.add(loft_piece([ring(0.97, 1.45), ring(1.0, 1.78), ring(0.999), ring(0.82), ring(0.6), ring(0.38), ring(0.16), ring(0.02)]),
          "grassDeep", top="grassLight", ground=False, shade=(0.9, 1.06))
    k.add(loft_piece([ring(0.4, 0.4), ring(0.8, 0.9), ring(0.99, 1.5)]), "#7d5234", top=EARTH, ground=False)


def puff(k, x, y, z, r, flat=0.55, color=CLOUD, detail=2):
    """Une masse de nuage : boule aplatie, ombrée de bleu par-dessous."""
    k.blob(r, CLOUD_LOW, detail=detail, rough=0.16, squash=(1.15, 1.15, flat), x=x, y=y, z=z, ground=False, top=color,
           shade=(0.92, 1.04), rz=k.rand(0, TAU))


def cloud_sea(k):
    """La mer blanche : un coussin central, une couronne de gros nuages, une frange plus basse."""
    k.lathe([(4.2, 0.35), (5.2, 0.75), (5.0, 1.25), (4.2, 1.55), (0, 1.6)], CLOUD_LOW, seg=14, top=CLOUD, ground=False, shade=(0.92, 1.04))
    n = 11
    for i in range(n):
        a = i / n * TAU + 0.2
        puff(k, CX * 0.5 + math.sin(a) * 4.9, CY * 0.5 - math.cos(a) * 4.9, 1.2 + k.rand(-0.05, 0.1), k.rand(1.25, 1.5))
    n = 9
    for i in range(n):
        a = (i + 0.5) / n * TAU
        puff(k, math.sin(a) * 5.5, -math.cos(a) * 5.5, 0.92, k.rand(0.7, 0.9), detail=1)


def beanstalk(k):
    """La tige géante : deux lianes enroulées l'une sur l'autre, des feuilles, un anneau de nuages."""
    z0, h, turns, steps = land(BX, BY) - 0.5, 8.4, 3.0, 30
    for phase, tint in ((0.0, VINE), (math.pi, "#9bd24e")):
        path, radii = [], []
        for i in range(steps + 1):
            t = i / steps
            a = phase + t * turns * TAU
            rr = 0.9 * (1 - t) ** 0.8 + 0.12
            path.append((BX + math.cos(a) * rr, BY + math.sin(a) * rr, z0 + t * h))
            radii.append(0.5 * (1 - t) ** 0.9 + 0.1)
        k.tube(path, radii, tint, seg=6, top=VINE_LIGHT if tint == VINE else None, shade=(0.8, 1.1))
    # La pointe s'enroule en crosse.
    top = z0 + h
    curl = [(BX, BY, top - 0.3)]
    for j in range(9):
        a, rr = math.pi - j * 0.7, 0.5 * (1 - j / 10)
        curl.append((BX + 0.5 + math.cos(a) * rr, BY, top + math.sin(a) * rr))
    k.tube(curl, [0.16, 0.15, 0.14, 0.13, 0.12, 0.11, 0.1, 0.08, 0.06, 0.0], VINE_LIGHT, seg=5)
    # Grandes feuilles.
    for i, (t, a) in enumerate(((0.3, 5.6), (0.36, 3.3), (0.62, 2.8), (0.68, 5.9), (0.8, 4.4), (0.88, 0.4))):
        reach = 2.0 * (1 - t) + 0.7
        with k.at(BX, BY, z0 + t * h, rz=a, ground=False):
            k.cone(0.5 * (1.25 - t), reach, VINE_LIGHT if i % 2 else VINE, seg=5, s=(1, 0.26, 1), x=0.3 * (1 - t), ry=1.2,
                   shade=(0.85, 1.1))
    # L'anneau de nuages, à mi-hauteur.
    zr = z0 + h * 0.5
    for i in range(7):
        a = i / 7 * TAU
        puff(k, BX + math.cos(a) * 1.5, BY + math.sin(a) * 1.5, zr + k.rand(-0.08, 0.08), k.rand(0.66, 0.84), flat=0.62, detail=1)
    for i in range(3):
        a = i / 3 * TAU + 0.5
        puff(k, BX + math.cos(a) * 0.55, BY + math.sin(a) * 0.55, z0 + h * 0.84, 0.42, flat=0.65, detail=1)


def giant_tree(k, x, y, s=1.0, leaf="leaf"):
    """Arbre géant : long tronc, houppier large et étagé."""
    with k.at(x, y, land(x, y) or 1.85, s=s, rz=k.rand(0, TAU), ground=False):
        k.lathe([(0.36, -0.3), (0.21, 0.5), (0.17, 2.1), (0.24, 2.5)], "#7a5234", seg=6)
        k.blob(1.05, leaf, detail=2, rough=0.28, squash=(1.1, 1.1, 0.62), z=2.75, top="leaf")
        k.blob(0.7, leaf, detail=1, rough=0.25, squash=(1, 1, 0.7), x=0.5, y=0.2, z=3.25, top="leaf")
        k.blob(0.55, leaf, detail=1, rough=0.25, squash=(1, 1, 0.7), x=-0.6, y=-0.3, z=2.5)
    k.reserve(x, y, 0.5 * s)


def gate(k, x, y, z, s=1.0, rz=0.0):
    """La porte de pierre, sur la plage de nuages."""
    with k.at(x, y, z, s=s, rz=rz, ground=False):
        k.box(2.6, 0.7, 0.3, RUIN_DARK, z=-0.4)
        for sx in (-1, 1):
            k.box(0.56, 0.56, 0.3, RUIN_DARK, x=sx * 0.85, z=-0.15)
            k.lathe([(0.3, 0.1), (0.24, 1.5), (0.31, 1.6)], RUIN, seg=6, x=sx * 0.85, top="#ead7b0")
        k.tube(arc(0, 0, 1.55, 0.85, 0.0, math.pi, steps=8), 0.22, RUIN, seg=6, top="#ead7b0")
        k.box(0.44, 0.52, 0.4, RUIN_DARK, z=2.28)


def ruins(k, x, y, rz=0.0, s=1.0):
    """Ruines : une pyramide à degrés mangée de mousse, son escalier, des colonnes brisées."""
    with k.at(x, y, land(x, y), rz=rz, s=s, ground=False):
        tiers = 4
        for i in range(tiers):
            w = 2.4 - i * 0.5
            k.box(w, w, 0.52 if i else 0.9, RUIN if i % 2 == 0 else "#e6cc9c", z=i * 0.44 - (0.0 if i else 0.4),
                  top="#9fbf6a" if i < 2 else None)
        k.box(0.6, 0.6, 0.36, RUIN_DARK, z=tiers * 0.44 + 0.06)
        k.box(0.72, 0.72, 0.08, RUIN, z=tiers * 0.44 + 0.42)
        # Escalier central.
        for i in range(8):
            k.box(0.56, 0.13, 0.22 * (8 - i) + 0.4, "#f0dfb8", y=-0.5 - (i + 0.5) * 0.12, z=-0.4)
        # Colonnes brisées, bloc tombé.
        for cx, cy, ch in ((-1.6, -0.9, 1.0), (1.6, -0.8, 0.6), (-1.7, 0.4, 0.45)):
            k.cyl(0.15, 0.18, ch + 0.3, RUIN, seg=6, x=cx, y=cy, z=-0.3)
        k.box(0.42, 0.3, 0.26, RUIN_DARK, x=1.2, y=-1.4, z=-0.05, rz=0.5, ry=0.2)
    k.reserve(x, y, 1.9 * s)


def river(k, pts, r=0.34):
    """Rivière de nuages : un boudin blanc à demi enfoui dans le relief ; hors de l'île, il retombe vers la mer blanche."""
    for _ in range(2):
        smooth = [pts[0]]
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            smooth += [(x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25), (x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75)]
        pts = smooth + [pts[-1]]
    path = []
    for x, y in pts:
        z = land(x, y)
        path.append((x, y, (z if z is not None else 1.85) - 0.1))
    k.tube(path, r, CLOUD, seg=6, shade=(0.95, 1.04))
    for x, y in pts[::3]:
        k.reserve(x, y, r + 0.25)


def sow(k, n, gap, fn, edge=0.88):
    """Semis sur la terre (le semis de l'atelier ne connaît que le disque de l'emprise)."""
    placed = 0
    for _ in range(n * 40):
        if placed >= n:
            break
        a, t = k.rand(0, TAU), math.sqrt(k.rand()) * edge
        x, y = CX + math.cos(a) * rim(a) * t, CY + math.sin(a) * rim(a) * t
        if not k.free(x, y, gap / 2):
            continue
        k.reserve(x, y, gap / 2)
        with k.at(x, y, land(x, y), ground=False):
            fn(placed)
        placed += 1


CAMERA = {"zoom": 1.1}


def build(k):
    k.footprint(6.4)
    cloud_sea(k)
    ground(k)

    # La tige géante, repère de l'île.
    beanstalk(k)
    k.reserve(BX, BY, 1.6)

    # La plage de nuages et la porte de pierre, devant.
    for x, y, r in ((-1.7, -4.0, 1.5), (0.6, -4.4, 1.6), (2.5, -3.7, 1.3), (-0.4, -3.3, 1.2)):
        puff(k, x, y, 1.42, r, flat=0.36)
    gate(k, -1.6, -4.3, 1.95, s=1.15, rz=0.2)
    for x, y, s, a in ((1.3, -4.6, 0.9, 5.0), (2.6, -3.7, 0.75, 0.4)):
        with k.at(x, y, 1.88, ground=False):
            palm(k, 0, 0, s=s, rz=a)

    # Les ruines, à droite, et les dalles qui y montent depuis la plage.
    ruins(k, 2.0, -0.5, rz=-0.3, s=0.95)
    for i, (x, y) in enumerate(((0.95, -2.75), (1.15, -2.35), (1.25, -1.95))):
        k.box(0.5, 0.34, 0.2, RUIN if i % 2 else "#e6cc9c", x=x, y=y, z=(land(x, y) or 1.9) - 0.1, rz=0.3 + 0.2 * i, ground=False)
        k.reserve(x, y, 0.35)

    # Rivières de nuages : l'une descend du pied de la tige vers la plage, l'autre quitte l'île par la gauche.
    river(k, [(-0.5, 0.2), (0.3, -0.6), (-0.5, -1.5), (-1.1, -2.3), (-0.4, -3.1), (-0.5, -3.7)])
    river(k, [(-1.9, 0.9), (-2.7, 0.1), (-2.2, -0.9), (-3.0, -1.6), (-3.6, -2.4), (-4.3, -2.6)], r=0.3)

    # Les arbres géants, puis la jungle.
    for x, y, s, leaf in ((-2.9, 1.9, 1.15, "#2f8a52"), (2.4, 2.4, 1.25, "leafDark"), (1.1, 3.4, 1.05, "#2f8a52"), (-1.6, 3.5, 1.1, "leafDark"),
                          (3.3, 1.0, 0.95, "pine"), (-3.3, -0.3, 0.95, "pine"), (0.4, 4.0, 1.0, "leafDark"), (3.4, -0.4, 0.8, "#2f8a52")):
        giant_tree(k, x, y, s=s, leaf=leaf)
    sow(k, 14, 0.95, lambda i: tree(k, 0, 0, s=k.rand(0.9, 1.3), leaf=("leaf", "leafDark", "#3f9a4c")[i % 3]))
    sow(k, 12, 0.55, lambda i: bush(k, 0, 0, s=k.rand(0.8, 1.3), leaf="leaf"))
    sow(k, 4, 0.8, lambda i: rock(k, 0, 0, s=k.rand(0.5, 0.8), color=RUIN, ground=False))
