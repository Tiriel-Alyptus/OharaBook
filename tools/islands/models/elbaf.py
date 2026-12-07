"""Elbaf : le pays des géants — un arbre-monde colossal aux frondaisons étagées, des villages vikings à son pied et sur ses branches basses, des drakkars sur la grève."""

import math

from lib import TAU, lathe_piece, loft_piece
from motifs import bush, chevron_piece, flag, patch, path, pine, rock, tree

BARK = "#7c4f33"
BARK_LIGHT = "#b98456"
TIMBER = "#9a6a43"
BEAM = "#e2b06c"
ROOF = "#2f4372"
ROOF_ALT = "#6a3340"
STONE = "#8f97a8"
SHIELDS = ("roofRed", "gold", "roofBlue", "wall")

# Pied de l'arbre-monde.
TX, TY = 0.3, 1.6
ROOT_A0 = -0.3 * math.pi
COVE = -0.75

CAMERA = {"zoom": 1.1, "look": 5.0}


def trunk_piece(profile, seg=15, lobes=5):
    """Fût à contreforts : un tour dont la section se creuse en lobes, très marqués au pied, effacés en montant."""
    piece = lathe_piece(profile, seg)
    top = profile[-1][1]
    for v in piece.verts:
        if math.hypot(v.x, v.y) < 1e-6:
            continue
        t = min(1.0, max(0.0, v.z / top))
        f = 1 + (0.3 * (1 - t) ** 2.2 + 0.04) * math.cos(lobes * math.atan2(v.y, v.x))
        v.x *= f
        v.y *= f
    return piece


def canopy(k, x, y, z, ring, n, r, color, top, squash=0.52, a0=0.0, core=True):
    """Un étage de feuillage : une couronne de grosses boules aplaties."""
    if core:
        k.blob(r * 1.15, color, detail=2, rough=0.2, squash=(1.1, 1.1, squash), x=x, y=y, z=z + 0.15, ground=False, top=top,
               shade=(0.66, 1.08))
    for i in range(n):
        a = a0 + i / n * TAU
        rr = r * k.rand(0.9, 1.1)
        k.blob(rr, color, detail=2, rough=0.22, squash=(1.15, 1.15, squash), x=x + math.cos(a) * ring, y=y + math.sin(a) * ring,
               z=z + k.rand(-0.2, 0.2), ground=False, top=top, shade=(0.66, 1.08), rz=k.rand(0, TAU), jitter=0.1)


def longhouse(k, x, y, rz=0.0, s=1.0, roof=ROOF, z=0.0, ground=True, side=1, crest="roofRed"):
    """Maison longue : murs bas en rondins, haut toit sombre, poutres croisées aux pignons. Le pignon regarde le lecteur."""
    gw, length, h, rh, over = 1.5, 2.6, 0.45, 1.4, 0.16
    with k.at(x, y, z=z, rz=rz, s=s, ground=ground):
        k.box(gw, length, h + 0.4, TIMBER, z=-0.4)
        k.gable(length, gw, rh * gw / (gw + 2 * over), TIMBER, z=h, rz=math.pi / 2)
        k.add(chevron_piece(length + 0.3, gw + 2 * over, rh, 0.11), roof, z=h - 0.07, rz=math.pi / 2, shade=(0.84, 1.12))
        # Poutres croisées, qui dépassent le faîtage.
        for py in (-length / 2 - 0.15, length / 2 + 0.15):
            for sx in (-1, 1):
                x0, z0 = sx * (gw / 2 + over + 0.05), h - 0.1
                x1, z1 = -sx * 0.3, h + rh + 0.38
                k.tube([(x0, py, z0), (x1, py, z1)], 0.065, BEAM, seg=4)
        k.box(0.4, 0.08, 0.58, "woodDark", y=-length / 2)
        k.box(0.22, 0.08, 0.22, "window", y=-length / 2, z=h + 0.3, bucket="glow")
        k.cyl(0.19, 0.19, 0.07, crest, seg=8, y=-length / 2 - 0.02, z=h + 0.86, rx=math.pi / 2)
        k.cyl(0.07, 0.07, 0.1, "gold", seg=6, y=-length / 2 - 0.02, z=h + 0.86, rx=math.pi / 2)
        # Boucliers accrochés au mur.
        for i in range(4):
            k.cyl(0.15, 0.15, 0.06, SHIELDS[i % 4], seg=6, x=side * (gw / 2 + 0.02), y=(i - 1.5) * 0.56, z=0.26,
                  ry=side * math.pi / 2)
    if ground:
        k.reserve(x, y, 1.35 * s)


