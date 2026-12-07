"""Village de Foosha : un plateau de prairies, ses moulins à vent, quelques toits rouges et un ponton."""

import math

from motifs import boat, bush, crates, dock, fence, flowers, hall, house, patch, path, rock, tree, well, windmill

COVE = 0.95


def cow(k, x, y, rz=0.0, s=1.0):
    with k.at(x, y, rz=rz, s=s):
        k.box(0.52, 0.26, 0.26, "snow", z=0.2)
        k.box(0.2, 0.27, 0.16, "roofDark", x=-0.08, z=0.31)
        k.box(0.2, 0.2, 0.2, "snow", x=0.34, z=0.3)
        k.box(0.1, 0.16, 0.1, "wallPink", x=0.46, z=0.3)
        for lx in (-0.19, 0.19):
            for ly in (-0.08, 0.08):
                k.box(0.07, 0.07, 0.24, "roofDark", x=lx, y=ly)


def build(k):
    k.ground(6.5, 1.5, "grass", shore="sand", cliff="rockWarm", strata="dirt", coves=[(COVE, 0.6)],
             hills=[(-0.6, 2.2, 1.0, 2.6), (3.4, 2.6, 0.5, 1.6)], patch="grassLight", phase=(0.4, 2.1, 4.4))

    # Le grand moulin, sur la butte, et son petit frère au fond.
    windmill(k, -0.5, 2.0, s=1.25, sail="#7fbf6a", turn=0.62)
    windmill(k, 3.5, 2.9, s=0.66, sail="wall", roof="roofBlue", turn=0.25)
    k.reserve(-0.5, 2.0, 1.7)
    k.reserve(3.5, 2.9, 1.0)

    # Le village, serré autour de la place.
    patch(k, 0.4, -1.5, 0.95, "sandDeep", seg=9)
    well(k, 0.4, -1.5, s=0.9)
    path(k, [(0.4, -1.5), (1.8, -2.0), (2.9, -2.5), (3.7, -3.0)])
    path(k, [(0.4, -1.5), (-0.2, -0.2), (-0.5, 0.6)])
    hall(k, -1.9, -1.6, w=1.9, d=1.25, h=0.95, roof="roofRed", wall="wallWarm", rz=0.18, base="rock")
    house(k, 1.9, -0.4, roof="roofOrange", rz=-0.35, s=1.05, beams="wood")
    house(k, -2.6, 0.4, roof="roofBlue", rz=0.5, s=0.95)
    house(k, 2.7, 1.0, roof="roofRed", rz=-0.2, s=0.9, wall="wallWarm")
    house(k, -0.7, -3.5, roof="roofRed", rz=0.1, s=0.95, beams="wood")
    house(k, 1.4, -3.7, roof="roofTeal", rz=-0.25, s=0.85)
    for x, y, r in ((0.4, -1.5, 1.1), (-1.9, -1.6, 1.3), (1.9, -0.4, 1.0), (-2.6, 0.4, 0.9), (2.7, 1.0, 0.9), (-0.7, -3.5, 0.9),
                    (1.4, -3.7, 0.8), (2.9, -2.5, 0.6)):
        k.reserve(x, y, r)

    # Le pré et ses vaches, à gauche.
    fence(k, [(-5.0, -0.9), (-3.4, -1.0), (-2.5, -2.6), (-3.2, -4.2), (-4.4, -3.4), (-5.3, -2.2)], closed=True)
    patch(k, -4.0, -2.4, 1.0, "grassLight", seg=8)
    cow(k, -4.3, -1.8, rz=-0.5)
    cow(k, -3.5, -2.9, rz=2.4, s=0.9)
    k.cyl(0.24, 0.24, 0.42, "#e3c66a", seg=8, x=-3.3, y=-1.7, z=0.26, rx=math.pi / 2, rz=0.7)
    k.reserve(-4.0, -2.4, 1.9)

    # Le ponton et sa barque, dans la crique.
    px, py = k.point(COVE, 0.93)
    dock(k, px, py, length=2.7, rz=COVE, width=0.66)
    bx, by = k.point(COVE, 1.22)
    boat(k, bx - 0.75, by - 0.55, rz=COVE - math.pi / 2 + 0.15, s=1.0)
    crates(k, *k.point(COVE + 0.16, 0.84), s=0.9)
    k.reserve(*k.point(COVE, 0.8), 1.3)

    # Arbres, buissons, fleurs.
    k.scatter(14, 2.6, 6.2, 1.05, lambda x, y, i: tree(k, x, y, s=k.rand(0.8, 1.2), leaf="leaf" if i % 3 else "leafDark"))
    k.scatter(9, 1.0, 6.2, 0.7, lambda x, y, i: bush(k, x, y, s=k.rand(0.7, 1.1)))
    k.scatter(5, 1.0, 5.5, 0.9, lambda x, y, i: flowers(k, x, y, r=0.4))
    k.scatter(4, 3.0, 6.0, 0.8, lambda x, y, i: rock(k, x, y, s=k.rand(0.5, 0.8)))

    # Rochers au pied de la falaise.
    for a in (2.6, 3.5, 4.4, 5.6, 0.1):
        x, y = k.point(a, 1.05)
        rock(k, x, y, s=k.rand(0.9, 1.5), color="rockWarm", ground=False, z=-0.1)
