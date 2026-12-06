"""Village de Sirop : un hameau tranquille au pied de la colline, le grand manoir blanc et son jardin clos, la pente d'herbe qui descend à la mer."""

import math

from lib import TAU, loft_piece
from motifs import boat, bush, fence, flowers, house, patch, path, rock, tree, well

SLOPE = -0.95
CAMERA = {"zoom": 1.08}
WHITE = "#f4f1e8"
TRIM = "#d8d1c0"
SLATE = "#2f8f8a"
STONE = "#c4bcab"
HEDGE = "#2f7a45"


def strand(k, a0, a1, n=10):
    """Liseré de sable au bas de la pente d'herbe."""
    sections = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        ox, oy = k.point(a, 1.03)
        section = [(ox, oy, -0.5), (ox, oy, -0.05)]
        for t in (0.985, 0.955, 0.925, 0.9):
            x, y = k.point(a, t)
            section.append((x, y, k.height(x, y) + (0.035 if t > 0.9 else 0.0)))
        ix, iy = k.point(a, 0.9)
        section.append((ix, iy, -0.5))
        sections.append(section)
    k.add(loft_piece(sections), "sand", ground=False, shade=(0.96, 1.04))


def slope_path(k, a, t0, t1, width=0.42, n=6, color="sandDeep"):
    """Sentier qui descend la pente, du plateau à la grève (les plaques de `path` s'arrêtent au bord du plateau)."""
    nx, ny = math.cos(a) * width / 2, math.sin(a) * width / 2
    sections = []
    for i in range(n + 1):
        x, y = k.point(a, t0 + (t1 - t0) * i / n)
        zl, zr = k.height(x - nx, y - ny) + 0.035, k.height(x + nx, y + ny) + 0.035
        sections.append([(x - nx, y - ny, zl), (x + nx, y + ny, zr), (x + nx, y + ny, zr - 0.35), (x - nx, y - ny, zl - 0.35)])
    k.add(loft_piece(sections), color, ground=False, shade=(1, 1), jitter=0.03)


def poplar(k, x, y, s=1.0, leaf="leaf"):
    """Arbre d'allée, haut et étroit."""
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        k.cyl(0.07, 0.1, 0.5, "wood", seg=5, z=-0.15)
        k.blob(0.42, leaf, detail=2, rough=0.22, squash=(0.9, 0.9, 1.75), z=0.95)


def window_row(k, xs, y, z, w=0.2, h=0.3):
    for x in xs:
        k.box(w, 0.06, h, "window", x=x, y=y, z=z, bucket="glow")