def rune_stone(k, x, y, h=1.3, rz=0.0):
    """Pierre levée, une rainure de lumière en guise de runes."""
    with k.at(x, y, rz=rz):
        k.lathe([(0.32, -0.25), (0.28, h * 0.7), (0.18, h * 0.95), (0.0, h)], "#6f7789", seg=5, s=(1, 0.55, 1), top="#a2aaba")
        k.box(0.06, 0.06, h * 0.42, "#8ff0ff", y=-0.13, z=h * 0.22, bucket="glow")


def longship(k, x, y, rz=0.0, s=1.0, stripe="roofRed", z=0.04, rx=0.0):
    """Drakkar : coque relevée aux deux bouts, proue à tête de dragon, voile rayée, boucliers au plat-bord. Proue vers +x."""
    length, width = 3.6, 0.95
    with k.at(x, y, z=z, rz=rz, rx=rx, s=s, ground=False):
        sections = []
        for u, wide, lift in ((-0.5, 0.06, 0.6), (-0.4, 0.55, 0.2), (-0.18, 1.0, 0.0), (0.18, 1.0, 0.0), (0.4, 0.55, 0.2),
                              (0.5, 0.06, 0.6)):
            px, hw, end = u * length, wide * width / 2, abs(u) * 2
            sections.append([(px, -hw, 0.26 + lift), (px, -hw * 0.7, -0.12 + 0.2 * end), (px, 0, -0.3 + 0.28 * end),
                             (px, hw * 0.7, -0.12 + 0.2 * end), (px, hw, 0.26 + lift)])
        k.add(loft_piece(sections), "wood", top="woodDark")
        # Cou et tête du dragon, queue enroulée à la poupe.
        bow = length / 2
        k.tube([(bow - 0.08, 0, 0.7), (bow + 0.14, 0, 1.15), (bow + 0.08, 0, 1.55), (bow + 0.26, 0, 1.78)], [0.11, 0.09, 0.08, 0.07],
               "woodDark", seg=5)
        k.box(0.4, 0.17, 0.19, "gold", x=bow + 0.4, z=1.7, ry=0.25)
        for sy in (-1, 1):
            k.cone(0.04, 0.2, "wall", seg=4, x=bow + 0.26, y=sy * 0.06, z=1.86, ry=-0.5)
        k.tube([(-bow + 0.08, 0, 0.7), (-bow - 0.12, 0, 1.1), (-bow - 0.04, 0, 1.45), (-bow + 0.16, 0, 1.5)],
               [0.11, 0.09, 0.07, 0.03], "woodDark", seg=5)
        # Mât, vergue et voile à bandes.
        k.cyl(0.045, 0.06, 2.2, "woodDark", seg=5, z=0.1)
        k.tube([(0, -0.8, 2.12), (0, 0.8, 2.12)], 0.035, "woodDark", seg=4)
        for i in range(5):
            k.box(0.06, 0.3, 1.2, stripe if i % 2 == 0 else "wall", x=0.07, y=(i - 2) * 0.3, z=0.9, shade=(0.9, 1.06), jitter=0.0)
        for i in range(4):
            for sy in (-1, 1):
                k.cyl(0.14, 0.14, 0.05, SHIELDS[(i + (sy > 0)) % 4], seg=6, x=(i - 1.5) * 0.52, y=sy * (width / 2 + 0.02), z=0.3,
                      rx=-sy * math.pi / 2)


def snow_rock(k, x, y, r, h):
    """Rocher coiffé de neige."""
    profile = [(r * 1.15, -0.4), (r, h * 0.2), (r * 0.72, h * 0.62), (r * 0.4, h * 0.9), (0, h)]
    k.massif(profile, "#565a6b", seg=7, rough=0.16, x=x, y=y, top="#8a8fa3", cap=("snow", 0.6))
    k.reserve(x, y, r * 1.1)


