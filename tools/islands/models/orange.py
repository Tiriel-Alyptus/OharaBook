"""Orange Town : une ville portuaire aux toits orangés, sa grand-rue qui monte du quai, et un grand chapiteau rayé sur la place."""

import math

from lib import TAU, Piece
from motifs import boat, bush, crates, dock, flowers, house, palm, patch, path, rock, tree

COVE = -0.32
CAMERA = {"zoom": 1.2, "look": 1.4}
RED = "#d8402f"
YELLOW = "#f7c843"
CREAM = "#f6ead2"


def wedge_piece(profile, a0, a1):
    """Quartier de solide de révolution, entre les angles a0 et a1 : un volume fermé par quartier, donc une teinte chacun."""
    verts, faces = [], []
    for r, z in profile:
        verts += [(math.cos(a0) * r, math.sin(a0) * r, z), (math.cos(a1) * r, math.sin(a1) * r, z), (0, 0, z)]
    n = len(profile)
    for i in range(n - 1):
        a, b, c = 3 * i, 3 * i + 1, 3 * i + 2
        faces += [(a, b, b + 3, a + 3), (c, a, a + 3, c + 3), (b, c, c + 3, b + 3)]
    faces += [(2, 1, 0), (3 * n - 1, 3 * n - 3, 3 * n - 2)]
    return Piece(verts, faces)


def pennant(k, x, y, z, color, h=0.9, rz=0.0):
    """Mât et fanion triangulaire."""
    with k.at(x, y, z=z, rz=rz):
        k.cyl(0.025, 0.03, h, "woodDark", seg=4)
        k.cone(0.14, 0.5, color, seg=4, s=(0.25, 1, 1), x=0.03, z=h - 0.16, ry=math.pi / 2, shade=(1, 1))


def big_top(k, x, y, r=2.0, n=16, s=1.0):
    """Le chapiteau : toile rayée rouge et jaune, pointe haute, fanions."""
    wall_h, top = 1.25, 4.5
    roof = [(r * 1.12, wall_h - 0.12), (r * 1.12, wall_h), (r * 0.62, wall_h + 0.95), (r * 0.26, wall_h + 2.0), (0.07, top)]
    with k.at(x, y, s=s):
        for i in range(n):
            a0, a1 = (i - 0.5) / n * TAU - math.pi / 2, (i + 0.5) / n * TAU - math.pi / 2
            k.add(wedge_piece([(r, -0.3), (r, wall_h)], a0, a1), CREAM if i % 2 else RED, shade=(0.86, 1.04), jitter=0.0)
            k.add(wedge_piece(roof, a0, a1), YELLOW if i % 2 else RED, shade=(0.84, 1.1), jitter=0.0)
        # Entrée : un pan sombre entre deux rideaux relevés.
        k.box(0.78, 0.2, 1.0, "#4a1d2a", y=-r * 0.985 + 0.02)
        for sx in (-1, 1):
            k.cone(0.3, 1.05, YELLOW, seg=4, s=(1, 0.3, 1), x=sx * 0.5, y=-r - 0.06, shade=(0.9, 1.05))
        # Pointe et fanions.
        k.ball(0.16, "gold", z=top - 0.02)
        pennant(k, 0, 0, top, RED, h=1.0)
        for i in range(4):
            a = i / 4 * TAU + 0.785
            px, py = math.cos(a) * r * 1.18, math.sin(a) * r * 1.18
            pennant(k, px, py, 0, YELLOW if i % 2 else "roofBlue", h=1.9, rz=a)
            k.tube([(px, py, 1.9), (px * 0.5, py * 0.5, 2.45), (0, 0, top - 0.25)], 0.022, CREAM, seg=3)


def shop(k, x, y, w=1.8, d=1.3, h=1.5, wall="wall", roof="roofOrange", awning=RED, rz=0.0, s=1.0, gable=True):
    """Boutique à étage : vitrine, auvent rayé, pignon sur rue."""
    with k.at(x, y, rz=rz, s=s):
        k.box(w, d, h + 0.4, wall, z=-0.4)
        if gable:
            # Pignon face à la rue : le faîtage part vers le fond.
            k.gable(d + 0.3, w + 0.3, 0.8, roof, z=h, rz=math.pi / 2, shade=(0.86, 1.1))
        else:
            k.box(w + 0.16, d + 0.16, 0.14, roof, z=h)
            k.box(w * 0.6, 0.12, 0.45, wall, y=-d / 2, z=h + 0.1)
        k.box(0.3, 0.06, 0.5, "woodDark", x=-w * 0.28, y=-d / 2)
        k.box(w * 0.42, 0.06, 0.36, "window", x=w * 0.16, y=-d / 2, z=0.14, bucket="glow")
        for wx in (-0.25, 0.25):
            k.box(0.2, 0.06, 0.24, "window", x=wx * w, y=-d / 2, z=h * 0.68, bucket="glow")
        strips = 5
        for i in range(strips):
            k.box(w / strips, 0.5, 0.06, awning if i % 2 == 0 else CREAM, x=(i - (strips - 1) / 2) * w / strips, y=-d / 2 - 0.2,
                  z=h * 0.44, rx=0.42, shade=(1, 1))
        k.box(0.16, 0.16, 0.5, "rockDark", x=w * 0.3, y=d * 0.2, z=h + 0.2)


