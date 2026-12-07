"""Marineford : le quartier général de la Marine, château à étages dressé au fond d'une baie en croissant bordée de maisons blanches."""

import math

from lib import loft_piece
from motifs import bush, flag, hall, house, hull_piece, rampart, tower, tree

WHITE = "#f6f3e9"
ROOF = "#5b7daa"
ROOF_DARK = "#3d5884"
STONE = "#bdb7a3"
STONE_DARK = "#8b8878"
PAVE = "#e2dcc8"
BAY = "#1c5f8f"
SPIRE = "#b59a74"
SPIRE_TOP = "#ead9b5"
PANE = "#33466b"

H = 0.26  # hauteur des quais

# La baie : (y, demi-largeur, altitude de l'eau). Elle affleure le quai, puis redescend vers la mer par la passe.
BASIN = [(0.25, 1.3, 0.35), (0.0, 2.0, 0.35), (-0.7, 2.5, 0.35), (-1.6, 2.65, 0.35), (-2.5, 2.5, 0.34), (-3.2, 2.1, 0.32),
         (-3.75, 1.75, 0.29), (-4.15, 2.5, 0.19), (-4.6, 3.45, 0.06), (-4.95, 3.0, 0.04), (-5.25, 1.9, 0.03)]

CAMERA = {"zoom": 1.04, "look": 2.0}


def taper_piece(w0, d0, w1, d1, h):
    """Bloc à fruit : rectangle w0 × d0 à la base, w1 × d1 au sommet."""
    def rect(w, d, z):
        return [(-w / 2, -d / 2, z), (w / 2, -d / 2, z), (w / 2, d / 2, z), (-w / 2, d / 2, z)]
    return loft_piece([rect(w0, d0, 0), rect(w1, d1, h)])


def tier(k, w, d, h, z, last=False):
    """Un étage du château : murs blancs, avant-toit, toit à quatre pans et son fronton. Rend l'altitude de l'étage suivant."""
    k.box(w, d, h, WHITE, z=z, shade=(0.9, 1.06))
    k.box(w + 0.56, d + 0.56, 0.07, ROOF_DARK, z=z + h - 0.03)
    rh = 0.8 if last else 0.44
    k.hip(w + 0.46, d + 0.46, rh, ROOF, ridge=w * (0.6 if last else 0.82), z=z + h + 0.04, shade=(0.86, 1.12))
    # Fronton triangulaire au milieu de la façade.
    gw = w * 0.32
    k.gable(0.8, gw, 0.36, ROOF, rz=math.pi / 2, y=-d / 2 + 0.12, z=z + h + 0.04, shade=(0.9, 1.12))
    k.prism([(-gw * 0.36, 0.0), (gw * 0.36, 0.0), (0.0, 0.24)], 0.05, WHITE, y=-d / 2 - 0.27, z=z + h + 0.07, rx=math.pi / 2)
    n = max(2, round(w / 0.6))
    for i in range(n):
        k.box(0.15, 0.05, h * 0.3, PANE, x=(i - (n - 1) / 2) * w / (n + 0.2), y=-d / 2, z=z + h * 0.42, shade=(1, 1))
    if last:
        for sx in (-1, 1):
            k.cone(0.09, 0.34, "gold", seg=4, x=sx * w * 0.3, z=z + h + 0.04 + rh - 0.04)
    return z + h + (rh if last else 0.25)


