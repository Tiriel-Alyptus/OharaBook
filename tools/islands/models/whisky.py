"""Whisky Peak : des montagnes en forme de cactus géants, hérissées d'épines, et à leur pied une petite ville accueillante au bord de la rivière."""

import math

from lib import TAU, Piece, lathe_piece, loft_piece
from motifs import boat, bush, crates, dock, flag, flowers, hall, house, palm, patch, rock, tree

CAMERA = {"zoom": 1.2, "look": 2.0}

CACTUS = "#8fb858"
CACTUS_DARK = "#4f7f45"
SPINE = "#f4eccb"
WATER = "#58bdf2"
MOUTH = 0.22

# Silhouette d'un cactus : (part du rayon, part de la hauteur).
SHAPE = [(0.8, -0.06), (0.95, 0.1), (1.0, 0.32), (0.98, 0.52), (0.88, 0.7), (0.68, 0.85), (0.38, 0.955), (0.0, 1.0)]


def ribbed_piece(r, h, ribs, hollow=0.76):
    """Dôme côtelé : une arête sur deux est en creux."""
    seg = ribs * 2
    verts, faces, rings = [], [], []
    for fr, fz in SHAPE:
        if fr == 0:
            rings.append([len(verts)])
            verts.append((0, 0, fz * h))
            continue
        start = len(verts)
        for i in range(seg):
            a = i / seg * TAU
            rr = r * fr * (1.0 if i % 2 == 0 else hollow)
            verts.append((math.cos(a) * rr, math.sin(a) * rr, fz * h))
        rings.append(list(range(start, start + seg)))
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            faces.append((a[i], a[j], b[0]) if len(b) == 1 else (a[i], a[j], b[j], b[i]))
    faces.append(tuple(reversed(rings[0])))
    return Piece(verts, faces)


def cactus(k, x, y, r, h, ribs=8, rz=0.0, spine=1.0):
    """Montagne-cactus : côtes claires, sillons sombres, épines pâles sur les côtes."""
    with k.at(x, y, rz=rz):
        k.add(ribbed_piece(r, h, ribs), CACTUS, shade=(0.74, 1.12), top="#a9cc63")
        # Un cœur lisse et sombre affleure dans les sillons.
        k.add(lathe_piece([(r * fr * 0.87, fz * h) for fr, fz in SHAPE], ribs * 2), CACTUS_DARK, shade=(0.8, 1.05))
        for i in range(ribs):
            a = i / ribs * TAU
            for n, (fr, fz) in enumerate(SHAPE[1:7]):
                if (n + i) % 2 and n < 5:
                    continue
                tilt = 1.45 - 1.2 * max(0.0, fz - 0.3) / 0.7
                with k.at(math.cos(a) * r * fr * 0.97, math.sin(a) * r * fr * 0.97, fz * h, rz=a):
                    k.cone(0.085 * spine, 0.62 * spine, SPINE, seg=4, ry=tilt, shade=(0.9, 1.08))
        k.cone(0.085 * spine, 0.6 * spine, SPINE, seg=4, z=h - 0.08, shade=(0.9, 1.08))
    k.reserve(x, y, r * 1.08)


def ribbon(k, points, width, color, lift=0.05, step=0.4, shade=(0.96, 1.06)):
    """Ruban posé sur le relief le long d'une ligne brisée : rivière, chaussée."""
    line = []
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        n = max(1, round(math.hypot(x1 - x0, y1 - y0) / step))
        line += [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) for i in range(n)]
    line.append(points[-1])
    sections = []
    for i, (x, y) in enumerate(line):
        xa, ya = line[max(i - 1, 0)]
        xb, yb = line[min(i + 1, len(line) - 1)]
        d = math.hypot(xb - xa, yb - ya) or 1.0
        nx, ny = -(yb - ya) / d * width / 2, (xb - xa) / d * width / 2
        zl = max(k.height(x + nx, y + ny), -0.02) + lift
        zr = max(k.height(x - nx, y - ny), -0.02) + lift
        sections.append([(x + nx, y + ny, zl - 0.45), (x - nx, y - ny, zr - 0.45), (x - nx, y - ny, zr), (x + nx, y + ny, zl)])
    k.add(loft_piece(sections), color, ground=False, shade=shade, jitter=0.02)


def bridge(k, x, y, rz, span=1.3, width=0.5):
    with k.at(x, y, rz=rz):
        k.box(span, width, 0.1, "wood", z=0.2)
        for sx in (-1, 1):
            k.box(0.14, width + 0.08, 0.34, "rock", x=sx * span / 2, z=-0.05)
            for sy in (-1, 1):
                k.box(0.06, 0.06, 0.3, "woodDark", x=sx * span * 0.36, y=sy * width / 2, z=0.28)
        for sy in (-1, 1):
            k.box(span * 0.8, 0.05, 0.05, "woodDark", y=sy * width / 2, z=0.54)