def manor(k, x, y):
    """Le manoir : corps central, deux ailes, toits d'ardoise verte, jardin clos de haies et portail."""
    with k.at(x, y):
        # La terrasse, tenue par un mur de pierre.
        k.box(7.0, 4.7, 2.4, STONE, y=-0.1, z=-2.2, shade=(0.8, 1.02))
        k.box(6.8, 4.5, 0.07, "grassLight", y=-0.1, z=0.2, shade=(1, 1))
        with k.at(0, 1.05, z=0.27):
            # Corps central.
            k.box(3.1, 1.7, 2.0, WHITE)
            k.box(3.18, 1.78, 0.08, TRIM, z=0.98)
            k.hip(3.5, 2.1, 0.95, SLATE, ridge=1.7, z=2.0, shade=(0.84, 1.1))
            # Ailes.
            for sx in (-1, 1):
                k.box(1.5, 1.45, 1.5, WHITE, x=sx * 2.25, y=-0.15)
                k.hip(1.8, 1.75, 0.75, SLATE, ridge=0.25, x=sx * 2.25, y=-0.15, z=1.5, shade=(0.84, 1.1))
                window_row(k, (sx * 2.25 - 0.35, sx * 2.25 + 0.35), -0.88, 0.25)
                window_row(k, (sx * 2.25 - 0.35, sx * 2.25 + 0.35), -0.88, 0.95, h=0.26)
                k.box(0.2, 0.2, 0.6, TRIM, x=sx * 1.0, y=0.3, z=2.45)
            # Avant-corps à fronton, perron à colonnes.
            k.box(1.15, 0.5, 2.25, WHITE, y=-1.0)
            k.gable(0.9, 1.4, 0.62, SLATE, y=-0.9, z=2.25, rz=math.pi / 2, shade=(0.84, 1.1))
            k.box(0.4, 0.06, 0.62, "woodDark", y=-1.26)
            k.box(0.3, 0.06, 0.34, "window", y=-1.26, z=1.3, bucket="glow")
            k.box(1.3, 0.5, 0.08, TRIM, y=-1.45, z=0.8)
            for sx in (-0.55, 0.55):
                k.cyl(0.055, 0.055, 0.8, TRIM, seg=6, x=sx, y=-1.62)
            k.box(1.3, 0.55, 0.1, STONE, y=-1.45, z=-0.04)
            window_row(k, (-1.2, -0.82, 0.82, 1.2), -0.86, 0.25)
            window_row(k, (-1.2, -0.82, 0.82, 1.2), -0.86, 1.25, h=0.34)
            # Façade arrière.
            window_row(k, (-1.0, -0.35, 0.35, 1.0), 0.86, 1.25, h=0.34)
            window_row(k, (-2.25, 2.25), 0.58, 0.75)
            # Lanterneau.
            k.cyl(0.3, 0.32, 0.5, WHITE, seg=6, z=2.75)
            k.cone(0.42, 0.6, SLATE, seg=6, z=3.25)
            k.ball(0.07, "gold", z=3.82)
        with k.at(0, 0, z=0.27):
            # Allée du jardin, haies, portail.
            k.box(0.7, 2.0, 0.04, "sandDeep", y=-1.45, shade=(1, 1))
            for sx in (-1, 1):
                k.box(2.75, 0.3, 0.42, HEDGE, x=sx * 1.9, y=-2.3)
                k.box(0.3, 2.1, 0.42, HEDGE, x=sx * 3.2, y=-1.35)
                k.box(0.26, 0.26, 0.85, WHITE, x=sx * 0.5, y=-2.3)
                k.ball(0.14, TRIM, x=sx * 0.5, y=-2.3, z=0.85)
                # Topiaires et massifs.
                k.cone(0.26, 0.75, HEDGE, seg=6, x=sx * 1.1, y=-1.55)
                k.blob(0.3, HEDGE, detail=1, rough=0.12, x=sx * 2.2, y=-1.55, z=0.24)
                flowers(k, sx * 1.65, -1.0, r=0.35, colors=("#f4a6c0", "#f2f7ff", "#ffd98a"), n=5)
            for bx in (-0.3, -0.1, 0.1, 0.3):
                k.box(0.035, 0.035, 0.6, "roofDark", x=bx, y=-2.3)
            k.box(0.75, 0.04, 0.04, "roofDark", y=-2.3, z=0.56)
        # Perron vers le village.
        for i in range(4):
            k.box(1.0, 0.3, 0.3, STONE, y=-2.55 - 0.26 * i, z=-0.05 - 0.2 * i)


