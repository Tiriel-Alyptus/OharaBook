"""Archipel Sabaody : des mangroves géantes au tronc rayé dont les racines portent des îlots d'herbe reliés par des ponts, un parc d'attractions et sa grande roue, des bulles de savon qui montent partout."""

import math

from lib import TAU, loft_piece
from motifs import flowers

CREAM = "#ece4a2"
STRIPE = "#3fa862"
ROOT = "#b9c98a"
GRASS = "#4fba5e"
LEAF = "#2f9353"
LEAF_DEEP = "#237a4c"
LEAF_LIGHT = "#86d66c"
PZ = 0.68  # dessus des îlots

CAMERA = {"zoom": 1.12, "look": 4.4}


def islet(k, x, y, r):
    """Îlot : un plateau d'herbe porté par les racines."""
    k.massif([(r * 1.03, -0.25), (r, 0.34), (r * 0.9, 0.62), (0, 0.74)], ROOT, seg=12, rough=0.07, twist=0.0, x=x, y=y, cap=(GRASS, 0.85))


def mangrove(k, x, y, r, h, canopy, roots, stripes=8, crown=5, simple=False, leaf=LEAF, deep=LEAF_DEEP, light=LEAF_LIGHT):
    """Mangrove géante : tronc rayé vert et crème, racines (angle, portée) qui plongent, ramure large et plate."""
    with k.at(x, y, z=PZ):
        if simple:
            profile = [(r * 1.5, -0.4), (r, h * 0.25), (r * 0.95, h * 0.8), (r * 2.0, h)]
        else:
            profile = [(r * 1.75, -0.4), (r * 1.15, h * 0.12), (r * 0.92, h * 0.5), (r * 1.05, h * 0.84), (r * 2.2, h)]
        for i in range(stripes):
            a0, a1 = i / stripes * TAU, (i + 1) / stripes * TAU
            sections = [[(0, 0, z), (math.cos(a0) * rr, math.sin(a0) * rr, z), (math.cos(a1) * rr, math.sin(a1) * rr, z)] for rr, z in profile]
            k.add(loft_piece(sections), STRIPE if i % 2 else CREAM, shade=(0.8, 1.08), jitter=0.02)
        for i, (a, reach) in enumerate(roots):
            ca, sa = math.cos(a), math.sin(a)
            z0 = h * 0.21 + k.rand(-0.2, 0.3)
            d1, d2, d3 = r + reach * 0.34, r + reach * 0.76, r + reach
            pts = [(ca * r * 0.4, sa * r * 0.4, z0 + 0.4), (ca * d1, sa * d1, z0 + 0.15), (ca * d2, sa * d2, z0 * 0.5), (ca * d3, sa * d3, -PZ - 0.5)]
            k.tube(pts, [r * 0.5, r * 0.44, r * 0.34, r * 0.22], CREAM if i % 2 else STRIPE, seg=5, shade=(0.8, 1.08))
        k.blob(canopy, leaf, detail=2, rough=0.2, squash=(1, 1, 0.26), freq=1.5, z=h + canopy * 0.1, top=light)
        for i in range(crown):
            a = i / crown * TAU + k.rand(0, 0.8)
            d = canopy * 0.64
            k.blob(canopy * 0.5, deep if i % 2 else leaf, detail=2, rough=0.25, squash=(1, 1, 0.4), x=math.cos(a) * d, y=math.sin(a) * d,
                   z=h + canopy * 0.02 + k.rand(-0.25, 0.25), top=light)


def shop(k, x, y, roof, s=1.0, rz=0.0, tall=False, wall="wall"):
    """Échoppe au toit rond."""
    with k.at(x, y, z=PZ - 0.02, rz=rz, s=s):
        h = 0.8 if tall else 0.5
        k.cyl(0.46, 0.5, h + 0.1, wall, seg=8, z=-0.1)
        k.dome(0.62, roof, seg=8, rings=2, squash=0.8, z=h, shade=(0.86, 1.1))
        k.cone(0.08, 0.2, "gold", seg=4, z=h + 0.46)
        k.box(0.2, 0.06, 0.34, "woodDark", y=-0.47)
        k.box(0.16, 0.06, 0.16, "window", x=0.27, y=-0.4, z=0.22, rz=0.6, bucket="glow")
        k.box(0.5, 0.22, 0.05, roof, y=-0.58, z=0.38, rx=0.35)