def world_tree(k):
    """L'arbre-monde : fût à contreforts, racines, branches maîtresses et trois étages de feuillage."""
    base = k.height(TX, TY)
    with k.at(TX, TY):
        profile = [(3.0, -0.7), (2.45, 0.25), (1.95, 1.3), (1.62, 3.0), (1.46, 4.8), (1.4, 6.6), (1.6, 7.9), (1.9, 8.9)]
        k.add(trunk_piece(profile), BARK, rz=ROOT_A0, top=BARK_LIGHT, shade=(0.8, 1.04), jitter=0.0)
        # Porte et fenêtres, entre deux contreforts.
        k.box(0.74, 0.5, 1.15, "woodDark", y=-1.62, z=-0.1)
        k.box(0.9, 0.44, 0.12, BEAM, y=-1.6, z=1.05)
        for wx, wz in ((-0.3, 2.3), (0.35, 3.3), (-0.15, 4.5)):
            k.box(0.26, 0.3, 0.36, "window", x=wx, y=-1.28, z=wz, bucket="glow")
        # Branches maîtresses, vers la première couronne.
        for i in range(5):
            a = 0.4 + i / 5 * TAU
            c, s = math.cos(a), math.sin(a)
            k.tube([(c * 0.6, s * 0.6, 6.7), (c * 2.0, s * 2.0, 7.8), (c * 3.0, s * 3.0, 8.7)], [0.7, 0.5, 0.3], BARK, seg=6)
    # Racines : elles courent sur le sol puis s'y enfoncent.
    for i, reach in enumerate((4.2, 3.8, 3.2, 3.8, 4.2)):
        a = ROOT_A0 + i / 5 * TAU
        c, s = math.cos(a), math.sin(a)
        pts = []
        for d, lift in ((1.9, 1.0), (0.55 * reach + 0.5, 0.42), (0.82 * reach, 0.08), (reach, -0.5)):
            px, py = TX + c * d, TY + s * d
            pts.append((px, py, max(k.height(px, py), 0.2) + lift))
        k.tube(pts, [0.78, 0.56, 0.34, 0.0], BARK, seg=6)
    k.reserve(TX, TY, 3.2)
    # Trois étages de feuillage, de plus en plus étroits.
    canopy(k, TX, TY, base + 8.9, 3.2, 7, 2.15, "#37924f", "#7fcf66", a0=0.4)
    canopy(k, TX, TY, base + 10.8, 1.75, 5, 1.9, "#49ab58", "#a2e070", a0=1.0)
    canopy(k, TX, TY, base + 12.3, 0.7, 3, 1.5, "#62c05e", "#c6ee82", squash=0.62, a0=0.2, core=False)
    return base


def bough(k, base, path_pts, s=0.66, rz=0.0, roof=ROOF, side=1):
    """Branche basse qui porte un hameau : plancher, maison longue, touffe de feuillage au bout."""
    pts = [(TX + x, TY + y, base + z) for x, y, z in path_pts]
    k.tube(pts, [0.8, 0.62, 0.5, 0.3], BARK, seg=6)
    ex, ey, ez = pts[2]
    k.cyl(1.3, 1.15, 0.24, "woodDark", seg=9, x=ex, y=ey, z=ez + 0.36, ground=False, top=TIMBER)
    longhouse(k, ex, ey - 0.1, rz=rz, s=s, roof=roof, z=ez + 0.6, ground=False, side=side)
    fx, fy, fz = pts[3]
    k.blob(1.15, "#3c9a55", detail=2, rough=0.24, squash=(1.1, 1.1, 0.6), x=fx, y=fy, z=fz + 0.3, ground=False, top="#86d268",
           shade=(0.7, 1.08))
    # Lanterne pendue sous le plancher.
    k.tube([(ex, ey - 0.9, ez + 0.4), (ex, ey - 0.9, ez - 0.25)], 0.02, "woodDark", seg=4)
    k.ball(0.11, "window", x=ex, y=ey - 0.9, z=ez - 0.34, ground=False, bucket="glow")


