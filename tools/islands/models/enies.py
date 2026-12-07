"""Enies Lobby : l'île judiciaire, anneau de pierre blanche autour d'un gouffre où la mer se jette, le tribunal, la Tour de la Justice et les Portes."""

import math

from lib import TAU, lathe_piece, loft_piece
from motifs import flag, rock, tree

CAMERA = {"zoom": 1.14, "look": 3.7}

STONE = "#fbf8f0"
STONE_DARK = "#d6cfc2"
ROOF = "#6f9ad6"
ROOF_DARK = "#45649a"
WATER = "#52bdf2"
WATER_DEEP = "#1560a8"
FOAM = "#f2fbff"
ABYSS = "#061423"
GATE = "#b4c2d8"
GATE_DARK = "#66789e"
LAWN = "#7fcc6a"

TOP = 2.0  # altitude de l'anneau
HOLE = 3.9  # rayon du gouffre
LAND = 4.45  # début de la terre ferme
WALL = 5.85  # rayon de l'enceinte
RIM = 6.2
PITON = 1.9


def ring_piece(r_in, r_out, z0, z1, seg=24):
    """Couronne pleine : volume fermé."""
    return lathe_piece([(r_out, z0), (r_out, z1), (r_in, z1), (r_in, z0), (r_out, z0)], seg, cap_bottom=False, cap_top=False)


def arch(k, y0, y1, z_top, x=0.0, w=0.6, color=STONE, crown=0.12, steps=8):
    """Arche et ses écoinçons sous un tablier (le long de y, dans un repère local)."""
    r = abs(y1 - y0) / 2
    yc, zc, hw = (y0 + y1) / 2, z_top - crown - r, w / 2
    sections = []
    for i in range(steps + 1):
        t = math.pi * i / steps
        y, z = yc + r * math.cos(t), zc + r * math.sin(t)
        sections.append([(x - hw, y, z), (x + hw, y, z), (x + hw, y, z_top), (x - hw, y, z_top)])
    k.add(loft_piece(sections), color, top=color, shade=(0.74, 1.02))


def spot(a, r):
    return math.sin(a) * r, -math.cos(a) * r


def white_house(k, a, r, w=0.85, d=0.7, h=0.6, floors=1, inward=False):
    """Maison blanche à toit bleu-gris, sur l'anneau."""
    x, y = spot(a, r)
    with k.at(x, y, z=TOP, rz=a + (math.pi if inward else 0.0), ground=False):
        k.box(w, d, h * floors + 0.1, STONE, z=-0.1)
        k.hip(w + 0.16, d + 0.16, 0.42, ROOF, ridge=w * 0.45, z=h * floors, shade=(0.9, 1.14))
        for f in range(floors):
            k.box(0.15, 0.05, 0.2, "window", x=w * 0.2, y=-d / 2, z=0.2 + f * h, bucket="glow")
        k.box(0.16, 0.05, 0.3, ROOF_DARK, x=-w * 0.2, y=-d / 2)


def gatehouse(k):
    """La grande porte fortifiée, devant, et son escalier jusqu'à la mer."""
    with k.at(0, -WALL - 0.1, z=TOP, ground=False):
        k.box(2.3, 0.6, 1.5, STONE, z=-0.2, top=STONE)
        k.box(0.8, 0.66, 1.0, ROOF_DARK, z=-0.02)
        arch(k, -0.34, 0.34, 1.3, w=1.0, color=STONE, crown=0.2)
        k.box(2.45, 0.72, 0.12, STONE_DARK, z=1.3)
        for i in range(5):
            k.box(0.26, 0.72, 0.18, STONE, x=(i - 2) * 0.5, z=1.42)
        for sx in (-1, 1):
            k.cyl(0.46, 0.52, 2.5, STONE, seg=8, x=sx * 1.35, z=-0.3, top=STONE)
            k.cyl(0.54, 0.54, 0.12, STONE_DARK, seg=8, x=sx * 1.35, z=2.1)
            k.cone(0.58, 1.0, ROOF, seg=8, x=sx * 1.35, z=2.2, shade=(0.9, 1.14))
            k.box(0.14, 0.05, 0.26, "window", x=sx * 1.35, y=-0.47, z=1.45, bucket="glow")
            flag(k, sx * 1.35, 0, h=0.85, color="roofRed", z=3.1, ground=False)
        # L'escalier, du seuil jusqu'à l'eau.
        for i in range(5):
            k.box(1.1, 0.3, TOP - 0.38 * (i + 1) + 0.4, STONE_DARK, y=-0.5 - 0.27 * i, z=-TOP - 0.3, top=STONE)
        k.box(1.7, 0.75, 0.5, STONE_DARK, y=-2.05, z=-TOP - 0.3, top=STONE)