def ferris(k, x, y, radius=1.7, rz=0.0):
    """Grande roue : jante double, rayons, nacelles de toutes les couleurs."""
    hub = radius + 0.55
    cabins = ("roofRed", "gold", "roofBlue", "#f48fb6", "roofTeal", "roofOrange", "#b58be0", "#8fd66a")
    with k.at(x, y, z=PZ, rz=rz):
        for sy in (-0.2, 0.2):
            k.torus(radius, 0.07, "#fff6e6", seg=16, tube_seg=4, y=sy, z=hub, rx=math.pi / 2, shade=(0.95, 1.05))
            for sx in (-1, 1):
                k.tube([(sx * radius * 0.62, sy * 1.6, -0.1), (0, sy, hub)], 0.08, "#f48fb6", seg=4)
        k.cyl(0.2, 0.2, 0.6, "roofRed", seg=8, y=0.3, z=hub, rx=math.pi / 2)
        for i in range(8):
            a = i / 8 * TAU + 0.2
            with k.at(0, 0, hub, ry=a):
                k.box(0.06, 0.3, radius, "#fff6e6", shade=(1, 1))
            cx, cz = math.sin(a) * radius, hub + math.cos(a) * radius
            k.box(0.36, 0.32, 0.3, cabins[i], x=cx, z=cz - 0.38, shade=(0.9, 1.08))
            k.cone(0.28, 0.16, "wall", seg=4, x=cx, z=cz - 0.08, rz=math.pi / 4)


def tent(k, x, y, s=1.0):
    """Chapiteau du parc."""
    with k.at(x, y, z=PZ - 0.02, s=s):
        k.cyl(0.7, 0.7, 0.5, "wallPink", seg=10, z=-0.05)
        k.cone(0.95, 0.75, "roofRed", seg=10, z=0.45, top="wall", shade=(0.9, 1.1))
        k.cone(0.09, 0.22, "gold", seg=4, z=1.18)
        k.box(0.26, 0.06, 0.36, "woodDark", y=-0.69)


def bridge(k, c0, c1, w=0.5, rise=0.3, steps=4, inset=0.32):
    """Pont de bois en dos d'âne entre deux îlots (x, y, rayon)."""
    dist = math.hypot(c1[0] - c0[0], c1[1] - c0[1])
    ux, uy = (c1[0] - c0[0]) / dist, (c1[1] - c0[1]) / dist
    x0, y0 = c0[0] + ux * (c0[2] - inset), c0[1] + uy * (c0[2] - inset)
    x1, y1 = c1[0] - ux * (c1[2] - inset), c1[1] - uy * (c1[2] - inset)
    nx, ny = -uy * w / 2, ux * w / 2
    sections, rails = [], ([], [])
    for i in range(steps + 1):
        t = i / steps
        cx, cy, cz = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, PZ + 0.02 + rise * 4 * t * (1 - t)
        sections.append([(cx - nx, cy - ny, cz), (cx + nx, cy + ny, cz), (cx + nx, cy + ny, cz - 0.14), (cx - nx, cy - ny, cz - 0.14)])
        rails[0].append((cx - nx, cy - ny, cz + 0.2))
        rails[1].append((cx + nx, cy + ny, cz + 0.2))
    k.add(loft_piece(sections), "wood", ground=False, shade=(0.95, 1.08))
    for rail in rails:
        k.tube([(rail[0][0], rail[0][1], PZ - 0.1)] + rail + [(rail[-1][0], rail[-1][1], PZ - 0.1)], 0.035, "woodDark", seg=3)