def headquarters(k, x, y):
    with k.at(x, y):
        # Le socle de pierre et le grand escalier.
        top = 2.0
        k.add(taper_piece(4.9, 3.0, 4.5, 2.7, top + 0.6), STONE_DARK, z=-0.6, top=STONE)
        k.box(4.6, 2.8, 0.12, PAVE, z=top - 0.02)
        for sx in (-1, 1):
            k.box(0.16, 2.8, 0.26, WHITE, x=sx * 2.24, z=top + 0.1)
            k.box(1.3, 0.16, 0.26, WHITE, x=sx * 1.65, y=-1.33, z=top + 0.1)
        n, run = 7, 0.24
        rise = (top - 0.05) / n
        for i in range(n):
            depth = (n - i) * run + 0.3
            k.box(1.8, depth, rise + 0.02, PAVE, y=-1.2 - depth / 2 + 0.3, z=0.05 + i * rise, shade=(0.92, 1.05))
        for sx in (-1, 1):
            k.add(loft_piece([[(sx * 0.9, -1.2, -0.1), (sx * 1.08, -1.2, -0.1), (sx * 1.08, -1.2, top + 0.3), (sx * 0.9, -1.2, top + 0.3)],
                              [(sx * 0.9, -1.2 - n * run - 0.1, -0.1), (sx * 1.08, -1.2 - n * run - 0.1, -0.1),
                               (sx * 1.08, -1.2 - n * run - 0.1, 0.45), (sx * 0.9, -1.2 - n * run - 0.1, 0.45)]]), STONE, top=WHITE)
        # Le château : trois étages en retrait, coiffés de toits bleu-gris.
        with k.at(0, 0.15):
            z = tier(k, 3.6, 2.1, 1.15, top)
            z = tier(k, 2.7, 1.7, 0.95, z)
            z = tier(k, 1.85, 1.3, 0.85, z, last=True)
            k.box(0.62, 0.08, 0.78, ROOF_DARK, y=-1.06, z=top)
            k.box(0.44, 0.06, 0.6, "wood", y=-1.09, z=top)
            for sx in (-1, 1):
                k.box(0.18, 0.06, 0.26, "window", x=sx * 1.05, y=-1.06, z=top + 0.48, bucket="glow")
            flag(k, 0, 0, h=1.1, color="#f2f7ff", z=z - 0.05, ground=False, s=1.2)
        # Tourelles d'angle.
        for sx in (-1, 1):
            k.box(0.56, 0.56, 0.8, WHITE, x=sx * 1.95, y=-1.02, z=top + 0.08)
            k.hip(0.84, 0.84, 0.5, ROOF, x=sx * 1.95, y=-1.02, z=top + 0.86, shade=(0.86, 1.12))
            k.box(0.14, 0.05, 0.22, PANE, x=sx * 1.95, y=-1.31, z=top + 0.4, shade=(1, 1))


def spire(k, x, y, r, h, banner=None):
    """Piton rocheux qui jaillit de la côte."""
    profile = [(r * 1.15, -0.7), (r * 0.9, h * 0.22), (r * 0.6, h * 0.55), (r * 0.3, h * 0.84), (0, h)]
    k.massif(profile, SPIRE, seg=7, rough=0.13, twist=0.4, x=x, y=y, top=SPIRE_TOP, ground=False)
    if banner:
        flag(k, x, y, h=0.8, color=banner, z=h - 0.08, ground=False)


def warship(k, x, y, z, rz=0.0, s=1.0):
    """Bâtiment de guerre gris, sans marque : proue vers +x."""
    with k.at(x, y, z=z, rz=rz, s=s, ground=False):
        k.add(hull_piece(2.7, 0.86, depth=0.3, free=0.36, bow=0.34, stern=0.3), "#8d97a6", top="#c9d0da")
        k.box(1.9, 0.6, 0.1, "#b9a98c", x=-0.05, z=0.3)
        k.box(0.62, 0.56, 0.34, WHITE, x=-0.88, z=0.38)
        k.box(0.7, 0.64, 0.07, ROOF, x=-0.88, z=0.72)
        for mx, mh in ((0.38, 2.0), (-0.36, 1.7)):
            k.cyl(0.04, 0.05, mh, "woodDark", seg=5, x=mx, z=0.35)
            k.box(0.06, 0.98, mh * 0.44, "#eef1f5", x=mx + 0.07, z=0.35 + mh * 0.42, shade=(0.9, 1.05))
            k.box(0.05, 1.08, 0.05, "woodDark", x=mx + 0.03, z=0.35 + mh * 0.88)