def courthouse(k):
    """Le tribunal, sur son piton au milieu du gouffre : un corps bas, une rotonde à dôme, deux tours."""
    with k.at(0, 0.1, z=TOP, ground=False):
        k.box(2.6, 1.3, 1.15, STONE, z=-0.1)
        k.box(2.74, 1.44, 0.1, STONE_DARK, z=1.0)
        k.hip(2.8, 1.5, 0.55, ROOF, ridge=1.5, z=1.1, shade=(0.9, 1.14))
        # Rotonde centrale.
        k.cyl(0.6, 0.64, 2.0, STONE, seg=10, y=0.1)
        k.cyl(0.72, 0.72, 0.1, STONE_DARK, seg=10, y=0.1, z=1.95)
        k.dome(0.68, ROOF, seg=10, rings=3, squash=0.95, y=0.1, z=2.05, shade=(0.9, 1.14))
        k.cyl(0.03, 0.035, 0.75, "gold", seg=4, y=0.1, z=2.65)
        k.box(0.4, 0.03, 0.26, "roofBlue", x=0.21, y=0.1, z=3.12, shade=(0.95, 1.05))
        for wa in (-0.6, 0.0, 0.6):
            k.box(0.14, 0.05, 0.34, "window", x=math.sin(wa) * 0.62, y=0.1 - math.cos(wa) * 0.62, z=1.4, rz=wa, bucket="glow")
        # Tours d'angle.
        for sx in (-1, 1):
            k.cyl(0.32, 0.36, 1.8, STONE, seg=8, x=sx * 1.36, y=-0.4, z=-0.1)
            k.cone(0.44, 0.8, ROOF, seg=8, x=sx * 1.36, y=-0.4, z=1.7, shade=(0.9, 1.14))
            k.box(0.12, 0.05, 0.22, "window", x=sx * 1.36, y=-0.74, z=1.1, bucket="glow")
        # Portique.
        k.box(1.5, 0.5, 0.14, STONE_DARK, y=-0.85, z=-0.02)
        for i in range(4):
            k.cyl(0.07, 0.07, 0.8, STONE, seg=6, x=(i - 1.5) * 0.36, y=-0.95, z=0.1)
        k.box(1.4, 0.5, 0.1, STONE, y=-0.85, z=0.9)
        k.add(loft_piece([[(-0.7, -1.1, 1.0), (0.7, -1.1, 1.0), (0, -1.1, 1.36)], [(-0.7, -0.6, 1.0), (0.7, -0.6, 1.0), (0, -0.6, 1.36)]]),
              ROOF, shade=(0.9, 1.14))
        k.box(0.36, 0.05, 0.56, ROOF_DARK, y=-0.66, z=0.1)
        for wx in (-0.9, 0.9):
            k.box(0.16, 0.05, 0.3, "window", x=wx, y=-0.66, z=0.45, bucket="glow")


def justice_tower(k, y):
    """La Tour de la Justice, derrière le tribunal."""
    with k.at(0, y, z=TOP, ground=False):
        k.box(2.3, 1.5, 2.2, STONE, z=-0.2, top=STONE)
        k.box(2.46, 1.66, 0.14, STONE_DARK, z=2.0)
        k.box(1.75, 1.25, 2.0, STONE, z=2.1)
        k.box(1.9, 1.4, 0.14, STONE_DARK, z=4.05)
        k.box(1.25, 1.0, 1.4, STONE, z=4.15)
        k.box(1.4, 1.14, 0.12, STONE_DARK, z=5.5)
        k.hip(1.5, 1.24, 1.0, ROOF, ridge=0.3, z=5.6, shade=(0.9, 1.14))
        k.cyl(0.035, 0.04, 0.9, "gold", seg=4, z=6.5)
        k.box(0.5, 0.03, 0.32, "roofBlue", x=0.27, z=7.02, shade=(0.95, 1.05))
        # Tourelles d'angle.
        for sx in (-1, 1):
            k.cyl(0.32, 0.36, 3.1, STONE, seg=8, x=sx * 1.15, y=-0.75, z=-0.2)
            k.cone(0.44, 1.0, ROOF, seg=8, x=sx * 1.15, y=-0.75, z=2.9, shade=(0.9, 1.14))
            k.cyl(0.24, 0.27, 2.0, STONE, seg=6, x=sx * 0.88, y=-0.62, z=2.1)
            k.cone(0.34, 0.8, ROOF, seg=6, x=sx * 0.88, y=-0.62, z=4.1, shade=(0.9, 1.14))
        # Fenêtres hautes et étroites.
        for wx in (-0.5, 0.0, 0.5):
            k.box(0.14, 0.05, 0.5, "window", x=wx, y=-0.76, z=1.0, bucket="glow")
        for wx in (-0.3, 0.3):
            k.box(0.14, 0.05, 0.6, "window", x=wx, y=-0.63, z=2.9, bucket="glow")
        k.box(0.2, 0.05, 0.5, "window", y=-0.51, z=4.6, bucket="glow")


