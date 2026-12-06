"""Île de Drum : des pics en forme de tambour sous la neige, un château au sommet du plus haut, un village en contrebas."""

import math

from motifs import house, pine, rock, tower

ROCK = "#7f8ca6"
ROCK_DARK = "#4d5870"


def peak(k, x, y, r, h):
    """Pic-tambour : fût presque droit, sommet plat et enneigé."""
    profile = [(r * 1.2, -0.4), (r * 1.02, h * 0.12), (r * 0.9, h * 0.5), (r * 0.96, h * 0.86), (r * 1.0, h * 0.93), (r * 0.9, h),
               (0, h + 0.12)]
    k.massif(profile, ROCK_DARK, seg=9, rough=0.1, twist=0.25, x=x, y=y, top=ROCK, cap=("snow", 0.84))
    # Congères au pied.
    for i in range(3):
        a = k.rand(0, math.tau)
        k.blob(r * 0.5, "snow", detail=1, rough=0.2, squash=(1.2, 1.2, 0.5), x=x + math.cos(a) * r * 1.05, y=y + math.sin(a) * r * 1.05,
               z=0.05, shade=(0.88, 1.04))
    k.reserve(x, y, r * 1.25)
    return k.height(x, y) + h


def castle(k, x, y, z):
    with k.at(x, y, z=z, ground=False):
        k.cyl(1.0, 1.08, 0.5, "#d9dfe8", seg=8, z=-0.1)
        k.cyl(0.62, 0.7, 1.5, "wall", seg=8, z=0.3)
        k.cone(0.84, 1.3, "roofBlue", seg=8, z=1.8, cap=("snow", 0.72))
        k.box(0.22, 0.06, 0.3, "window", y=-0.66, z=1.0, bucket="glow")
        for a, s in ((0.6, 0.8), (2.5, 0.72), (4.0, 0.86), (5.3, 0.66)):
            with k.at(math.cos(a) * 0.82, math.sin(a) * 0.82, s=s):
                k.cyl(0.3, 0.34, 1.5, "wall", seg=6)
                k.cone(0.42, 0.9, "roofBlue", seg=6, z=1.5, cap=("snow", 0.7))
        k.cyl(0.025, 0.03, 0.7, "woodDark", seg=4, z=3.0)
        k.box(0.36, 0.03, 0.22, "roofDark", x=0.2, z=3.42)


def build(k):
    k.ground(6.8, 0.75, "snow", shore="#bfe0f2", amp=(0.13, 0.08, 0.05), phase=(1.3, 0.2, 3.0), patch="#dcebfa",
             hills=[(0.2, 1.4, 0.7, 3.2)], rough=0.16)

    # Les pics : le plus haut au centre, ses voisins autour.
    top = peak(k, 0.2, 1.3, 1.55, 6.4)
    castle(k, 0.2, 1.3, top)
    for x, y, r, h in ((-2.9, 2.2, 1.15, 3.6), (3.1, 2.4, 1.2, 4.2), (-3.6, -0.6, 0.95, 2.5), (3.7, -0.3, 0.9, 2.9), (1.4, 3.9, 1.0, 3.1),
                       (-1.2, 4.0, 0.85, 2.3)):
        peak(k, x, y, r, h)

    # Le village, au pied des pics : toits couverts de neige.
    for x, y, rz, roof in ((-1.5, -2.2, 0.2, "roofRed"), (0.3, -2.9, -0.1, "roofBlue"), (1.9, -2.2, -0.3, "roofRed"),
                           (-0.4, -1.3, 0.1, "roofOrange"), (-2.6, -3.3, 0.4, "roofTeal")):
        house(k, x, y, rz=rz, s=0.82, roof="snow", wall="wallWarm", chimney=True, roof_h=0.7)
        k.box(1.0, 0.06, 0.09, roof, x=x, y=y - 0.52, z=0.62, rz=rz)
        k.reserve(x, y, 0.85)
    tower(k, 1.2, -1.2, r=0.34, h=1.3, roof="snow", wall="wallWarm", s=0.9)
    k.reserve(1.2, -1.2, 0.6)

    # Sapins enneigés, rochers, blocs de glace sur la rive.
    k.scatter(26, 1.5, 6.4, 0.78, lambda x, y, i: pine(k, x, y, s=k.rand(0.75, 1.25), leaf="#2c6b58", snow="snow"))
    k.scatter(6, 2.0, 6.0, 0.8, lambda x, y, i: rock(k, x, y, s=k.rand(0.5, 0.9), color=ROCK))
    for a in (0.5, 1.9, 2.8, 4.1, 5.2, 5.9):
        x, y = k.point(a, k.rand(1.04, 1.16))
        k.blob(k.rand(0.4, 0.75), "ice", detail=1, rough=0.3, squash=(1.2, 1, 0.5), x=x, y=y, z=0.02, ground=False, top="snow")