def build(k):
    k.ground(6.6, 0.95, "grass", shore="sand", cliff="#b98a5a", strata="#8f6a48", coves=[(COVE, 0.62)],
             hills=[(3.6, 3.2, 0.7, 2.0), (-4.0, 2.6, 0.6, 1.8)], patch="grassLight", phase=(2.2, 0.6, 5.0))

    # La place et son chapiteau.
    tx, ty = 0.4, 1.7
    patch(k, tx, ty - 0.6, 3.6, "#e3cfa3", seg=12)
    big_top(k, tx, ty, s=1.3)
    k.reserve(tx, ty - 0.3, 3.4)
    # Fontaine, devant l'entrée.
    with k.at(tx - 0.2, ty - 3.3):
        k.cyl(0.5, 0.55, 0.28, "rock", seg=8, z=-0.05)
        k.cyl(0.4, 0.4, 0.06, "water", seg=8, z=0.2)
        k.cyl(0.08, 0.1, 0.6, "rock", seg=6, z=0.1)
        k.cyl(0.22, 0.1, 0.1, "rock", seg=6, z=0.62)
        k.ball(0.09, "water", z=0.72)

    # La grand-rue, du quai à la place.
    px, py = k.point(COVE, 0.93)
    qx, qy = k.point(COVE, 0.72)
    street = [(qx, qy), (-0.9, -2.9), (-0.2, -1.6), (tx - 0.2, ty - 2.2)]
    path(k, street, width=0.95, color="#e3cfa3", step=0.4)
    for sx, sy in street:
        k.reserve(sx, sy, 0.7)
    k.reserve(-1.2, -3.6, 0.6)
    k.reserve(-0.55, -2.25, 0.6)

    # Les grandes boutiques, au bord de la place.
    shop(k, -3.9, 0.3, w=2.0, d=1.4, h=1.6, wall="wallWarm", roof="#e06f35", awning="roofTeal", rz=0.7)
    shop(k, 3.75, -0.5, w=1.9, d=1.3, h=1.45, wall="wallPink", roof="roofOrange", awning=RED, rz=-0.7, gable=False)
    shop(k, -2.7, -2.4, w=1.6, d=1.2, h=1.3, wall="wall", roof="#f09a45", awning="roofBlue", rz=0.3, s=0.95)
    for x, y, r in ((-3.9, 0.3, 1.4), (3.75, -0.5, 1.3), (-2.7, -2.4, 1.2)):
        k.reserve(x, y, r)
    crates(k, -2.5, -0.8, s=0.9, n=2)

    # Les maisons, le long de la rue.
    roofs = ("roofOrange", "#f09a45", "#e06f35", "#ee8a2e", "roofRed")
    homes = [(1.0, -3.9, -0.15, 0.95), (1.9, -2.4, -0.3, 1.0), (3.3, -2.9, -0.45, 0.9), (-3.5, -4.0, 0.35, 0.85),
             (-4.8, -1.6, 0.6, 0.9), (5.2, 1.9, -0.8, 0.85), (-4.9, 2.3, 0.8, 0.85), (-2.8, 4.1, 0.3, 0.9), (3.4, 4.2, -0.3, 0.9),
             (2.9, -4.4, -0.3, 0.85)]
    for i, (x, y, rz, s) in enumerate(homes):
        house(k, x, y, rz=rz, s=s, roof=roofs[i % len(roofs)], wall=("wall", "wallWarm", CREAM)[i % 3], beams="wood" if i % 4 == 1 else None)
        k.reserve(x, y, 0.85 * s)

    # Le quai.
    dock(k, px, py, length=2.6, rz=COVE, width=0.7)
    with k.at(px, py, rz=COVE, ground=False):
        boat(k, 0.85, -1.6, rz=-math.pi / 2 + 0.1, sail=CREAM)
        boat(k, -1.0, -0.9, rz=math.pi / 2 - 0.3, s=0.8, mast=False, hull="#c9773a")
    crates(k, *k.point(COVE + 0.2, 0.83), s=0.9)
    k.reserve(*k.point(COVE, 0.85), 1.2)

    # Palmiers sur la grève, arbres ronds en ville.
    for a, t in ((COVE - 0.42, 0.8), (COVE + 0.62, 0.86), (COVE - 0.62, 0.86)):
        x, y = k.point(a, t)
        palm(k, x, y, s=k.rand(0.95, 1.15))
        k.reserve(x, y, 0.5)
    k.scatter(7, 3.4, 6.3, 0.85, lambda x, y, i: tree(k, x, y, s=k.rand(0.9, 1.25), leaf="leafDark" if i % 3 else "leaf"),
              sector=(1.9, 4.4))
    k.scatter(12, 2.8, 6.3, 0.9, lambda x, y, i: tree(k, x, y, s=k.rand(0.8, 1.15), leaf="leaf" if i % 3 else "#6bbf5a"))
    k.scatter(4, 3.5, 6.2, 1.0, lambda x, y, i: palm(k, x, y, s=k.rand(0.85, 1.05)))
    k.scatter(7, 1.5, 6.2, 0.7, lambda x, y, i: bush(k, x, y, s=k.rand(0.7, 1.1)))
    k.scatter(4, 2.0, 6.0, 0.9, lambda x, y, i: flowers(k, x, y, r=0.4, colors=("#ffd98a", "#f2f7ff", "#f08a5a")))
    for a in (1.6, 2.6, 3.6, 4.6):
        x, y = k.point(a, 1.05)
        rock(k, x, y, s=k.rand(0.9, 1.4), color="rockWarm", ground=False, z=-0.1)