def gate_panel(k, side, y, width=3.3, height=9.3, ajar=0.3):
    """Un vantail des Portes de la Justice, sur son pilier-gond."""
    hinge = side * (width + 0.14)
    with k.at(hinge, y, rz=-side * ajar, s=(-side, 1, 1), ground=False):
        k.box(width, 0.42, height + 0.4, GATE_DARK, x=width / 2, z=-0.4, top=GATE, shade=(0.92, 1.06))
        # Cadre et traverses.
        k.box(width, 0.54, 0.35, GATE_DARK, x=width / 2, z=height - 0.35)
        for bz in (0.25, 0.5, 0.75):
            k.box(width, 0.54, 0.26, GATE_DARK, x=width / 2, z=height * bz)
        for bx in (0.14, width - 0.14):
            k.box(0.28, 0.54, height, GATE_DARK, x=bx)
        # Gros clous, sans emblème.
        for bz in (0.125, 0.375, 0.625, 0.875):
            for bx in (0.3, 0.7):
                k.cyl(0.14, 0.19, 0.14, "gold", seg=6, x=width * bx, y=-0.22, z=height * bz + 0.1, rx=math.pi / 2)
    px = hinge + side * 0.4
    k.cyl(0.56, 0.66, height + 1.0, STONE_DARK, seg=8, x=px, y=y + 0.1, z=-0.4, top=STONE, ground=False)
    k.cyl(0.74, 0.62, 0.3, STONE, seg=8, x=px, y=y + 0.1, z=height + 0.6, ground=False)
    k.cone(0.7, 0.9, ROOF, seg=8, x=px, y=y + 0.1, z=height + 0.9, ground=False, shade=(0.9, 1.14))