def build(k):
    k.ground(7.5, 1.5, "grass", shore="#9ccc74", cliff="rock", strata="rockDark", coves=[(SLOPE, 0.62)], beach=0.24,
             amp=(0.05, 0.08, 0.04), phase=(1.57, 1.57, 1.0), hills=[(0.6, 1.8, 1.9, 3.7)], patch="grassLight")
    strand(k, SLOPE - 0.36, SLOPE + 0.36)
    slope_path(k, SLOPE, 0.57, 0.93, n=8)

    # Le manoir, sur la colline.
    mx, my = 0.6, 1.9
    manor(k, mx, my)
    k.reserve(mx, my, 2.6)
    for sx in (-1.9, 1.9):
        k.reserve(mx + sx, my + 0.9, 2.3)
        k.reserve(mx + sx, my - 1.3, 2.2)
    k.reserve(mx, my - 3.2, 1.3)

    # L'allée bordée d'arbres, du portail au village, puis vers la pente.
    sx, sy = k.point(SLOPE, 0.57)
    drive = [(mx, my - 3.5), (0.3, -2.0), (-0.9, -2.9), (-2.4, -3.1)]
    path(k, drive, width=0.5)
    path(k, [(-2.4, -3.1), (-3.6, -2.6), (sx, sy)], width=0.42)
    for i, (px, py) in enumerate(((1.35, -1.5), (-0.2, -1.4), (1.1, -2.5), (-0.6, -2.1))):
        poplar(k, px, py, s=k.rand(0.95, 1.1), leaf="leaf" if i % 2 else "leafDark")
        k.reserve(px, py, 0.5)
    for px, py in drive:
        k.reserve(px, py, 0.5)

    # Le village.
    roofs = ("roofBlue", "roofRed", "roofOrange", "roofBlue", "roofRed", "roofOrange")
    homes = [(-3.4, -1.2, 0.45, 1.0), (-1.9, -1.9, 0.2, 0.95), (-0.6, -3.6, 0.05, 1.0), (-1.5, -5.0, 0.25, 0.9),
             (1.1, -4.3, -0.15, 0.95), (2.6, -5.0, -0.25, 0.85)]
    for i, (x, y, rz, s) in enumerate(homes):
        house(k, x, y, rz=rz, s=s, roof=roofs[i], wall="wall" if i % 2 else "wallWarm", beams="wood" if i % 3 == 0 else None)
        k.reserve(x, y, 0.9 * s)
    well(k, -2.4, -3.1, s=0.9)
    k.reserve(-2.4, -3.1, 0.7)

    # Champs et clôtures.
    patch(k, 4.2, -2.1, 1.25, "#d9c765", squash=0.7, rz=0.3, seg=6)
    patch(k, 3.8, -3.6, 1.0, "#a9cf62", squash=0.7, rz=0.2, seg=6)
    fence(k, [(2.7, -1.1), (5.1, -1.0), (5.2, -2.9), (4.4, -4.1), (2.6, -3.8)], closed=True)
    for hx, hy in ((3.6, -1.9), (4.6, -2.4)):
        k.cyl(0.22, 0.22, 0.4, "#e3c66a", seg=8, x=hx, y=hy, z=0.25, rx=math.pi / 2, rz=k.rand(0, 3))
    k.reserve(4.1, -2.6, 2.2)
    fence(k, [(-4.6, 0.2), (-3.0, 0.5), (-2.4, 1.6)])

    # Barque échouée au bas de la pente.
    bx, by = k.point(SLOPE + 0.2, 1.04)
    boat(k, bx, by, rz=SLOPE + 0.5, s=0.85, mast=False)

    # Bois autour du manoir, buissons, rochers au pied des falaises.
    def wood(x, y, i):
        tree(k, x, y, s=k.rand(0.85, 1.25), leaf="leaf" if i % 3 else "leafDark")

    k.scatter(6, 3.5, 6.9, 0.95, wood, sector=(1.5, 2.7))
    k.scatter(7, 3.5, 6.9, 0.95, wood, sector=(3.6, 4.7))
    k.scatter(14, 2.5, 6.9, 0.95, wood)
    k.scatter(9, 1.0, 6.6, 0.7, lambda x, y, i: bush(k, x, y, s=k.rand(0.7, 1.1)))
    k.scatter(4, 1.0, 6.0, 0.9, lambda x, y, i: flowers(k, x, y, r=0.4))
    for a in (0.2, 1.2, 2.1, 3.0, 4.0, 5.7):
        x, y = k.point(a, 1.05)
        rock(k, x, y, s=k.rand(0.9, 1.5), color="rock", ground=False, z=-0.1)
