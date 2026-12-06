"""Ohara : l'île des savants — l'Arbre de la Connaissance, colosse trapu qui abrite la grande bibliothèque, veille sur un bourg blanc aux toits verts et bleus, ses prés et son petit port."""

import math

from lib import TAU, arc, lathe_piece, loft_piece
from motifs import boat, bush, crates, dock, fence, flowers, hall, house, patch, path, rock, tree

BARK = "#a2683c"
BARK_LIGHT = "#d9a468"
BARK_DARK = "#7a4a2b"
LEAF = "#2f8a4a"
LEAF_ALT = "#3d9c52"
LEAF_TOP = "#8fd462"
WHITE = "#f7f3e8"
STONE = "#d8d0bd"
ROOF_GREEN = "#2f7d58"
ROOF_SKY = "#5a86c8"

# Pied de l'arbre, et centre de sa couronne (un peu en retrait, pour dégager la façade du fût).
TX, TY = 0.0, 1.6
CX, CY = 0.0, 2.4
COVE = 0.9

# Fût : profil (rayon, z), creusé de six contreforts ; un creux regarde le lecteur, c'est là qu'est la porte.
PROFILE = [(3.3, -0.7), (2.75, 0.2), (2.3, 1.1), (2.1, 2.3), (2.0, 3.8), (2.05, 5.0), (2.4, 6.0), (3.0, 6.8)]
TRUNK_H = PROFILE[-1][1]
LOBES = 6
LOBE_A0 = -2 * math.pi / 3

CAMERA = {"zoom": 1.1, "look": 4.6}


def lobe(z, ang):
    t = min(1.0, max(0.0, z / TRUNK_H))
    return 1 + (0.24 * (1 - t) ** 2.2 + 0.035) * math.cos(LOBES * (ang - LOBE_A0))


def trunk_r(z, ang):
    """Rayon du fût à la hauteur z, dans la direction ang."""
    r = PROFILE[-1][0]
    for (r0, z0), (r1, z1) in zip(PROFILE, PROFILE[1:]):
        if z <= z1:
            r = r0 + (r1 - r0) * max(0.0, (z - z0) / (z1 - z0))
            break
    return r * lobe(z, ang)


def trunk_piece(seg=24):
    piece = lathe_piece(PROFILE, seg)
    for v in piece.verts:
        if math.hypot(v.x, v.y) < 1e-6:
            continue
        f = lobe(v.z, math.atan2(v.y, v.x))
        v.x *= f
        v.y *= f
    return piece


def arch_piece(w, h, d, steps=5):
    """Baie en plein cintre : largeur w, hauteur h, épaisseur d (le long de y)."""
    r = w / 2
    pts = [(-r, 0), (r, 0)] + [(math.cos(i / steps * math.pi) * r, h - r + math.sin(i / steps * math.pi) * r) for i in range(steps + 1)]
    return loft_piece([[(x, -d / 2, z) for x, z in pts], [(x, d / 2, z) for x, z in pts]])


def on_trunk(k, deg, z, sink=0.0):
    """Repère posé sur l'écorce, à `deg` degrés de la façade (positif vers la droite) ; -y pointe vers l'extérieur."""
    ang = -math.pi / 2 + math.radians(deg)
    r = trunk_r(z, ang) - sink
    return k.at(math.cos(ang) * r, math.sin(ang) * r, z, rz=ang + math.pi / 2)


def window(k, deg, z):
    """Petite fenêtre éclairée, dans son cadre blanc."""
    with on_trunk(k, deg, z, sink=0.1):
        k.add(arch_piece(0.42, 0.58, 0.3, steps=3), WHITE, shade=(0.95, 1.05), jitter=0.0)
        k.add(arch_piece(0.26, 0.42, 0.3, steps=3), "window", y=-0.05, z=0.07, bucket="glow")


