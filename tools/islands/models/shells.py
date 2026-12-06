"""Shells Town : une ville portuaire aux toits orangés, écrasée par la grande tour rayée de la base de la Marine."""

import math

from lib import TAU
from motifs import boat, bush, crates, dock, flag, hall, house, patch, path, rampart, rock, tree

BLUE = "#3a68bd"
WHITE = "#eef2f7"
STONE = "#c9d1dc"
COVE = 0.42
CAMERA = {"zoom": 1.22, "look": 2.7}


def striped(k, r0, r1, h, n, seg=12, z=0.0, first=WHITE, second=BLUE):
    """Fût à bandes horizontales, du rayon r0 (bas) au rayon r1 (haut)."""
    for i in range(n):
        ra = r0 + (r1 - r0) * i / n
        rb = r0 + (r1 - r0) * (i + 1) / n
        k.cyl(rb, ra, h / n, first if i % 2 == 0 else second, seg=seg, z=z + i * h / n, shade=(0.9, 1.04))


def crenels(k, r, z, seg, color=WHITE, h=0.24, t=0.2):
    """Couronne de créneaux, un par pan."""
    rr = r * math.cos(math.pi / seg) - t / 2
    for i in range(seg):
        a = (i + 0.5) / seg * TAU
        k.box(r * TAU / seg * 0.52, t, h, color, x=math.cos(a) * rr, y=math.sin(a) * rr, z=z, rz=a + math.pi / 2)


def turret(k, x, y, r=0.62, h=3.2, n=5, seg=8, banner=None):
    """Tour secondaire : rayée, à créneaux."""
    with k.at(x, y):
        k.cyl(r * 1.12, r * 1.2, 0.6, STONE, seg=seg, z=-0.4)
        striped(k, r, r * 0.92, h, n, seg=seg, z=0.2)
        k.cyl(r * 1.1, r * 0.98, 0.22, WHITE, seg=seg, z=h + 0.2)
        crenels(k, r * 1.1, h + 0.42, seg, h=0.18, t=0.14)
        if banner:
            flag(k, 0, 0, h=1.0, color=banner, z=h + 0.42)


def base(k, x, y):
    """La base de la Marine : un donjon rond, rayé de bleu, à sommet plat."""
    with k.at(x, y):
        # Socle et casernement.
        k.cyl(1.9, 2.05, 1.1, STONE, seg=12, z=-0.6)
        k.box(5.4, 1.7, 1.5, WHITE, y=0.25, z=0.2)
        k.box(5.55, 1.85, 0.2, BLUE, y=0.25, z=1.7)
        for wx in (-2.2, -1.75, 1.75, 2.2):
            k.box(0.2, 0.06, 0.3, "window", x=wx, y=-0.62, z=0.95, bucket="glow")
        # Le donjon.
        striped(k, 1.55, 1.38, 4.55, 7, z=0.5)
        k.cyl(1.68, 1.45, 0.34, WHITE, seg=12, z=5.05)
        crenels(k, 1.68, 5.39, 12)
        k.cyl(1.2, 1.2, 0.12, STONE, seg=12, z=5.35)
        k.box(0.5, 0.08, 0.8, "#2b3f63", y=-1.56, z=0.5)
        for wz in (2.5, 3.8):
            for wa in (-0.52, 0.0, 0.52):
                k.box(0.2, 0.07, 0.3, "window", x=math.sin(wa) * 1.47, y=-math.cos(wa) * 1.47, z=wz, rz=wa, bucket="glow")
        # Vigie au sommet et son drapeau.
        k.cyl(0.62, 0.68, 0.9, WHITE, seg=8, z=5.45)
        k.cyl(0.74, 0.66, 0.2, BLUE, seg=8, z=6.35)
        crenels(k, 0.74, 6.55, 8, h=0.16, t=0.12)
        flag(k, 0, 0, h=1.1, color=WHITE, s=1.4, z=6.55)