def build(k):
    k.footprint(7.2)

    # Les îlots : trois bosquets au fond, le parc et le quartier des échoppes devant.
    grove_a, grove_b, grove_c = (0.2, 2.4, 2.9), (-4.9, 0.7, 2.3), (5.2, 0.4, 2.3)
    park, market = (1.9, -3.7, 2.7), (-3.2, -3.6, 2.2)
    for x, y, r in (grove_a, grove_b, grove_c, park, market, (-2.6, 5.7, 1.3), (3.2, 5.9, 1.3)):
        islet(k, x, y, r)

    # Les mangroves : la plus grande au centre, ses voisines sur les côtés et au fond.
    mangrove(k, -2.6, 5.7, 0.6, 8.2, 3.0, ((-2.6, 1.2), (-0.4, 1.2)), crown=3, simple=True, leaf="#237a4c", deep="#1c6a45", light="#58b862")
    mangrove(k, 3.2, 5.9, 0.6, 7.7, 3.0, ((-2.8, 1.2), (-0.5, 1.2)), crown=3, simple=True, leaf="#237a4c", deep="#1c6a45", light="#58b862")
    mangrove(k, 0.2, 3.0, 0.95, 9.0, 4.2, ((-2.75, 2.5), (-1.95, 0.8), (-1.2, 0.8), (-0.4, 2.5), (0.6, 2.4), (1.57, 2.0), (2.5, 2.4)))
    mangrove(k, -5.1, 1.2, 0.72, 6.8, 3.2, ((-2.9, 1.7), (-1.9, 0.7), (-0.9, 1.6), (0.3, 1.8), (1.5, 1.6), (2.4, 1.6)), crown=4, leaf="#2a9068", deep="#1f7a5c", light="#72d08a")
    mangrove(k, 5.4, 0.9, 0.74, 7.3, 3.3, ((-2.3, 1.6), (-1.3, 0.7), (-0.2, 1.7), (0.8, 1.6), (1.7, 1.6), (2.9, 1.8)), crown=4, leaf="#4a9c40", deep="#35863e", light="#a6de62")

    # Le parc d'attractions.
    ferris(k, 2.3, -3.0, radius=1.8, rz=-0.1)
    tent(k, 0.5, -4.6)
    shop(k, 3.7, -4.7, "#f48fb6", s=0.9, rz=0.4)
    k.box(0.55, 0.32, 0.3, "roofBlue", x=2.1, y=-5.5, z=PZ)
    k.box(0.65, 0.4, 0.07, "gold", x=2.1, y=-5.5, z=PZ + 0.3)

    # Les échoppes aux toits ronds.
    shop(k, -4.1, -3.0, "roofRed", s=1.15, rz=-0.3, tall=True)
    shop(k, -2.6, -2.7, "roofTeal", rz=0.2)
    shop(k, -3.8, -4.5, "roofOrange", rz=-0.2)
    shop(k, -2.3, -4.3, "gold", s=0.95, rz=0.3, wall="wallPink")
    shop(k, 0.2, 0.5, "roofBlue", s=1.2, tall=True)
    shop(k, -1.4, 0.9, "#f48fb6", rz=-0.4)
    shop(k, 1.8, 0.8, "roofOrange", rz=0.4)
    shop(k, -4.5, -0.8, "roofRed", rz=-0.1)
    shop(k, -3.3, 0.1, "gold", s=0.85, rz=0.3)
    shop(k, 4.7, -1.1, "roofTeal", s=1.1, rz=0.1, tall=True)
    shop(k, 3.6, 0.0, "#b58be0", s=0.85, rz=-0.3)

    # Les ponts.
    for c0, c1 in ((market, park), (market, grove_b), (park, grove_c), (park, grove_a), (grove_a, grove_b), (grove_a, grove_c)):
        bridge(k, c0, c1)

    # Buissons et fleurs sur les îlots.
    for x, y in ((-0.7, 0.2), (2.4, 2.0), (-6.2, -0.2), (6.4, -0.4), (0.4, -2.2), (3.9, -3.0), (-4.6, -4.0), (-1.7, -3.4), (-1.9, 2.2)):
        k.blob(0.32, LEAF, detail=1, rough=0.3, squash=(1.15, 1.15, 0.7), x=x, y=y, z=PZ + 0.12)
    for x, y in ((1.0, 0.1), (-3.1, -3.6), (1.2, -5.3)):
        with k.at(x, y, z=PZ):
            flowers(k, 0, 0, r=0.4, n=4)

    # Les bulles de savon : grosses et petites, du ras de l'eau jusqu'aux ramures.
    tints = ("#c9f3ff", "#ffd3ea", "#d9ffd4", "#fff4c4")
    bubbles = ((-2.0, -0.6, 3.2, 0.8), (0.4, -0.9, 8.4, 0.5), (-3.5, -2.0, 2.6, 0.5), (5.9, -3.0, 4.6, 0.6), (-0.4, -1.8, 1.4, 0.5),
               (-6.2, -1.0, 3.0, 0.5), (6.3, -1.4, 2.6, 0.55), (-1.0, -5.0, 1.6, 0.42), (4.6, -4.4, 2.2, 0.45), (-5.0, -4.6, 1.5, 0.36),
               (2.8, 0.6, 6.2, 0.6), (-2.9, 1.0, 5.4, 0.55), (-3.2, -2.6, 7.4, 0.6), (-0.6, 0.2, 6.6, 0.42), (5.6, 2.6, 4.6, 0.4),
               (-6.4, 2.4, 4.2, 0.36), (-2.4, -2.6, 4.6, 0.36), (3.2, -5.2, 4.4, 0.32), (-4.4, -1.4, 4.8, 0.3), (2.8, -3.2, 8.0, 0.45))
    for i, (x, y, z, r) in enumerate(bubbles):
        k.ball(r, tints[i % 4], detail=2, x=x, y=y, z=z, bucket="glass")
