"""Alabasta : un royaume de sable — le palais aux dômes sur son grand plateau de pierre, l'escalier monumental, la tour de l'horloge et une oasis."""

import math

from lib import TAU, loft_piece
from motifs import bush, crag, palm, patch, rampart, rock

STONE = "#e9bf84"
STONE_DARK = "#b47c48"
WALL = "#f6ead0"
ORANGE = "#e08a42"
ORANGE_DARK = "#a9572a"
TEAL = "#2aa79c"
GOLD = "#f6c453"

# Le plateau du palais : centre, rayon, hauteur.
PX, PY = 0.0, 1.5
PR, PH = 2.9, 2.5


def onion(k, r, color, x=0.0, y=0.0, z=0.0, seg=10, finial=GOLD):
    """Dôme en bulbe, coiffé d'une flèche."""
    profile = [(r * 0.84, 0), (r * 1.0, r * 0.34), (r * 0.95, r * 0.72), (r * 0.68, r * 1.12), (r * 0.3, r * 1.46),
               (r * 0.1, r * 1.72), (0, r * 1.95)]
    k.lathe(profile, color, seg=seg, x=x, y=y, z=z, shade=(0.8, 1.12))
    k.cone(r * 0.09, r * 0.6, finial, seg=4, x=x, y=y, z=z + r * 1.85)
    k.ball(r * 0.13, finial, x=x, y=y, z=z + r * 2.05)


def turret(k, x, y, z, r, h, dome, wall=WALL, band=GOLD):
    k.cyl(r * 0.88, r, h, wall, seg=8, x=x, y=y, z=z)
    k.cyl(r * 1.08, r * 1.08, 0.1, band, seg=8, x=x, y=y, z=z + h - 0.05)
    onion(k, r * 1.05, dome, x, y, z + h + 0.05, seg=8)


def plateau(k):
    """Le socle de pierre, son escalier et son enceinte crénelée."""
    k.lathe([(PR * 1.14, -0.6), (PR * 1.03, 0.5), (PR, PH - 0.3), (PR * 1.05, PH - 0.22), (PR * 1.05, PH)], STONE_DARK, seg=10,
            top=STONE)
    # L'escalier monumental, face au lecteur.
    y0, run, n, w = -PR * 0.93, 2.5, 10, 1.7
    d = run / n
    for i in range(n):
        k.box(w, d + 0.02, PH * (n - i) / n + 0.5, STONE if i % 2 else "#f0d8a6", y=y0 - (i + 0.5) * d, z=-0.5, shade=(0.8, 1.06))
    for sx in (-1, 1):
        x0, x1 = sx * (w / 2), sx * (w / 2 + 0.26)
        side = lambda x: [(x, y0 + 0.2, -0.5), (x, y0 - run - 0.15, -0.5), (x, y0 - run - 0.15, 0.42), (x, y0 + 0.2, PH + 0.3)]
        k.add(loft_piece([side(x0), side(x1)]), STONE_DARK, top=STONE)
        k.box(0.4, 0.4, 0.75, STONE, x=sx * (w / 2 + 0.13), y=y0 - run - 0.1, z=-0.3)
        k.ball(0.17, GOLD, x=sx * (w / 2 + 0.13), y=y0 - run - 0.1, z=0.58)
    # L'enceinte, ouverte devant l'escalier.
    ring = [(math.cos(a) * PR * 0.95, math.sin(a) * PR * 0.95) for a in (math.radians(288 + 36 * i) for i in range(10))]
    rampart(k, ring, h=0.45, t=0.24, color=STONE, z=PH)
    for gx, gy in (ring[0], ring[-1]):
        turret(k, gx, gy, PH, 0.34, 1.15, GOLD, wall=STONE)
    for gx, gy in ring[1:-1]:
        k.cyl(0.26, 0.3, 0.85, STONE, seg=6, x=gx, y=gy, z=PH)
        k.cone(0.32, 0.36, TEAL, seg=6, x=gx, y=gy, z=PH + 0.85)


