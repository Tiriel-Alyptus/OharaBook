"""Village de Cocoyashi : des vergers de mandariniers, quelques maisons et des rizières, et sur la rive un domaine clos autour d'une haute tour à étages."""

import math

from lib import TAU
from motifs import boat, bush, crates, dock, flowers, house, palm, patch, path, rampart, rock, tree, well

COVE = 0.85  # le domaine, face à la mer
PORT = 4.9  # le ponton du village
CAMERA = {"zoom": 1.02, "look": 1.7}

CREAM = "#f4e6c8"
RED = "#d23a30"
ROOF = "#3d62ad"
ROOF_EDGE = "#2b4582"
STONE = "#d9cdb4"
STONE_DARK = "#a99b84"
ORANGE = "#ff9a2a"
GROVE = "#2f7f45"

DECK = 1.3  # dalle du domaine
WATER = 0.88  # niveau du bassin


def tangerine(k, x, y, s=1.0):
    """Mandarinier : boule vert sombre piquée de fruits orange."""
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        k.cyl(0.08, 0.12, 0.6, "woodDark", seg=5, z=-0.15)
        k.blob(0.56, GROVE, detail=2, rough=0.18, squash=(1, 1, 0.86), z=0.82, top="#48a052")
        for i in range(7):
            a = i / 7 * TAU + k.rand(0, 0.6)
            e = k.rand(-0.15, 1.0)
            r = 0.55
            k.lathe([(0, -0.14), (0.14, 0), (0, 0.14)], ORANGE, seg=4, x=math.cos(a) * math.cos(e) * r, y=math.sin(a) * math.cos(e) * r,
                    z=0.82 + math.sin(e) * r * 0.86, rz=a, shade=(1, 1.12), jitter=0.0)


def grove(k, cx, cy, radius, step=1.1, rz=0.35):
    """Verger : des rangs réguliers autour de (cx, cy)."""
    n = int(radius / step) + 1
    for j in range(-n, n + 1):
        for i in range(-n, n + 1):
            lx, ly = i * step + (0.5 * step if j % 2 else 0.0), j * step * 0.9
            if math.hypot(lx, ly) > radius:
                continue
            x = cx + lx * math.cos(rz) - ly * math.sin(rz)
            y = cy + lx * math.sin(rz) + ly * math.cos(rz)
            if k.inside(x, y, 0.06) and k.free(x, y, 0.42):
                tangerine(k, x, y, s=k.rand(0.9, 1.12))
                k.reserve(x, y, 0.42)


def park_tower(k, tiers=5):
    """La tour du domaine : étages en retrait, colonnes rouges, toits bleus débordants."""
    w, d = 2.1, 1.7
    k.box(w + 0.6, d + 0.6, 0.2, STONE_DARK)
    z = 0.2
    for i in range(tiers):
        f = 1 - 0.14 * i
        tw, td = w * f, d * f
        th = 1.05 if i == 0 else 0.8
        last = i == tiers - 1
        k.box(tw, td, th, CREAM, z=z, shade=(0.88, 1.04))
        for cx, cy in ((-tw / 2, -td / 2), (tw / 2, -td / 2), (-tw / 2, td / 2), (tw / 2, td / 2), (-tw / 6, -td / 2), (tw / 6, -td / 2)):
            k.box(0.15, 0.15, th, RED, x=cx, y=cy, z=z, shade=(0.9, 1.05))
        k.box(tw + 0.14, td + 0.14, 0.1, RED, z=z + th - 0.1, shade=(1, 1))
        if i == 0:
            k.box(tw / 3 - 0.2, 0.08, 0.72, "woodDark", y=-td / 2, z=z)
        else:
            k.box(tw / 3 - 0.24, 0.06, 0.34, "window", y=-td / 2, z=z + th * 0.3, bucket="glow")
        for sx in (-1, 1):
            k.box(tw / 3 - 0.24, 0.06, 0.34, "window", x=sx * tw / 3, y=-td / 2, z=z + th * 0.3, bucket="glow")
            k.box(0.06, td * 0.36, 0.34, "window", x=sx * tw / 2, z=z + th * 0.3, bucket="glow")
        z += th
        k.box(tw + 0.8, td + 0.8, 0.07, ROOF_EDGE, z=z)
        k.hip(tw + 0.7, td + 0.7, 0.8 if last else 0.38, ROOF, ridge=tw * 0.55 if last else tw * 0.8, z=z + 0.07, shade=(0.84, 1.12))
        z += 0.07 + (0.8 if last else 0.22)
    tw = w * (1 - 0.14 * (tiers - 1))
    k.box(tw * 0.62, 0.1, 0.1, "gold", z=z - 0.06)
    for sx in (-1, 1):
        k.cone(0.09, 0.34, "gold", seg=4, x=sx * tw * 0.3, z=z - 0.02)


