"""Baratie : un navire-restaurant en forme de poisson, sa salle ronde à trois étages sous des toits verts, ses mâts aux voiles ferlées."""

import math

from lib import TAU, Piece, ellipse, loft_piece
from motifs import boat

CAMERA = {"zoom": 1.02, "look": 2.3}

HULL = "#bd7f47"
HULL_DARK = "#6b4229"
DECK = "#e8cb96"
CORAL = "#ee7566"
PINK = "#f7b2a2"
BELLY = "#fde6d2"
TEAL = "roofTeal"
GREEN = "#3fae84"
CREAM = "#f6ead2"
RED = "#d8402f"

D = 1.3  # hauteur du pont au-dessus de l'eau
HALF, WIDE, SHIFT = 3.7, 2.75, -0.15


def outline(scale=1.0, z=0.0, n=28):
    """Contour du pont vu de dessus : un corps de poisson, plus large vers l'avant, effilé vers la queue."""
    pts = []
    for i in range(n):
        t = i / n * TAU
        pts.append((SHIFT + HALF * scale * math.cos(t), WIDE * scale * math.sin(t) * (0.8 + 0.2 * math.cos(t)), z))
    return pts


def fin_piece(points, t, center=None, bulge=1.7):
    """Nageoire : plaque verticale (plan xz) d'épaisseur t, bombée au milieu, en éventail autour de `center`."""
    n = len(points)
    cx, cz = center or (sum(p[0] for p in points) / n, sum(p[1] for p in points) / n)
    verts = [(x, -t / 2, z) for x, z in points] + [(x, t / 2, z) for x, z in points]
    verts += [(cx, -t / 2 * bulge, cz), (cx, t / 2 * bulge, cz)]
    faces = []
    for i in range(n):
        j = (i + 1) % n
        faces += [(i, j, 2 * n), (n + j, n + i, 2 * n + 1), (i, n + i, n + j, j)]
    return Piece(verts, faces)


def hull(k):
    k.loft([outline(0.55, -0.8), outline(0.88, -0.1), outline(1.0, 0.7), outline(1.03, D)], HULL_DARK, top=HULL)
    # Préceinte corail, pont clair.
    k.loft([outline(1.05, D - 0.16), outline(1.055, D + 0.1)], CORAL, shade=(0.9, 1.05))
    k.loft([outline(0.985, D), outline(0.985, D + 0.07)], DECK, shade=(1, 1))
    # Bastingage.
    rim = outline(1.0, D + 0.5)
    for i, (x, y, _) in enumerate(rim):
        if abs(i - 14) > 1 and i not in (0, 1, 27):
            k.box(0.08, 0.08, 0.46, HULL_DARK, x=x, y=y, z=D + 0.06)
    k.tube(rim[2:13], 0.05, HULL_DARK, seg=4)
    k.tube(rim[16:27], 0.05, HULL_DARK, seg=4)
    # Hublots.
    side = outline(1.0, 0.0)
    for i in (3, 4, 5, 6, 7, 8, 9, 10, 18, 19, 20, 21, 22, 23, 24, 25):
        (x0, y0, _), (x1, y1, _) = side[i], side[i + 1]
        a = math.atan2(y1 - y0, x1 - x0)
        k.cyl(0.13, 0.13, 0.1, "window", seg=6, x=(x0 + x1) / 2, y=(y0 + y1) / 2, z=0.62, rx=math.pi / 2, rz=a + math.pi,
              bucket="glow")