def palace(k):
    """Le palais : un grand bulbe turquoise, quatre tourelles dorées, deux minarets."""
    with k.at(0, 0.45, PH):
        k.box(3.1, 2.2, 1.05, WALL)
        k.box(3.22, 2.32, 0.12, GOLD, z=1.05)
        k.box(2.0, 1.5, 0.8, WALL, z=1.17)
        k.box(2.12, 1.62, 0.1, TEAL, z=1.97)
        k.cyl(0.86, 0.92, 0.5, WALL, seg=10, z=2.07)
        k.cyl(0.96, 0.96, 0.1, GOLD, seg=10, z=2.5)
        onion(k, 1.08, TEAL, z=2.58)
        # Portail et fenêtres.
        k.box(0.62, 0.1, 0.8, "#7a4a2a", y=-1.1)
        k.cyl(0.31, 0.31, 0.1, "#7a4a2a", seg=8, y=-1.05, z=0.8, rx=math.pi / 2)
        for wx in (-1.1, -0.65, 0.65, 1.1):
            k.box(0.16, 0.06, 0.36, "window", x=wx, y=-1.1, z=0.42, bucket="glow")
        for wx in (-0.55, 0, 0.55):
            k.box(0.16, 0.06, 0.3, "window", x=wx, y=-0.75, z=1.42, bucket="glow")
        # Tourelles d'angle et minarets.
        for sx in (-1, 1):
            turret(k, sx * 1.55, -1.1, 0, 0.36, 1.7, GOLD)
            turret(k, sx * 1.55, 1.1, 0, 0.34, 2.9, TEAL)
            # Petites coupoles sur les ailes.
            k.dome(0.36, GOLD, seg=8, rings=3, x=sx * 1.0, y=-0.55, z=1.17)


def clock_tower(k, x, y, s=1.0, rz=0.0):
    """La tour de l'horloge : un fût carré, un cadran blanc, un toit en pointe."""
    with k.at(x, y, s=s, rz=rz):
        k.box(1.25, 1.25, 0.6, STONE_DARK, z=-0.4)
        k.lathe([(0.74, 0.2), (0.6, 2.9)], STONE, seg=4, rz=math.pi / 4, top="#f0d8a6")
        k.box(1.2, 1.2, 0.12, STONE_DARK, z=2.85)
        k.box(1.08, 1.08, 1.05, WALL, z=2.97)
        k.box(1.24, 1.24, 0.12, GOLD, z=4.02)
        k.lathe([(0.82, 4.14), (0, 5.2)], TEAL, seg=4, rz=math.pi / 4, shade=(0.84, 1.1))
        k.ball(0.11, GOLD, z=5.24)
        # Cadrans, devant et sur le côté droit.
        for a in (0.0, math.pi / 2):
            with k.at(rz=a):
                k.cyl(0.4, 0.4, 0.07, STONE_DARK, seg=12, y=-0.53, z=3.5, rx=math.pi / 2)
                k.cyl(0.33, 0.33, 0.06, "snow", seg=12, y=-0.57, z=3.5, rx=math.pi / 2, shade=(1, 1))
                k.box(0.05, 0.04, 0.26, "roofDark", y=-0.64, z=3.5)
                k.box(0.05, 0.04, 0.2, "roofDark", y=-0.64, z=3.5, ry=1.9)
        k.box(0.26, 0.06, 0.46, "#7a4a2a", y=-0.72, z=0.2)
        k.box(0.14, 0.06, 0.3, "window", y=-0.66, z=1.7, bucket="glow")


def casbah(k, x, y, w=1.0, d=0.9, h=0.7, rz=0.0, s=1.0, wall="#ecd3a0", upper=False, dome=None, awning=None):
    """Maison de terre à toit plat."""
    with k.at(x, y, rz=rz, s=s):
        k.box(w, d, h + 0.4, wall, z=-0.4)
        k.box(w + 0.1, d + 0.1, 0.1, STONE_DARK, z=h, shade=(0.95, 1.05))
        k.box(0.2, 0.05, 0.36, "#7a4a2a", x=-w * 0.2, y=-d / 2)
        k.box(0.16, 0.05, 0.18, "window", x=w * 0.22, y=-d / 2, z=h * 0.5, bucket="glow")
        if upper:
            k.box(w * 0.56, d * 0.62, h * 0.75, wall, x=w * 0.18, y=d * 0.14, z=h + 0.1)
            k.box(w * 0.56 + 0.08, d * 0.62 + 0.08, 0.08, STONE_DARK, x=w * 0.18, y=d * 0.14, z=h * 1.75 + 0.1)
        if dome:
            k.dome(min(w, d) * 0.3, dome, seg=8, rings=3, x=-w * 0.16, y=d * 0.05, z=h + 0.1)
        if awning:
            k.box(0.5, 0.34, 0.05, awning, x=w * 0.1, y=-d / 2 - 0.14, z=h * 0.72, rx=0.4, shade=(0.95, 1.05))
    k.reserve(x, y, max(w, d) * s * 0.75)