def build(k):
    q = -math.pi / 2
    k.ground(5.2, H, "#cdd3bf", shore="sand", cliff="rock", strata="rockDark", amp=(0.14, 0.3, 0.03), phase=(q, q, q), seg=40,
             rough=0.03, patch="grass", hills=[(5.2, -0.7, 0.8, 1.3), (-5.2, -0.7, 0.8, 1.3), (4.9, -2.9, 0.65, 1.2),
                                               (-4.9, -2.9, 0.65, 1.2)])
    # Les cornes débordent largement du rayon moyen : l'emprise réelle sert au cadrage et à l'échelle sur la carte.
    k.radius = 6.8

    # La baie : une nappe d'eau au ras des quais, ourlée d'une margelle claire.
    sections = [[(-w, y, z), (w, y, z), (w, y, z - 0.7), (-w, y, z - 0.7)] for y, w, z in BASIN]
    k.add(loft_piece(sections), BAY, ground=False, shade=(1, 1), jitter=0.0)
    for sx in (-1, 1):
        k.tube([(sx * w, y, 0.36) for y, w, z in BASIN[:7]], 0.075, PAVE, seg=4)
    k.tube([(-1.3, 0.25, 0.36), (1.3, 0.25, 0.36)], 0.075, PAVE, seg=4)
    for y, w, z in BASIN[:7]:
        k.reserve(0, y, w + 0.3)
        k.reserve(w * 0.5, y, w * 0.5 + 0.3)
        k.reserve(-w * 0.5, y, w * 0.5 + 0.3)

    # L'esplanade : deux terrasses dallées qui descendent du château à l'eau.
    k.prism([(-3.3, -0.7), (3.3, -0.7), (3.1, 0.9), (-3.1, 0.9)], 0.6, PAVE, z=H - 0.55, ground=False, shade=(0.96, 1.02))
    k.prism([(-3.0, 0.8), (3.0, 0.8), (2.6, 2.3), (-2.6, 2.3)], 0.9, STONE, z=H - 0.55, ground=False, top=PAVE)
    for i in range(3):
        k.box(1.5 - i * 0.2, 0.2, 0.1, PAVE, y=0.36 - i * 0.14, z=0.3, ground=False)
    for sx in (-1, 1):
        flag(k, sx * 2.5, 1.0, h=1.5, color="#f2f7ff" if sx < 0 else ROOF, z=0.6, ground=False)
        flag(k, sx * 1.5, 1.0, h=1.5, color=ROOF if sx < 0 else "#f2f7ff", z=0.6, ground=False)
    k.reserve(0, 0.8, 3.4)

    # Le quartier général, au fond.
    headquarters(k, 0, 3.75)
    k.reserve(0, 3.75, 3.0)

    # Les pitons qui l'encadrent, et ceux des pointes du croissant.
    for sx in (-1, 1):
        spire(k, sx * 3.05, 4.3, 0.85, 3.6)
        spire(k, sx * 3.7, 2.9, 1.0, 4.8, banner="#f2f7ff")
        spire(k, sx * 4.6, 2.0, 0.75, 2.9)
        spire(k, sx * 4.35, -4.05, 0.7, 2.6, banner=ROOF)
        spire(k, sx * 5.55, -3.35, 0.55, 1.7)
        k.reserve(sx * 4.35, -4.05, 0.9)
        k.reserve(sx * 5.55, -3.35, 0.7)

    # La ville blanche, en rangs sur les deux cornes.
    roofs = (ROOF, "#8fb4dc", "roofTeal", ROOF_DARK, "roofBlue")
    town = [(3.6, -0.35, 0.9), (3.75, -1.85, 0.85), (3.3, -3.05, 0.8), (5.2, -0.6, 0.85), (5.2, -2.3, 0.8)]
    for sx in (-1, 1):
        # Le rempart du large, sur le rebord de la corne.
        wall = [k.point(sx * math.radians(a), 0.9) for a in range(42, 118, 9)]
        rampart(k, wall, h=0.5, t=0.26, color=STONE, top=WHITE)
        for i, (x, y, s) in enumerate(town):
            house(k, sx * x, y, rz=-sx * 0.42, s=s, wall=WHITE, roof=roofs[(i + (sx > 0) * 2) % len(roofs)], chimney=i % 2 == 0)
            k.reserve(sx * x, y, 0.85)
        hall(k, sx * 4.25, 1.05, w=1.7, d=1.1, h=0.85, wall=WHITE, roof=ROOF, rz=-sx * 0.3)
        k.reserve(sx * 4.25, 1.05, 1.2)
        tower(k, sx * 2.95, -3.85, r=0.34, h=1.5, wall=WHITE, roof=ROOF_DARK, s=1.0)
        k.reserve(sx * 2.95, -3.85, 0.6)

    # Deux navires de guerre à quai dans la baie.
    warship(k, -1.55, -1.0, 0.4, rz=-math.pi / 2 + 0.25, s=0.8)
    warship(k, 1.5, -2.1, 0.39, rz=-math.pi / 2 - 0.3, s=0.8)

    # Un peu de verdure entre les maisons.
    k.scatter(12, 2.6, 6.8, 0.9, lambda x, y, i: tree(k, x, y, s=k.rand(0.7, 1.0), leaf="leaf" if i % 2 else "leafDark"))
    k.scatter(8, 2.6, 6.8, 0.7, lambda x, y, i: bush(k, x, y, s=k.rand(0.7, 1.0)))