def balcony(k, deg, z):
    """Balcon rond accroché au fût : console, plancher, garde-corps et porte-fenêtre."""
    with on_trunk(k, deg, z, sink=0.12):
        k.lathe([(0.12, -0.5), (0.66, -0.02), (0.72, 0.0), (0.72, 0.12)], STONE, seg=10, top=WHITE)
        k.torus(0.64, 0.04, WHITE, seg=10, tube_seg=4, z=0.44, shade=(1, 1))
        for i in range(6):
            a = math.pi + (i + 0.5) / 6 * math.pi
            k.box(0.06, 0.06, 0.34, WHITE, x=math.cos(a) * 0.64, y=math.sin(a) * 0.64, z=0.1)
        k.add(arch_piece(0.5, 0.82, 0.3, steps=3), WHITE, y=0.02, z=0.1, shade=(0.95, 1.05), jitter=0.0)
        k.add(arch_piece(0.34, 0.66, 0.3, steps=3), "window", y=-0.03, z=0.12, bucket="glow")


def knowledge_tree(k):
    """L'Arbre de la Connaissance : fût énorme percé de fenêtres, grande porte, balcons, une seule couronne dense."""
    base = k.height(TX, TY)
    with k.at(TX, TY):
        k.add(trunk_piece(), BARK, top=BARK_LIGHT, shade=(0.8, 1.05), jitter=0.0)
        # Le perron rond et la grande porte en plein cintre.
        for r, h in ((1.75, 0.14), (1.4, 0.3), (1.05, 0.46)):
            k.cyl(r, r, h + 0.6, STONE, seg=12, y=-2.15, z=-0.6, shade=(0.86, 1.06))
        k.add(arch_piece(1.7, 2.3, 0.9), WHITE, y=-1.95, z=0.3, shade=(0.9, 1.05))
        k.add(arch_piece(1.16, 1.86, 0.9), "woodDark", y=-2.05, z=0.44, top="wood")
        k.box(0.06, 0.9, 1.3, BARK_DARK, y=-2.07, z=0.44)
        for sx in (-1, 1):
            k.ball(0.12, "window", x=sx * 1.02, y=-2.42, z=1.7, bucket="glow")
        # Rangées de petites fenêtres ; deux d'entre elles sont des balcons.
        for deg in (-58, -24, 24, 58):
            window(k, deg, 2.7)
        for deg in (-74, 0, 37, 74):
            window(k, deg, 3.7)
        for deg in (-52, -17, 17):
            window(k, deg, 4.7)
        balcony(k, -38, 3.6)
        balcony(k, 46, 4.5)
        # Branches maîtresses, qui s'ouvrent vers la couronne.
        for deg in (-50, 10, 70, 130, 190, 250):
            a = math.radians(deg) + math.pi / 2
            c, s = math.cos(a), math.sin(a)
            k.tube([(c * 0.9, s * 0.9, 5.7), (c * 2.3, s * 2.3, 6.9), (c * 3.3, s * 3.2 + 0.6, 7.6)], [0.8, 0.58, 0.3], BARK, seg=6,
                   top=BARK_LIGHT)
    # Racines : elles prolongent les contreforts, serpentent sur le pré et s'y enfoncent.
    for i, reach in enumerate((3.3, 3.3, 4.2, 3.8, 3.8, 4.2)):
        a = LOBE_A0 + i / LOBES * TAU
        c, s = math.cos(a), math.sin(a)
        bend = 0.35 if i % 2 else -0.35
        pts = []
        for d, lift, side in ((1.7, 1.2, 0.0), (0.5 * reach + 0.6, 0.5, bend), (0.82 * reach, 0.1, -bend * 0.6), (reach, -0.5, 0.0)):
            px, py = TX + c * d - s * side, TY + s * d + c * side
            pts.append((px, py, max(k.height(px, py), 0.2) + lift))
        k.tube(pts, [0.9, 0.62, 0.36, 0.0], BARK, seg=6, top=BARK_LIGHT)
    k.reserve(TX, TY, 4.0)

    # La couronne : un cœur large et bas, une ceinture de gros bouillons, un dôme de bouillons plus clairs.
    z0 = base + 7.8
    k.blob(4.3, LEAF, detail=3, rough=0.12, squash=(1.06, 0.98, 0.5), x=CX, y=CY, z=z0, ground=False, top=LEAF_TOP, shade=(0.62, 1.08))
    n = 9
    for i in range(n):
        a = 0.35 + i / n * TAU
        r = k.rand(1.95, 2.25)
        k.blob(r, LEAF if i % 2 else LEAF_ALT, detail=2, rough=0.22, squash=(1.15, 1.15, 0.58), x=CX + math.cos(a) * 3.25,
               y=CY + math.sin(a) * 2.6, z=z0 - 0.55 + k.rand(-0.1, 0.2), ground=False, top=LEAF_TOP, shade=(0.62, 1.08),
               rz=k.rand(0, TAU), jitter=0.08)
    for deg in (30, 100, 170, 228, 312):
        a = math.radians(deg)
        k.blob(k.rand(1.7, 1.9), LEAF_ALT, detail=2, rough=0.22, squash=(1.15, 1.15, 0.55), x=CX + math.cos(a) * 2.0,
               y=CY + math.sin(a) * 1.9, z=z0 + 1.15 + k.rand(-0.1, 0.15), ground=False, top="#a6e06c", shade=(0.7, 1.08),
               rz=k.rand(0, TAU), jitter=0.08)

    # La verrière de la salle de lecture, nichée dans la ramure.
    with k.at(CX + 0.1, CY - 2.7, z0 + 1.2, ground=False):
        k.cyl(0.98, 1.04, 0.6, WHITE, seg=12, z=-0.2, shade=(0.9, 1.05))
        k.torus(0.98, 0.07, STONE, seg=12, tube_seg=4, z=0.4)
        k.dome(0.5, "window", seg=8, rings=2, z=0.4, bucket="glow")
        k.dome(0.9, "#c8f0f4", seg=12, rings=3, z=0.4, bucket="glass")
        for plane in ("xz", "yz"):
            k.tube(arc(0, 0, 0.4, 0.9, 0.0, math.pi, steps=6, plane=plane), 0.04, WHITE, seg=4)
        k.cone(0.07, 0.3, "gold", seg=5, z=1.28)
    return base