def head(k):
    """La tête du poisson, à la proue : gueule ronde, gros yeux, crête."""
    stations = [(2.35, 1.75, 1.15, 1.3), (3.0, 1.95, 1.5, 1.7), (3.75, 1.85, 1.62, 1.98), (4.4, 1.5, 1.38, 2.0), (4.85, 1.05, 0.98, 1.92),
                (5.05, 0.7, 0.66, 1.88)]
    k.add(loft_piece([ellipse(x, 0, cz, ry, rz, n=12, plane="yz") for x, ry, rz, cz in stations]), "#f8b9a3", top="#e85f50",
          shade=(0.9, 1.06))
    # Gueule.
    k.torus(0.6, 0.25, "#d94f4a", seg=10, tube_seg=5, x=5.08, z=1.88, ry=math.pi / 2, shade=(0.92, 1.06))
    k.ball(0.5, "#5a1f2c", x=4.98, z=1.88, s=(0.5, 1, 1))
    # Yeux.
    for sy in (-1, 1):
        k.ball(0.5, "snow", detail=2, x=3.95, y=sy * 1.42, z=2.6, s=(1, 0.7, 1), shade=(0.92, 1.04))
        k.ball(0.25, "#1b2233", detail=2, x=4.02, y=sy * 1.74, z=2.62, s=(1, 0.6, 1), shade=(1, 1))
        # Ouïes.
        gill = []
        for i in range(7):
            phi = -0.55 + 1.45 * i / 6
            gill.append((2.95 + 0.4 * math.cos(phi * 1.3), sy * 1.99 * math.cos(phi), 1.72 + 1.52 * math.sin(phi)))
        k.tube(gill, [0.04, 0.09, 0.1, 0.1, 0.1, 0.09, 0.04], "#c9443f", seg=4)
    # Crête dorsale.
    crest = [(4.15, 3.3), (3.55, 4.55), (3.25, 3.95), (2.75, 4.75), (2.5, 4.0), (1.95, 4.3), (1.9, 2.4), (3.1, 2.9)]
    k.add(fin_piece(crest, 0.26, center=(2.9, 3.3)), "#d85a55", top=PINK, shade=(0.92, 1.06))


def tail(k):
    """La queue, dressée à la poupe."""
    fin = [(-3.0, 0.4), (-2.9, 1.9), (-4.0, 2.7), (-5.15, 4.3), (-4.6, 2.5), (-4.3, 1.75), (-5.05, 0.25), (-4.0, 0.55)]
    k.add(fin_piece(fin, 0.34, center=(-3.85, 1.6)), CORAL, top=PINK, shade=(0.88, 1.06))
    k.add(loft_piece([ellipse(-2.5, 0, 1.2, 0.7, 0.5, n=8, plane="yz"), ellipse(-3.5, 0, 1.25, 0.3, 0.7, n=8, plane="yz")]), CORAL)


def side_fins(k):
    """Les ponts-nageoires, au ras de l'eau."""
    shape = [(1.5, -1.9), (-1.3, -1.9), (-2.3, -3.1), (-1.9, -3.8), (-0.7, -4.0), (0.6, -3.4)]
    cx, cy = -0.6, -3.0
    inner = [(cx + (x - cx) * 0.86, cy + (y - cy) * 0.86 + 0.1) for x, y in shape]
    for sy in (1, -1):
        outer = [(x, y * sy) for x, y in shape]
        plate = [(x, y * sy) for x, y in inner]
        if sy == 1:
            outer.reverse()
            plate.reverse()
        k.prism(outer, 0.36, CORAL, z=0.12, shade=(0.9, 1.04))
        k.prism(plate, 0.1, DECK, z=0.46, shade=(1, 1))
        # Nervures.
        for tx, ty in ((-1.9, -3.5), (-0.8, -3.75), (0.35, -3.3)):
            k.tube([(0.1 + tx * 0.2, -2.1 * sy, 0.6), (tx, ty * sy, 0.6)], 0.05, PINK, seg=4)