def park(k, x, y, rz):
    """Le domaine : un quai dallé, un bassin ouvert sur la mer, des murs, la tour au fond."""
    with k.at(x, y, rz=rz, ground=False):
        # Le quai : trois blocs autour du bassin.
        k.box(4.8, 2.0, DECK + 0.8, STONE, y=1.0, z=-0.8, shade=(0.8, 1.04))
        for sx in (-1, 1):
            k.box(1.2, 2.0, DECK + 0.8, STONE, x=sx * 1.8, y=-1.0, z=-0.8, shade=(0.8, 1.04))
        k.box(2.5, 2.04, WATER + 0.5, "water", y=-1.0, z=-0.5, shade=(0.8, 1.05), top="#7fd0ea")
        # Margelle et marches du bassin.
        k.box(2.4, 0.3, 0.14, STONE_DARK, y=-0.15, z=WATER + 0.02)
        for sx in (-1, 1):
            k.box(0.16, 2.0, 0.1, STONE_DARK, x=sx * 1.28, y=-1.0, z=DECK)
            # Piliers de l'entrée du bassin.
            k.box(0.34, 0.34, 1.25, RED, x=sx * 1.36, y=-1.86, z=DECK - 0.05)
            k.hip(0.56, 0.56, 0.22, ROOF, x=sx * 1.36, y=-1.86, z=DECK + 1.2)
        # Les murs, coiffés de tuiles.
        walls = [[(-1.5, -1.88), (-2.28, -1.88), (-2.28, 0.25)], [(-2.28, 1.15), (-2.28, 1.88), (2.28, 1.88), (2.28, -1.88), (1.5, -1.88)]]
        for line in walls:
            rampart(k, line, h=0.62, t=0.22, color=CREAM, crenels=False, z=DECK)
            rampart(k, line, h=0.08, t=0.32, color=ROOF, crenels=False, z=DECK + 0.6)
        # Le portail, côté village.
        for gy in (0.25, 1.15):
            k.box(0.3, 0.3, 1.1, RED, x=-2.28, y=gy, z=DECK - 0.05)
        k.box(0.5, 1.4, 0.1, ROOF_EDGE, x=-2.28, y=0.7, z=DECK + 1.05)
        k.gable(1.5, 0.6, 0.26, ROOF, x=-2.28, y=0.7, z=DECK + 1.15, rz=math.pi / 2)
        with k.at(0, 0, DECK):
            with k.at(0.0, 0.95):
                park_tower(k)
            palm(k, -1.85, -0.2, s=1.0, rz=2.6)
            palm(k, 1.85, -1.0, s=1.1, rz=0.4)
            palm(k, 1.95, 1.5, s=0.95, rz=1.0)
            # Transats au bord du bassin.
            for lx in (-1.75, 1.7):
                k.box(0.3, 0.62, 0.09, "roofOrange", x=lx, y=-0.35, z=0.06, rx=0.12)