def fountain(k, x, y):
    with k.at(x, y):
        k.cyl(0.58, 0.64, 0.3, STONE, seg=10, z=-0.08)
        k.cyl(0.47, 0.47, 0.05, "water", seg=10, z=0.2)
        k.cyl(0.07, 0.11, 0.62, STONE, seg=6, z=0.1)
        k.cyl(0.26, 0.1, 0.1, STONE, seg=8, z=0.62)
        k.ball(0.1, "water", z=0.74)


def lamp(k, x, y):
    with k.at(x, y):
        k.cyl(0.035, 0.05, 0.8, "roofDark", seg=5, z=-0.05)
        k.ball(0.1, "window", z=0.78, bucket="glow")


def build(k):
    k.ground(7.3, 1.0, "grass", shore="sand", cliff="rockWarm", strata="#c9a57c", coves=[(COVE, 0.55)], patch="grassLight",
             hills=[(TX, TY, 0.4, 3.6)], amp=(0.07, 0.05, 0.04), phase=(1.1, 3.6, 0.7))

    knowledge_tree(k)

    # La place, sa fontaine et ses réverbères, au pied du perron.
    sx, sy = 0.3, -3.5
    patch(k, sx, sy, 1.25, STONE, seg=10)
    fountain(k, sx, sy)
    lamp(k, sx - 1.05, sy + 0.55)
    lamp(k, sx + 1.05, sy + 0.55)
    k.reserve(sx, sy, 1.4)
    px, py = k.point(COVE, 0.8)
    path(k, [(sx, sy), (1.9, -3.9), (3.2, -3.8), (px, py)], color=STONE, width=0.42, step=0.5)
    path(k, [(sx, sy), (-1.3, -4.1), (-3.0, -4.3), (-4.2, -3.6)], color=STONE, width=0.42, step=0.5)

    # Le bourg des savants : murs blancs, toits verts et bleus.
    hall(k, -2.7, -2.7, w=2.0, d=1.25, h=1.0, roof="roofBlue", wall=WHITE, rz=0.22, base=STONE)
    house(k, 2.9, -2.2, roof="roofTeal", wall=WHITE, rz=-0.3, s=1.05)
    house(k, -1.3, -5.4, roof=ROOF_GREEN, wall=WHITE, rz=0.1, s=0.95)
    house(k, 2.3, -5.0, roof=ROOF_SKY, wall=WHITE, rz=-0.2, s=0.9)
    house(k, -4.7, -0.5, roof="roofTeal", wall=WHITE, rz=0.5, s=0.95)
    house(k, 4.9, 0.3, roof="roofBlue", wall=WHITE, rz=-0.55, s=0.95)
    house(k, -5.3, 2.5, roof=ROOF_GREEN, wall=WHITE, rz=0.9, s=0.9)
    house(k, 5.3, 2.9, roof=ROOF_GREEN, wall=WHITE, rz=-0.9, s=0.9)
    for x, y, r in ((-2.7, -2.7, 1.35), (2.9, -2.2, 1.0), (-1.3, -5.4, 0.9), (2.3, -5.0, 0.9), (-4.7, -0.5, 0.9), (4.9, 0.3, 0.9),
                    (-5.3, 2.5, 0.9), (5.3, 2.9, 0.9), (1.9, -3.9, 0.5), (3.2, -3.8, 0.5), (-1.3, -4.1, 0.5), (-3.0, -4.3, 0.5)):
        k.reserve(x, y, r)

    # Le pré clos, à gauche, et ses fleurs.
    fence(k, [(-5.6, -2.0), (-4.0, -1.9), (-3.7, -3.2), (-4.5, -4.3), (-5.6, -3.4)], closed=True, color=WHITE)
    patch(k, -4.7, -2.9, 0.95, "grassLight", seg=8)
    for fx, fy in ((-4.9, -2.5), (-4.4, -3.3), (-5.1, -3.2)):
        flowers(k, fx, fy, r=0.4, colors=("#f4a6c0", "#ffd98a", "#f2f7ff", "#b9a4ee"))
    k.reserve(-4.7, -3.0, 1.5)

    # Le port : un ponton, une barque, quelques caisses.
    dx, dy = k.point(COVE, 0.93)
    dock(k, dx, dy, length=2.7, rz=COVE, width=0.66)
    bx, by = k.point(COVE, 1.22)
    boat(k, bx - 0.75, by - 0.55, rz=COVE - math.pi / 2 + 0.15, sail=WHITE)
    bx, by = k.point(COVE + 0.34, 1.07)
    boat(k, bx + 0.2, by, rz=0.25, s=0.85, mast=False, hull=WHITE, trim="roofBlue")
    crates(k, *k.point(COVE + 0.2, 0.84), s=0.9)
    k.reserve(px, py, 1.4)

    # Petits arbres (l'Arbre les écrase tous), buissons, fleurs, rochers.
    k.scatter(11, 3.0, 6.8, 1.0, lambda x, y, i: tree(k, x, y, s=k.rand(0.6, 0.85), leaf="leaf" if i % 3 else "leafDark"))
    k.scatter(10, 2.0, 6.8, 0.7, lambda x, y, i: bush(k, x, y, s=k.rand(0.6, 1.0)))
    k.scatter(6, 2.0, 6.4, 0.9, lambda x, y, i: flowers(k, x, y, r=0.4))
    k.scatter(3, 3.5, 6.6, 0.8, lambda x, y, i: rock(k, x, y, s=k.rand(0.5, 0.8), color="#b9b2a2"))
    for a in (0.15, 2.2, 3.1, 4.0, 5.0, 5.8):
        x, y = k.point(a, 1.05)
        rock(k, x, y, s=k.rand(0.9, 1.5), color="rockWarm", ground=False, z=-0.1)