def build(k):
    k.ground(6.6, 0.8, "#9fd07a", shore="sand", cliff="rockWarm", strata="#8f6a4c", coves=[(MOUTH, 0.55)],
             hills=[(0.2, 2.6, 0.5, 3.4)], patch="#c9dc8a", phase=(0.9, 1.9, 4.0), amp=(0.1, 0.07, 0.04))

    # Les cactus géants : le plus haut au milieu, les autres serrés contre lui.
    cactus(k, 0.2, 2.5, 1.85, 7.0, ribs=9, spine=1.15)
    cactus(k, -2.7, 2.3, 1.4, 4.9, ribs=8, rz=0.3)
    cactus(k, 3.0, 2.5, 1.45, 5.4, ribs=8, rz=0.2)
    cactus(k, 1.6, 4.5, 1.2, 4.0, ribs=7, rz=0.5)
    cactus(k, -1.2, 4.6, 1.05, 3.2, ribs=7)
    cactus(k, -4.4, 0.7, 0.95, 2.9, ribs=7, rz=0.4, spine=0.9)
    cactus(k, 4.7, 0.5, 0.9, 2.6, ribs=7, rz=0.1, spine=0.9)

    # La rivière : elle sort d'entre les cactus et rejoint la mer par la crique.
    mx, my = k.point(MOUTH, 1.06)
    river = [(-1.2, 0.7), (-0.9, -0.3), (0.0, -1.2), (0.6, -2.2), (-0.15, -3.3), (0.5, -4.4), (mx, my)]
    ribbon(k, river, 1.0, WATER, lift=0.1, step=0.28)
    for (x0, y0), (x1, y1) in zip(river, river[1:]):
        for t in (0.0, 0.5):
            k.reserve(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0.6)
    k.blob(0.62, WATER, detail=1, rough=0.2, squash=(1.3, 1.3, 0.3), x=-1.25, y=0.8, z=0.0)
    bridge(k, 0.3, -1.75, rz=-0.5, span=1.8)
    for d, side, r in ((0.1, 0.0, 0.4), (0.3, 0.45, 0.3), (0.25, -0.45, 0.3)):
        fx, fy = k.point(MOUTH + side * 0.16, 1.05 + d * 0.1)
        k.blob(r, "snow", detail=1, rough=0.25, squash=(1.25, 1.25, 0.4), x=fx, y=fy, z=0.0, ground=False, shade=(0.9, 1.05))

    # La ville : maisons pastel le long des deux rives, la grande taverne à gauche.
    hall(k, -2.3, -2.0, w=2.0, d=1.3, h=1.0, wall="#f7dfa0", roof="roofTeal", rz=0.25, base="rock", roof_h=0.85)
    flag(k, -2.3, -2.0, h=0.9, color="roofRed", z=1.7)
    homes = [(-2.0, -0.1, 0.5, "wallPink", "roofRed", 0.95), (-3.8, -0.7, 0.45, "#bfe0f5", "roofBlue", 0.9),
             (-1.7, -3.6, 0.15, "#c6ecc4", "roofOrange", 0.9), (-3.5, -3.3, 0.3, "wall", "#c0568a", 0.85),
             (1.5, -0.6, -0.4, "#f7dfa0", "roofRed", 0.95), (2.1, -2.4, -0.3, "wallPink", "roofTeal", 1.0),
             (3.4, -1.1, -0.5, "#c6ecc4", "#c0568a", 0.88), (2.3, -4.2, -0.15, "#bfe0f5", "roofOrange", 0.85),
             (3.9, -2.9, -0.45, "wall", "roofBlue", 0.85)]
    for x, y, rz, wall, roof, s in homes:
        house(k, x, y, rz=rz, wall=wall, roof=roof, s=s, h=1.05, roof_h=0.55, over=0.1)
        k.reserve(x, y, 0.85 * s)
    k.reserve(-2.3, -2.0, 1.3)
    patch(k, -0.9, -1.9, 0.75, "sandDeep", seg=8)
    k.reserve(-0.9, -1.9, 0.7)

    # Le ponton, la barque, des caisses.
    px, py = k.point(MOUTH + 0.3, 0.93)
    dock(k, px, py, length=2.4, rz=MOUTH + 0.3, width=0.62)
    bx, by = k.point(MOUTH + 0.48, 1.18)
    boat(k, bx, by, rz=MOUTH + 0.3 - math.pi / 2, s=1.0, sail="wall")
    crates(k, *k.point(MOUTH + 0.42, 0.82), s=0.9)
    k.reserve(*k.point(MOUTH + 0.3, 0.82), 1.0)

    # Palmiers, buissons, rochers.
    for x, y in ((-3.4, -4.9), (-2.1, -5.5), (-4.7, -2.3), (-5.0, -0.9), (4.9, -1.7), (4.6, -3.3), (3.5, -4.7)):
        palm(k, x, y, s=k.rand(0.95, 1.25))
        k.reserve(x, y, 0.5)
    k.scatter(5, 1.0, 5.0, 0.8, lambda x, y, i: flowers(k, x, y, r=0.4, colors=("#f4a6c0", "#ffd98a", "#f2f7ff", "#c0568a")))
    k.scatter(6, 1.0, 6.0, 0.9, lambda x, y, i: tree(k, x, y, s=k.rand(0.7, 0.95), leaf="leaf"))
    k.scatter(10, 1.0, 6.2, 0.7, lambda x, y, i: bush(k, x, y, s=k.rand(0.7, 1.1), leaf="leaf"))
    for a in (1.3, 2.2, 3.3, 4.3, 5.3):
        x, y = k.point(a, 1.05)
        rock(k, x, y, s=k.rand(0.9, 1.5), color="rockWarm", ground=False, z=-0.1)