def oasis(k, x, y):
    """L'oasis : un bassin turquoise bordé d'herbe, les palmiers rangés derrière pour ne pas le cacher."""
    patch(k, x, y, 1.75, "#8fcf78", squash=0.8, seg=10, lift=0.05)
    patch(k, x, y - 0.1, 1.25, "#35b3dc", squash=0.72, seg=10, lift=0.1)
    for a, d, s in ((0.15, 1.75, 0.9), (0.85, 1.65, 1.1), (1.55, 1.6, 1.25), (2.3, 1.65, 1.05), (3.0, 1.8, 0.9)):
        palm(k, x + math.cos(a) * d, y + math.sin(a) * d * 0.8, s=s, rz=a, lean=0.45, leaf="#4fb060")
    for a in (0.5, 1.2, 1.95, 2.65, 3.6, 5.8):
        bush(k, x + math.cos(a) * 1.5, y + math.sin(a) * 1.2, s=0.8, leaf="leaf")
    for a in (4.2, 5.2):
        rock(k, x + math.cos(a) * 1.55, y + math.sin(a) * 1.2, s=0.5, color=STONE)
    k.reserve(x, y, 2.2)


def build(k):
    k.ground(6.9, 0.85, "sand", shore="#f3e2b4", cliff="#cf8c4a", strata="#a8612f", coves=[(1.0, 0.5), (-2.3, 0.45)],
             hills=[(-4.9, 0.6, 0.5, 1.3), (4.9, 1.4, 0.55, 1.4), (0.2, -5.4, 0.3, 1.2)], patch="sandDeep", hill_color="#f4e3b2",
             phase=(0.6, 1.7, 3.9), rough=0.12)

    # Le plateau et le palais.
    with k.at(PX, PY):
        plateau(k)
        palace(k)
    k.reserve(PX, PY, PR * 1.2)
    k.reserve(PX, PY - PR - 1.3, 1.5)

    # La tour de l'horloge et l'oasis, de part et d'autre de l'escalier.
    clock_tower(k, -3.7, -2.3, s=0.95, rz=0.25)
    k.reserve(-3.7, -2.3, 1.1)
    oasis(k, 3.7, -2.6)

    # La ville basse : maisons de terre à toit plat.
    casbah(k, -1.9, -3.3, rz=0.15, s=1.2, upper=True, awning="roofRed")
    casbah(k, -2.2, -5.0, rz=0.3, s=1.1, wall="#e3c18c", dome=TEAL)
    casbah(k, -0.3, -5.3, rz=0.05, s=1.15, wall="#f2ddb0", awning=TEAL)
    casbah(k, 1.5, -4.9, rz=-0.2, s=1.2, upper=True, wall="#e8cc98", awning="roofOrange")
    casbah(k, 1.75, -3.1, rz=-0.1, s=1.05, wall="#f2ddb0", dome=GOLD)
    casbah(k, -5.2, -1.2, rz=0.5, s=1.0, awning="roofOrange")
    casbah(k, -4.4, 1.9, rz=0.7, s=1.1, wall="#e3c18c", upper=True)
    casbah(k, 4.4, 0.4, rz=-0.6, s=1.1, awning="roofRed", dome=TEAL)

    # Pitons de roche orangée, au fond et sur les flancs.
    for x, y, r, h, lean in ((-3.6, 4.3, 1.0, 4.4, 0.08), (-2.2, 5.3, 0.7, 2.9, -0.1), (3.5, 4.4, 1.1, 5.0, -0.06),
                             (4.9, 3.2, 0.75, 3.0, 0.12), (1.6, 5.6, 0.7, 2.6, 0.1), (-5.3, 2.9, 0.7, 2.4, -0.12),
                             (5.6, -0.9, 0.55, 1.7, 0.1), (-5.6, -3.2, 0.5, 1.5, -0.1)):
        k.massif([(r * 1.15, -0.4), (r, h * 0.2), (r * 0.72, h * 0.55), (r * 0.5, h * 0.82), (r * 0.2, h * 0.96), (0, h)], ORANGE_DARK,
                 seg=7, rough=0.16, x=x, y=y, ry=lean, top=ORANGE)
        k.reserve(x, y, r * 1.2)

    # Palmiers, rochers, dunes.
    k.scatter(6, 3.2, 6.4, 1.1, lambda x, y, i: palm(k, x, y, s=k.rand(0.8, 1.05), leaf="#4fb060"), sector=(1.5, 4.9))
    palm(k, -3.6, -4.6, s=0.9, rz=2.6, leaf="#4fb060")
    k.scatter(7, 2.5, 6.4, 0.9, lambda x, y, i: rock(k, x, y, s=k.rand(0.5, 0.9), color=ORANGE))
    k.scatter(5, 2.5, 6.2, 1.2, lambda x, y, i: k.blob(k.rand(0.5, 0.8), "#f0dcaa", detail=1, rough=0.2, squash=(1.5, 1.0, 0.32),
                                                       x=x, y=y, z=0.02, rz=k.rand(0, TAU)))
    for a in (2.0, 2.9, 3.4, 4.6, 5.5, 0.0):
        x, y = k.point(a, 1.04)
        crag(k, x, y, r=k.rand(0.4, 0.6), h=k.rand(0.9, 1.6), color=ORANGE_DARK, top=ORANGE, ground=False, z=-0.1)