def build(k):
    k.ground(6.8, 1.15, "grass", shore="sand", cliff="rockWarm", strata="dirt", coves=[(COVE, 0.7)],
             hills=[(-0.5, 2.5, 1.5, 2.7)], patch="grassLight", phase=(0.9, 2.6, 4.0))

    # La base, sur la hauteur du fond.
    bx, by = -0.5, 2.6
    base(k, bx, by)
    turret(k, bx - 2.7, by + 0.2, banner=BLUE)
    turret(k, bx + 2.7, by + 0.2, banner=BLUE)
    turret(k, bx - 1.2, by + 1.9, r=0.55, h=4.2, n=6)
    turret(k, bx + 1.4, by + 1.8, r=0.5, h=3.6, n=6)
    k.reserve(bx, by, 3.3)

    # L'enceinte et sa porte.
    wall_y = by - 2.6
    rampart(k, [(bx - 3.5, by + 0.6), (bx - 3.4, wall_y + 0.3), (bx - 0.75, wall_y)], h=1.15, t=0.3, color=STONE)
    rampart(k, [(bx + 0.75, wall_y), (bx + 3.4, wall_y + 0.3), (bx + 3.5, by + 0.6)], h=1.15, t=0.3, color=STONE)
    rampart(k, [(bx - 3.5, by + 0.6), (bx - 1.2, by + 1.9), (bx + 1.4, by + 1.8), (bx + 3.5, by + 0.6)], h=1.0, t=0.3, color=STONE)
    with k.at(bx, wall_y):
        for sx in (-0.72, 0.72):
            k.box(0.5, 0.5, 2.0, WHITE, x=sx, z=-0.4)
            k.box(0.6, 0.6, 0.16, BLUE, x=sx, z=1.6)
        k.box(1.5, 0.34, 0.4, WHITE, z=1.2)
        k.box(0.95, 0.12, 1.2, "#2b3f63", y=0.05, z=-0.1)
    k.reserve(bx, wall_y, 1.0)

    # La grand-rue, de la porte au port.
    px, py = k.point(COVE, 0.93)
    qx, qy = k.point(COVE, 0.7)
    path(k, [(bx, wall_y - 0.3), (bx + 0.3, -1.4), (qx - 0.3, qy + 0.5), (qx, qy)], width=0.5, color="sandDeep")

    # La ville : toits orangés, en gradins jusqu'au port.
    roofs = ("roofOrange", "roofRed", "#e0683a", "#f0a04b")
    homes = [(-2.0, -1.0, 0.1, 1.0), (-3.9, -0.4, 0.3, 0.9), (1.6, -1.0, -0.15, 1.0), (3.4, -0.2, -0.35, 0.95),
             (-1.3, -2.7, 0.05, 0.95), (-3.2, -2.3, 0.35, 1.0), (-4.9, -1.9, 0.5, 0.85), (1.2, -2.9, -0.2, 0.9),
             (-2.8, -4.1, 0.2, 0.9), (-0.7, -4.5, 0.0, 0.85), (4.7, 0.9, -0.5, 0.85), (-5.0, 0.9, 0.5, 0.85)]
    for i, (x, y, rz, s) in enumerate(homes):
        house(k, x, y, rz=rz, s=s, roof=roofs[i % len(roofs)], wall="wall" if i % 3 else "wallWarm")
        k.reserve(x, y, 0.85 * s)
    hall(k, 3.0, -1.9, w=1.8, d=1.2, h=0.95, roof="roofRed", wall="wallWarm", rz=-0.3, base="rock")
    k.reserve(3.0, -1.9, 1.2)

    # Le port : ponton, barques, caisses.
    with k.at(px, py, rz=COVE, ground=False):
        k.box(3.8, 0.8, 0.86, "rock", y=0.25, z=-0.5, top=STONE)
        dock(k, -1.05, -0.1, length=2.3, width=0.62)
        dock(k, 1.15, -0.1, length=1.5, width=0.62)
        for bx2 in (-1.7, -0.4, 0.5, 1.8):
            k.cyl(0.07, 0.08, 0.2, "woodDark", seg=5, x=bx2, y=-0.05, z=0.36)
        with k.at(1.55, 0.3, z=0.36):
            crates(k, 0, 0, s=0.95)
        with k.at(-1.6, 0.35, z=0.36):
            crates(k, 0, 0, s=0.85, n=2)
        boat(k, -0.2, -1.5, rz=-math.pi / 2 + 0.12, sail=WHITE)
        boat(k, 1.95, -1.1, rz=-math.pi / 2 - 0.1, s=0.8, mast=False, hull="#7a8fb5")
        boat(k, -2.2, -1.9, rz=math.pi / 2 + 0.3, s=0.85, sail="#cfe0f5", hull="woodDark")
    k.reserve(qx, qy, 0.7)
    k.reserve(*k.point(COVE, 0.85), 1.2)
    k.reserve(bx + 0.3, -1.4, 0.6)

    # Verdure et rochers.
    k.scatter(12, 2.5, 6.4, 1.0, lambda x, y, i: tree(k, x, y, s=k.rand(0.8, 1.15), leaf="leaf" if i % 3 else "leafDark"))
    k.scatter(8, 1.0, 6.2, 0.7, lambda x, y, i: bush(k, x, y, s=k.rand(0.7, 1.1)))
    for a in (2.3, 3.3, 4.3, 5.4):
        x, y = k.point(a, 1.05)
        rock(k, x, y, s=k.rand(0.9, 1.5), color="rockWarm", ground=False, z=-0.1)