def build(k):
    k.ground(7.5, 1.0, "grass", shore="sand", cliff="rock", strata="rockDark", coves=[(COVE, 0.6)], patch="grassLight",
             hills=[(TX, TY, 0.7, 3.6)], amp=(0.07, 0.05, 0.04), phase=(2.2, 0.6, 3.4))

    base = world_tree(k)
    bough(k, base, [(-1.0, -0.4, 3.4), (-2.4, -1.2, 4.0), (-3.8, -2.2, 4.2), (-4.9, -2.3, 4.7)], rz=0.35, side=-1)
    bough(k, base, [(1.0, -0.2, 4.4), (2.5, -0.9, 5.0), (4.0, -1.7, 5.2), (5.1, -1.6, 5.7)], rz=-0.35, roof=ROOF_ALT)

    # Le village au pied de l'arbre : la grande halle, les maisons longues, le feu sur la place.
    longhouse(k, -2.3, -2.9, rz=0.4, s=1.3, side=-1)
    longhouse(k, 2.7, -2.5, rz=-0.45, s=1.0, roof=ROOF_ALT, crest="gold")
    longhouse(k, 0.9, -5.1, rz=0.15, s=0.85, side=-1, crest="roofTeal")
    longhouse(k, -5.0, 0.2, rz=0.8, s=0.85, roof=ROOF_ALT, side=-1, crest="gold")
    patch(k, 0.5, -3.1, 0.9, "sandDeep", seg=9)
    with k.at(0.5, -3.1):
        for a in (0.0, 1.05, 2.1):
            k.box(0.6, 0.1, 0.1, "woodDark", z=0.04, rz=a)
        k.cone(0.2, 0.5, "roofOrange", seg=5, z=0.08, bucket="glow")
    k.reserve(0.5, -3.1, 1.0)
    path(k, [(0.5, -3.1), (0.4, -1.8), (0.3, -0.6)])
    path(k, [(0.5, -3.1), (-0.6, -4.6), (-2.2, -5.2)])
    # Une épée de géant plantée en terre, et deux bannières.
    with k.at(2.8, -4.6, rz=0.35, ry=0.14):
        k.box(0.3, 0.08, 1.65, "#c3ccdb", z=-0.25, top="#f1f5fb")
        k.box(0.92, 0.14, 0.14, "gold", z=1.4)
        k.box(0.12, 0.12, 0.5, "woodDark", z=1.54)
        k.ball(0.11, "gold", z=2.08)
    k.reserve(2.8, -4.6, 0.7)
    flag(k, -0.7, -1.6, h=1.7, color="roofRed", s=1.4, rz=0.2)
    flag(k, -1.4, -5.3, h=1.6, color="gold", s=1.3, rz=-0.2)

    # Le cercle de pierres levées.
    sx, sy = 4.5, -3.3
    patch(k, sx, sy, 1.25, "#9aa27f", seg=9)
    for i in range(5):
        a = -0.2 + i / 5 * TAU
        rune_stone(k, sx + math.cos(a) * 0.95, sy + math.sin(a) * 0.95, h=k.rand(1.1, 1.5), rz=a + math.pi / 2)
    rune_stone(k, sx, sy, h=1.9)
    k.reserve(sx, sy, 1.5)

    # Deux drakkars : l'un à flot, l'autre tiré sur la grève, proue vers le village.
    inland = math.pi / 2 + COVE
    x, y = k.point(COVE - 0.3, 1.07)
    longship(k, x, y, rz=inland + 0.05)
    x, y = k.point(COVE + 0.12, 0.93)
    longship(k, x, y, rz=inland + 0.1, s=0.9, stripe="roofBlue", z=k.height(x, y) + 0.22, rx=0.12)
    k.reserve(*k.point(COVE, 0.8), 1.6)

    # Rochers enneigés, derrière.
    for x, y, r, h in ((-5.0, 3.9, 1.0, 2.6), (5.3, 3.9, 1.05, 2.9), (-6.1, 2.0, 0.7, 1.7), (6.3, 1.7, 0.75, 1.9), (-3.0, 5.7, 0.8, 2.0),
                       (2.4, 6.2, 0.65, 1.8)):
        snow_rock(k, x, y, r, h)

    # Petits arbres (à l'échelle des géants), sapins au fond, buissons et rochers.
    k.scatter(10, 3.0, 6.8, 0.9, lambda x, y, i: pine(k, x, y, s=k.rand(0.7, 1.0), snow="snow"), sector=(1.7, 4.6))
    k.scatter(12, 2.0, 6.8, 0.8, lambda x, y, i: tree(k, x, y, s=k.rand(0.5, 0.75), leaf="leaf" if i % 2 else "leafDark"))
    k.scatter(8, 1.5, 6.8, 0.7, lambda x, y, i: bush(k, x, y, s=k.rand(0.6, 0.9)))
    k.scatter(4, 2.5, 6.6, 0.8, lambda x, y, i: rock(k, x, y, s=k.rand(0.5, 0.9), color=STONE))
    for a in (0.3, 1.2, 2.0, 3.9, 4.6):
        x, y = k.point(a, 1.06)
        rock(k, x, y, s=k.rand(0.9, 1.5), color="rock", ground=False, z=-0.1)