def restaurant(k, x):
    """La salle : trois étages ronds, chacun sous sa collerette de toit."""
    seg = 12
    with k.at(x, 0, D + 0.07, rz=TAU / 24):
        k.cyl(1.95, 2.0, 0.16, HULL_DARK, seg=seg)
        z = 0.16
        floors = ((1.72, 1.45, 2.08, TEAL), (1.3, 1.2, 1.62, GREEN), (0.92, 1.05, 1.22, TEAL))
        for level, (r, h, eave, roof) in enumerate(floors):
            k.cyl(r * 0.97, r, h, "wall", seg=seg, z=z, shade=(0.86, 1.05))
            k.cyl(r * 1.03, r * 1.03, 0.14, CORAL, seg=seg, z=z)
            for i in range(seg):
                a = (i + 0.5) / seg * TAU
                rr = r * 0.985 * math.cos(math.pi / seg)
                if level == 0 and i == 8:
                    # La porte, sous son auvent.
                    k.box(0.42, 0.1, 0.7, HULL_DARK, x=math.cos(a) * rr, y=math.sin(a) * rr, z=z, rz=a + math.pi / 2)
                    k.box(0.8, 0.5, 0.07, RED, x=math.cos(a) * (rr + 0.2), y=math.sin(a) * (rr + 0.2), z=z + 0.78, rz=a + math.pi / 2,
                          rx=0.3)
                elif (i + level) % 2 == 0 or level == 0:
                    k.box(0.3 - 0.04 * level, 0.08, 0.4, "window", x=math.cos(a) * rr, y=math.sin(a) * rr, z=z + h * 0.42,
                          rz=a + math.pi / 2, bucket="glow")
            z += h
            if level < 2:
                k.lathe([(eave, -0.06), (eave, 0.04), (floors[level + 1][0] * 1.02, 0.5)], roof, seg=seg, z=z, shade=(0.82, 1.1))
                k.torus(eave, 0.06, CREAM, seg=seg, tube_seg=4, z=z - 0.02)
                z += 0.42
        # Toit du haut : pointe relevée, boule dorée.
        k.lathe([(1.25, -0.06), (1.25, 0.04), (0.74, 0.42), (0.32, 0.95), (0.1, 1.6), (0, 1.7)], GREEN, seg=seg, z=z, shade=(0.8, 1.12))
        k.torus(1.25, 0.06, CREAM, seg=seg, tube_seg=4, z=z - 0.02)
        k.ball(0.16, "gold", z=z + 1.68)
        # Cheminée de la cuisine.
        k.cyl(0.16, 0.18, 1.1, "rockDark", seg=6, x=-1.25, y=0.55, z=1.5)
        k.cyl(0.22, 0.22, 0.1, "rockDark", seg=6, x=-1.25, y=0.55, z=2.6)


def mast(k, x, h, half, foot, pennant):
    """Mât, vergue et voile ferlée à rayures."""
    k.cyl(0.07, 0.12, h, HULL_DARK, seg=6, x=x, z=D)
    top = D + h
    zy = D + h * 0.72
    k.tube([(x, -half - 0.3, zy), (x, half + 0.3, zy)], 0.06, HULL_DARK, seg=5)
    n = 7
    for i in range(n):
        y0 = -half + 2 * half * i / n
        y1 = y0 + 2 * half / n
        k.tube([(x, y0, zy - 0.24), (x, (y0 + y1) / 2, zy - 0.32), (x, y1, zy - 0.24)], [0.16, 0.27, 0.16], RED if i % 2 else CREAM, seg=6,
               shade=(0.9, 1.05))
    k.cyl(0.26, 0.2, 0.26, HULL, seg=7, x=x, z=top - 0.75)
    k.box(0.62, 0.04, 0.3, pennant, x=x - 0.33, z=top - 0.34, shade=(0.94, 1.06))
    # Haubans.
    for sy in (-1, 1):
        k.tube([(x, 0, top - 0.8), (x - 0.15, sy * foot, D + 0.1)], 0.02, HULL_DARK, seg=3)


def build(k):
    k.footprint(5.2)
    # Le navire entier, proue tournée vers le lecteur ; un peu réduit pour tenir dans son emprise.
    with k.at(0.0, 0.0, rz=-0.5, s=0.97, ground=False):
        hull(k)
        side_fins(k)
        restaurant(k, -0.45)
        mast(k, 2.05, 6.8, 1.7, 1.5, GREEN)
        mast(k, -2.85, 5.4, 1.35, 0.8, CORAL)
        tail(k)
        head(k)
        # Tonneaux et caisses sur le pont.
        with k.at(1.55, -1.25, D + 0.07):
            k.cyl(0.17, 0.17, 0.4, HULL_DARK, seg=7)
            k.cyl(0.17, 0.17, 0.4, HULL, seg=7, x=0.36, y=0.12)
            k.box(0.34, 0.34, 0.34, "wood", x=-0.5, y=0.05, rz=0.3)
        # Le canot, le long du bord.
        with k.at(2.2, -3.05, rz=0.12):
            boat(k, 0, 0, s=1.05, mast=False, hull=HULL_DARK, trim="#e3b673")
            for bx in (-0.35, 0.3):
                k.box(0.14, 0.62, 0.06, HULL_DARK, x=bx, z=0.22)
            k.tube([(-0.5, -0.2, 0.3), (0.55, -0.62, 0.2)], 0.025, CREAM, seg=4)
            k.tube([(0.75, 0.3, 0.3), (0.2, 1.0, D - 0.4)], 0.02, CREAM, seg=3)