def build(k):
    # Île allongée : le domaine devant à droite, la colline des vergers au fond à gauche.
    k.ground(7.2, 0.7, "grass", shore="sand", cliff="rockWarm", strata="dirt", coves=[(COVE, 0.5), (PORT, 0.34)],
             hills=[(-2.8, 3.3, 2.3, 2.7), (-1.2, 0.8, 0.4, 3.4)], patch="grassLight", hill_color="#55a862", rough=0.12,
             amp=(0.08, 0.04, 0.03), phase=(0.33, 2.74, 0.0))

    # Le domaine, sur la rive.
    cx, cy = k.point(COVE, 0.72)
    park(k, cx, cy, COVE)
    k.reserve(cx, cy, 3.3)

    # La maison du verger, en haut de la colline.
    house(k, -2.8, 3.2, roof="roofOrange", wall="wallWarm", s=1.1, rz=0.15)
    k.reserve(-2.8, 3.2, 1.0)

    # Le village, autour du puits.
    sx, sy = -1.2, -1.3
    patch(k, sx, sy, 0.9, "sandDeep", seg=9)
    well(k, sx, sy, s=0.9)
    k.reserve(sx, sy, 1.0)
    homes = [(0.5, -1.1, -0.25, 1.0, "roofRed", "wall"), (-2.9, -0.7, 0.4, 0.95, "roofBlue", "wallWarm"),
             (-1.0, 0.5, 0.1, 0.95, "#f09a45", "wall"), (-1.2, -3.4, 0.2, 0.95, "roofTeal", "wall"),
             (-4.6, 0.7, 0.7, 0.9, "roofRed", "wallWarm"), (1.4, 0.9, -0.25, 0.95, "roofOrange", "wall"),
             (0.4, 2.6, -0.1, 0.9, "roofBlue", "wallWarm"), (5.0, 1.6, -0.6, 0.85, "roofRed", "wall")]
    for i, (x, y, rz, s, roof, wall) in enumerate(homes):
        house(k, x, y, rz=rz, s=s, roof=roof, wall=wall, beams="wood" if i % 3 == 0 else None)
        k.reserve(x, y, 0.85)
    lanes = ([(sx, sy), (-0.2, -2.6), (0.5, -3.8), (1.4, -4.7)], [(sx, sy), (-2.1, -0.1), (-2.5, 1.1), (-2.7, 2.2)],
             [(sx, sy), (-2.2, -1.9), (-3.0, -2.1)])
    for lane in lanes:
        path(k, lane, step=0.5)
        for x, y in lane[1:]:
            k.reserve(x, y, 0.45)

    # Les rizières, devant à gauche.
    for j in range(2):
        for i in range(3):
            x, y = -4.35 + i * 1.0, -3.55 + j * 1.0
            patch(k, x, y, 0.62, ("#a8dc86", "#7ccfc6")[(i + j) % 2], seg=4, rz=math.pi / 4)
    k.reserve(-3.35, -3.05, 1.9)

    # Le ponton du village.
    px, py = k.point(PORT, 0.93)
    dock(k, px, py, length=2.2, rz=PORT, width=0.6)
    with k.at(px, py, rz=PORT, ground=False):
        boat(k, 0.8, -1.3, rz=-math.pi / 2 + 0.1)
    crates(k, *k.point(PORT + 0.25, 0.76), s=0.9)
    k.reserve(*k.point(PORT, 0.8), 1.2)

    # Les vergers.
    grove(k, -2.8, 3.3, 3.1)
    grove(k, 1.0, 4.7, 1.5, rz=-0.2)
    for x, y in ((-0.2, -0.3), (-3.6, 0.3), (0.2, 1.3), (2.6, 2.4), (1.6, -1.9)):
        if k.free(x, y, 0.4):
            tangerine(k, x, y)
            k.reserve(x, y, 0.45)

    # Arbres, palmiers, buissons.
    k.scatter(7, 3.0, 6.6, 1.0, lambda x, y, i: tree(k, x, y, s=k.rand(0.8, 1.1), leaf="leaf" if i % 2 else "#6bbf5a"))
    for a, t in ((PORT - 0.38, 0.8), (PORT + 0.27, 0.9), (COVE + 0.6, 0.86)):
        x, y = k.point(a, t)
        palm(k, x, y, s=k.rand(0.95, 1.15))
    k.scatter(7, 1.0, 6.4, 0.7, lambda x, y, i: bush(k, x, y, s=k.rand(0.7, 1.1)))
    k.scatter(3, 1.0, 6.0, 0.9, lambda x, y, i: flowers(k, x, y, r=0.4, n=5, colors=("#ffd98a", "#f2f7ff", "#ff9a2a")))
    for a in (1.9, 2.9, 3.6, 4.3, 5.7):
        x, y = k.point(a, 1.05)
        rock(k, x, y, s=k.rand(0.9, 1.4), color="rockWarm", ground=False, z=-0.1)