def build(k):
    # Le socle : ce qu'on en voit, c'est le fond du gouffre et un liseré de pierre autour de l'île.
    k.ground(6.7, 0.3, ABYSS, shore="#e6e9ef", amp=(0.02, 0.015, 0.01), phase=(0.3, 1.2, 2.5), rough=0.0)

    # L'anneau de pierre, la mer qui le borde en dedans et se jette dans le gouffre.
    k.add(lathe_piece([(RIM + 0.16, -0.3), (RIM, TOP), (HOLE + 0.06, TOP), (HOLE + 0.06, 0.1), (RIM + 0.16, -0.3)], 24, cap_bottom=False,
                      cap_top=False), STONE_DARK, top=STONE, ground=False, shade=(0.9, 1.04))
    k.add(ring_piece(HOLE, LAND, 0.1, TOP + 0.05), WATER_DEEP, top=WATER, ground=False, shade=(0.7, 1.0))
    k.torus(HOLE + 0.02, 0.09, FOAM, seg=24, tube_seg=4, z=TOP + 0.03, ground=False, shade=(1, 1))
    k.add(ring_piece(LAND, LAND + 0.16, TOP - 0.3, TOP + 0.12), STONE, ground=False)
    k.add(ring_piece(LAND + 0.16, WALL - 0.02, TOP - 0.3, TOP + 0.04), LAWN, ground=False, shade=(1, 1))
    # Traînées d'écume sur la chute, embruns au fond.
    for i in range(18):
        a = i / 18 * TAU + 0.1
        x, y = spot(a, HOLE - 0.02)
        hh = k.rand(1.0, 1.8)
        k.box(k.rand(0.22, 0.42), 0.08, hh, FOAM, x=x, y=y, z=TOP - hh, rz=a, ground=False, top=WATER, shade=(1, 1))
    k.torus(HOLE - 0.12, 0.2, "#9cc9ea", seg=24, tube_seg=4, z=0.3, ground=False, s=(1, 1, 0.6), shade=(0.8, 1.0))

    # L'enceinte, crénelée du côté du lecteur, et les contreforts de la muraille.
    k.add(ring_piece(WALL, WALL + 0.24, TOP - 0.3, TOP + 0.5), STONE, ground=False, shade=(0.88, 1.04))
    k.add(ring_piece(RIM - 0.2, RIM + 0.07, TOP - 0.34, TOP - 0.16), "#b9b2a6", ground=False, shade=(1, 1))
    for i in range(24):
        a = (i + 0.5) / 24 * TAU
        if abs(math.sin(a)) < 0.2 and math.cos(a) > 0:
            continue
        x, y = spot(a, RIM + 0.08)
        k.lathe([(0.3, -0.3), (0.24, TOP - 0.7), (0.12, TOP - 0.36)], "#cfc8ba", seg=4, x=x, y=y, rz=a + math.pi / 4, ground=False,
                top=STONE)
    for i in range(0, 48, 2):
        a = (i + 0.5) / 48 * TAU
        if math.cos(a) < -0.3 or math.cos(a) > 0.96:
            continue
        x, y = spot(a, WALL + 0.12)
        k.box(0.38, 0.24, 0.16, STONE, x=x, y=y, z=TOP + 0.5, rz=a, ground=False)

    # Le piton central et le tribunal.
    k.lathe([(PITON - 0.5, 0.1), (PITON - 0.4, 1.0), (PITON - 0.05, TOP - 0.25), (PITON, TOP)], STONE_DARK, seg=12, top=STONE,
            ground=False, shade=(0.8, 1.04))
    courthouse(k)

    # L'axe de l'île : porte, rue, pont, tribunal, pont, tour.
    gatehouse(k)
    k.box(0.9, WALL - LAND + 0.1, 0.1, "#e9e4d6", y=-(WALL + LAND) / 2, z=TOP, ground=False, shade=(1, 1))
    span = LAND - PITON + 0.1
    k.box(0.9, span, 0.16, STONE, y=-(LAND + PITON - 0.1) / 2, z=TOP - 0.06, ground=False)
    arch(k, -HOLE + 0.05, -PITON + 0.05, TOP - 0.06, w=0.8, color=STONE)
    for sx in (-1, 1):
        k.box(0.08, span, 0.18, STONE_DARK, x=sx * 0.42, y=-(LAND + PITON - 0.1) / 2, z=TOP + 0.1, ground=False)
    k.box(0.8, span, 0.16, STONE, y=(LAND + PITON - 0.1) / 2, z=TOP - 0.06, ground=False)
    arch(k, PITON - 0.05, HOLE - 0.05, TOP - 0.06, w=0.7, color=STONE)
    justice_tower(k, 5.15)

    # Les Portes de la Justice, entrouvertes, derrière tout le reste.
    for side in (-1, 1):
        gate_panel(k, side, 6.05)

    # La ville blanche, le long de l'anneau.
    for i, a in enumerate((0.42, 0.72, 1.02, 1.32, 1.62, 1.92, 2.22, 2.52, -0.42, -0.72, -1.02, -1.32, -1.62, -1.92, -2.22, -2.52)):
        white_house(k, a, 5.2 + 0.08 * (i % 2), w=k.rand(0.75, 0.95), floors=1 + (i % 3 == 1), inward=math.cos(a) < 0.1)
    with k.at(0, 0, z=TOP, ground=False):
        for a in (0.27, 0.57, 0.87, 1.17, 1.47, 1.77, 2.07, 2.37, -0.27, -0.57, -0.87, -1.17, -1.47, -1.77, -2.07, -2.37):
            x, y = spot(a, 4.95 if math.cos(a) > 0 else 5.45)
            tree(k, x, y, s=0.62, leaf="leaf" if int(abs(a) * 10) % 2 else "grassDeep")

    # Quelques récifs au pied de la muraille.
    for a in (0.7, 1.9, 2.6, 3.9, 4.6, 5.5):
        x, y = spot(a, RIM + 0.35)
        rock(k, x, y, s=k.rand(0.8, 1.3), color="#d9dde6", ground=False, z=-0.05)
