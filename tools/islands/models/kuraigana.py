"""Île de Kuraigana : sous un ciel bas, un grand château gothique d'ardoise sur son éperon rocheux, les ruines d'un royaume déchu, une forêt d'arbres tordus et un champ de tombes."""

import math

from lib import TAU, prism_piece
from motifs import cloud, crag, patch, path, pine, rock, tree

STONE = "#6c6f8e"  # murs du château
STONE_LIGHT = "#8d90b0"
STONE_DARK = "#454a63"
SLATE = "#2b3352"  # toits d'ardoise
SLATE_LIGHT = "#50609a"
CRAG = "#535a73"
CRAG_LIGHT = "#7d839d"
RUIN = "#a9a8c0"
RUIN_DARK = "#83829d"
MIST = "#c9cbdb"
BARK = "#30283a"
THORN = "#231d2e"
NIGHT = "#1b1826"

CX, CY = 0.0, 2.6  # le château
RISE = 1.72  # hauteur de l'éperon

CAMERA = {"zoom": 1.08, "look": 3.6}


def lancet(k, x, y, z, w=0.22, h=0.8, on=True):
    """Fenêtre en ogive plaquée sur une façade tournée vers le lecteur (sa face arrière est à y)."""
    pts = [(-w / 2, 0), (w / 2, 0), (w / 2, h * 0.66), (0, h), (-w / 2, h * 0.66)]
    k.add(prism_piece(pts, 0.07), "window" if on else NIGHT, x=x, y=y, z=z, rx=math.pi / 2, bucket="glow" if on else "lit",
          shade=(1, 1))


def spire(k, x, y, r, h, roof_h, z=0.0, seg=6, lit=None):
    """Tour élancée : fût mince, encorbellement, toit d'ardoise en aiguille. `lit` : fenêtre allumée (True) ou éteinte."""
    k.cyl(r * 0.88, r, h, STONE, seg=seg, x=x, y=y, z=z, top=STONE_LIGHT)
    k.cyl(r * 1.14, r * 0.92, 0.18, STONE_DARK, seg=seg, x=x, y=y, z=z + h - 0.12)
    k.cone(r * 1.3, roof_h, SLATE, seg=seg, x=x, y=y, z=z + h + 0.06, top=SLATE_LIGHT, shade=(0.84, 1.14))
    if lit is not None:
        lancet(k, x, y - r * 0.8, z + h * 0.7, w=r * 0.5, h=r * 1.5, on=lit)


def castle(k):
    """Le château, à poser dans un repère local : nef à haut toit, avant-corps, tours fines et donjon carré."""
    k.box(5.4, 3.4, 1.6, STONE_DARK, z=-1.2)
    # La nef et son toit raide.
    k.box(4.6, 2.0, 2.2, STONE, y=0.2, z=0.4, top=STONE_LIGHT)
    k.box(4.74, 2.14, 0.14, STONE_LIGHT, y=0.2, z=2.5)
    k.gable(4.8, 2.2, 1.8, SLATE, y=0.2, z=2.6, top=SLATE_LIGHT, shade=(0.84, 1.14))
    for wx, on in ((-1.85, True), (-1.25, False), (1.25, True), (1.85, False)):
        lancet(k, wx, -0.8, 1.0, w=0.26, h=1.25, on=on)
    for bx in (-1.55, 1.55):
        k.box(0.18, 0.3, 2.0, STONE_DARK, x=bx, y=-0.9, z=0.4)
    # L'avant-corps : le portail, une grande ogive, un pignon aigu.
    k.box(1.6, 0.9, 2.8, STONE, y=-1.05, z=0.4, top=STONE_LIGHT)
    k.box(1.74, 1.0, 0.14, STONE_LIGHT, y=-1.05, z=3.1)
    k.gable(1.7, 1.85, 1.6, "#343d63", y=-0.65, z=3.2, rz=math.pi / 2, top="#5c6dab", shade=(0.84, 1.14))
    lancet(k, 0, -1.5, 0.4, w=0.6, h=1.1, on=False)
    lancet(k, 0, -1.5, 1.85, w=0.36, h=1.0, on=True)
    # Les tours : deux devant, deux plus hautes derrière, deux fines contre le donjon.
    for sx in (-1, 1):
        spire(k, sx * 2.5, -0.95, 0.42, 3.7, 1.9, z=-0.4, lit=sx < 0)
        spire(k, sx * 2.3, 1.2, 0.44, 4.8, 2.1, z=-0.4, lit=False if sx < 0 else True)
        spire(k, sx * 1.15, 0.55, 0.27, 5.2, 1.5, z=0.4)
    # Le donjon carré, au centre.
    k.box(1.5, 1.5, 5.0, STONE, y=0.55, z=0.4, top=STONE_LIGHT)
    k.box(1.78, 1.78, 0.26, STONE_DARK, y=0.55, z=5.3)
    k.hip(1.9, 1.9, 2.6, SLATE, y=0.55, z=5.56, top=SLATE_LIGHT, shade=(0.84, 1.14))
    k.cyl(0.02, 0.035, 0.5, NIGHT, seg=4, y=0.55, z=8.1)
    lancet(k, 0, -0.2, 4.3, w=0.3, h=0.8, on=True)
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.cone(0.16, 0.75, SLATE, seg=4, x=sx * 0.8, y=0.55 + sy * 0.8, z=5.56, rz=math.pi / 4)


def thorn(k, x, y, s=1.0, d=1, rz=0.0):
    """Arbre géant, noir et sans feuilles, dont la cime s'enroule en crochet (vers +x si d = 1)."""
    with k.at(x, y, s=s, rz=rz):
        pts = [(0, 0, -0.4), (-0.35 * d, 0, 1.2), (-0.5 * d, 0, 2.4), (-0.3 * d, 0.05, 3.6), (0.3 * d, 0.05, 4.5), (1.0 * d, 0, 4.8),
               (1.55 * d, 0, 4.4), (1.6 * d, 0, 3.8), (1.25 * d, 0, 3.5), (1.0 * d, 0, 3.75)]
        k.tube(pts, [0.5, 0.44, 0.38, 0.31, 0.25, 0.19, 0.14, 0.1, 0.06, 0.0], THORN, seg=6, top="#40354f")
        # Deux branches-épines.
        k.tube([(-0.45 * d, 0, 2.0), (-1.1 * d, 0.1, 2.7), (-1.2 * d, 0.1, 3.5), (-0.95 * d, 0.1, 3.8)], [0.16, 0.12, 0.07, 0.0], THORN,
               seg=5)
        k.tube([(-0.3 * d, 0, 3.4), (-0.2 * d, -0.5, 4.2), (0.1 * d, -0.6, 4.9)], [0.13, 0.09, 0.0], THORN, seg=5)
        k.blob(0.6, CRAG, detail=1, rough=0.3, squash=(1.2, 1.2, 0.5), z=0.0)


def dead_tree(k, x, y, s=1.0):
    """Arbre mort aux branches crochues."""
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        k.tube([(0, 0, -0.2), (0.1, 0, 0.6), (-0.08, 0.06, 1.2), (0.12, 0, 1.8), (0.3, 0.05, 2.25)], [0.16, 0.13, 0.1, 0.06, 0.0], BARK,
               seg=5)
        k.tube([(0.06, 0, 0.75), (0.5, 0.1, 1.1), (0.8, 0.1, 1.6), (0.62, 0.1, 1.95)], [0.07, 0.055, 0.035, 0.0], BARK, seg=4)
        k.tube([(-0.05, 0.04, 1.15), (-0.45, -0.1, 1.45), (-0.7, -0.2, 2.0), (-0.48, -0.2, 2.3)], [0.06, 0.045, 0.03, 0.0], BARK, seg=4)
        k.tube([(0.05, 0.03, 1.5), (0.1, 0.4, 1.8), (0.0, 0.62, 2.3)], [0.05, 0.04, 0.0], BARK, seg=4)


def broken_wall(k, x, y, length, h, rz=0.0, t=0.32, color=RUIN):
    """Pan de mur écroulé : haut d'un côté, en gradins ébréchés de l'autre."""
    n = max(3, round(length / 0.42))
    pts = [(-length / 2, -0.4), (length / 2, -0.4)]
    for i in range(n, 0, -1):
        z = h * max(0.22, (i / n) ** 1.3 + k.rand(-0.12, 0.12))
        x0, x1 = -length / 2 + length * (i - 1) / n, -length / 2 + length * i / n
        pts += [(x1, z), (x0, z)]
    k.add(prism_piece(pts, t), color, x=x, y=y, rx=math.pi / 2, rz=rz, top=mix_light(color))


def mix_light(color):
    return "#c4c3d6" if color == RUIN else RUIN


def column(k, x, y, h, r=0.21, whole=False):
    with k.at(x, y):
        k.box(r * 2.9, r * 2.9, 0.34, RUIN_DARK, z=-0.16)
        k.cyl(r * 0.88, r, h, RUIN, seg=7, z=0.18, top="#c4c3d6")
        if whole:
            k.box(r * 2.7, r * 2.7, 0.18, RUIN_DARK, z=h + 0.18)


def fallen_column(k, x, y, length, rz, r=0.21):
    """Colonne abattue, brisée en deux tambours."""
    with k.at(x, y, rz=rz):
        k.cyl(r, r, length * 0.55, RUIN, seg=7, z=r * 0.9, rx=math.pi / 2)
        k.cyl(r * 0.92, r, length * 0.36, RUIN, seg=7, x=0.08, y=-length * 0.62, z=r * 0.9, rx=math.pi / 2, rz=0.3)


def broken_arch(k, x, y, rz=0.0, s=1.0):
    """Arche rompue : un pilier entier, l'amorce de la voûte, un pilier tronqué."""
    with k.at(x, y, rz=rz, s=s):
        k.box(0.42, 0.42, 2.0, RUIN, x=0.75, z=-0.3, top="#c4c3d6")
        k.box(0.42, 0.42, 1.2, RUIN, x=-0.75, z=-0.3)
        k.box(0.56, 0.56, 0.16, RUIN_DARK, x=0.75, z=1.62)
        k.torus(0.75, 0.2, RUIN, seg=14, tube_seg=4, a0=0.0, a1=2.15, z=1.78, rx=math.pi / 2)


def marker(k, x, y, kind=0):
    """Tombe sans nom : un pieu en croix, ou une lame plantée en terre."""
    with k.at(x, y, rz=k.rand(-0.5, 0.5), rx=k.rand(-0.16, 0.16), ry=k.rand(-0.22, 0.22), s=1.45):
        if kind == 0:
            k.box(0.075, 0.075, 0.78, "#cdc3bd", z=-0.12)
            k.box(0.42, 0.075, 0.075, "#cdc3bd", z=0.38)
        else:
            k.box(0.1, 0.045, 0.62, "#b9bfd2", z=-0.12, top="#e2e6f2")
            k.box(0.34, 0.08, 0.07, "#4b4660", z=0.5)
            k.box(0.07, 0.07, 0.2, "#4b4660", z=0.57)
        k.blob(0.2, "#6a6178", detail=1, rough=0.2, squash=(1.3, 1.0, 0.35), y=0.02, z=0.0)


def build(k):
    k.ground(7.3, 1.3, "#5a8a68", shore="#aaa9c0", cliff="#4b5069", strata="#7577a0", coves=[(1.2, 0.42)],
             amp=(0.07, 0.05, 0.035), phase=(4.4, 2.2, 4.0), patch="#6a5f8f", hills=[(CX, CY, 0.5, 3.4)], rough=0.14)

    # L'éperon rocheux et le château.
    k.massif([(3.5, -0.5), (3.2, 0.5), (2.95, 1.2), (2.8, 1.6), (2.6, RISE), (0, RISE + 0.03)], CRAG, seg=11, rough=0.09, twist=0.2,
             x=CX, y=CY, s=(1.25, 0.9, 1), top=CRAG_LIGHT)
    for dx, dy, r, h in ((-3.5, -2.3, 0.6, 2.3), (3.6, -2.1, 0.65, 2.7), (-2.3, -2.9, 0.45, 1.5), (2.4, -2.8, 0.4, 1.3), (-4.4, -0.6, 0.5, 2.0),
                         (4.4, -0.4, 0.5, 1.7)):
        crag(k, CX + dx, CY + dy, r=r, h=h, color=CRAG, top=CRAG_LIGHT, lean=-0.12 if dx < 0 else 0.12, seg=5)
        k.reserve(CX + dx, CY + dy, r + 0.1)
    base = k.height(CX, CY) + RISE - 0.3
    with k.at(CX, CY, z=base, ground=False):
        castle(k)
    for dx, r in ((0, 3.0), (-2.5, 2.0), (2.5, 2.0)):
        k.reserve(CX + dx, CY, r)

    # Le perron et l'escalier qui descend de l'éperon.
    top = base + 0.4
    k.box(1.5, 0.75, 1.0, RUIN_DARK, x=CX, y=CY - 2.05, z=top - 1.0, ground=False)
    y0, y1, n = CY - 2.4, -1.75, 8
    foot = k.height(CX, y1)
    for i in range(n):
        z = top + (foot - top) * (i + 1) / n
        k.box(1.3, (y0 - y1) / n + 0.02, z - foot + 0.5, RUIN_DARK if i % 2 else "#908fa9", x=CX, y=y0 + (y1 - y0) * (i + 0.5) / n,
              z=foot - 0.5, ground=False)
    path(k, [(0.0, -1.9), (-0.2, -3.2), (0.15, -4.6), (0.0, -5.9)], width=0.8, color="#8b89a4", step=0.6)
    for px, py in ((0.0, -1.2), (0.0, -2.0), (-0.2, -3.2), (0.15, -4.6), (0.0, -5.8)):
        k.reserve(px, py, 0.7)

    # Les arbres géants en crochet, de part et d'autre du château.
    thorn(k, -5.5, 1.5, s=1.3, d=1)
    thorn(k, 5.5, 1.7, s=1.2, d=-1)
    thorn(k, -3.3, 5.0, s=0.95, d=1, rz=0.5)
    thorn(k, 3.4, 5.1, s=1.0, d=-1, rz=-0.4)
    for tx, ty in ((-5.5, 1.5), (5.5, 1.7), (-3.3, 5.0), (3.4, 5.1)):
        k.reserve(tx, ty, 0.9)

    # Les ruines de la cité, à gauche de l'allée : murs écroulés, arche rompue, colonnade.
    broken_wall(k, -3.6, -1.2, 2.6, 1.9, rz=0.12)
    broken_wall(k, -4.75, -2.2, 1.9, 1.4, rz=math.pi / 2 + 0.1, color=RUIN_DARK)
    broken_arch(k, -2.3, -3.3, rz=0.25, s=1.05)
    for cx, cy, h, whole in ((-1.15, -1.9, 1.7, True), (-1.25, -3.0, 1.0, False), (-1.1, -4.2, 0.55, False)):
        column(k, cx, cy, h, whole=whole)
    fallen_column(k, -3.2, -2.3, 1.7, rz=1.1)
    for bx, by, bs in ((-3.9, -3.5, 0.5), (-2.7, -1.9, 0.4), (-4.2, -0.5, 0.45)):
        k.box(bs, bs * 0.8, bs * 0.6, RUIN, x=bx, y=by, z=-0.05, rz=k.rand(0, 1.5))
    for rx, ry, r in ((-3.6, -1.2, 1.5), (-4.75, -2.2, 1.1), (-2.3, -3.3, 1.2), (-1.2, -1.9, 0.5), (-1.25, -3.0, 0.5),
                      (-1.1, -4.2, 0.5), (-3.2, -2.6, 0.9)):
        k.reserve(rx, ry, r)
    # Quelques vestiges à droite aussi.
    column(k, 1.2, -1.9, 1.3)
    column(k, 1.25, -4.3, 0.7)
    broken_wall(k, 4.6, -0.2, 1.8, 1.5, rz=-0.3)
    for rx, ry, r in ((1.2, -1.9, 0.5), (1.25, -4.3, 0.5), (4.6, -0.2, 1.1)):
        k.reserve(rx, ry, r)

    # Le champ de tombes, à droite : des pieux en croix et des lames plantées.
    gx, gy = 2.9, -2.9
    patch(k, gx, gy, 1.75, "#4d475c", seg=10)
    spots = [(-1.05, -0.75), (-0.35, -0.95), (0.4, -0.85), (1.1, -0.6), (-1.2, 0.0), (-0.5, -0.15), (0.2, -0.1), (0.9, 0.1),
             (-0.9, 0.7), (-0.2, 0.6), (0.5, 0.7), (1.2, 0.8), (-0.4, 1.3), (0.4, 1.35)]
    for i, (dx, dy) in enumerate(spots):
        marker(k, gx + dx, gy + dy, kind=1 if i in (1, 4, 6, 10, 11) else 0)
    k.reserve(gx, gy, 1.95)

    # La forêt : troncs morts, arbres sombres, quelques sapins noirs.
    leaves = ("#2f6152", "#3b5a72", "#4b4a7c", "#2c6657")
    spots = [(-5.7, -0.9), (-4.6, -4.0), (-2.3, -5.3), (2.3, -5.4), (5.9, -0.9), (4.3, -4.6), (-6.2, 0.6), (6.3, 0.5), (-1.9, -0.9)]
    for i, (tx, ty) in enumerate(spots):
        if k.inside(tx, ty, 0.06) and k.free(tx, ty, 0.4):
            tree(k, tx, ty, s=k.rand(0.95, 1.3), leaf=leaves[i % 4], trunk=BARK)
            k.reserve(tx, ty, 0.5)
    k.scatter(10, 1.6, 6.5, 0.9, lambda x, y, i: dead_tree(k, x, y, s=k.rand(0.85, 1.25)))
    k.scatter(5, 2.0, 6.5, 0.8, lambda x, y, i: pine(k, x, y, s=k.rand(0.9, 1.3), leaf="#27504c", trunk=BARK))
    k.scatter(4, 1.5, 6.2, 0.7, lambda x, y, i: rock(k, x, y, s=k.rand(0.5, 0.9), color=MIST))

    # Rochers pâles au pied de la falaise, nappes de brume au ras de l'eau et sur la lande.
    for a, r, h in ((0.35, 0.5, 1.5), (2.1, 0.6, 2.0), (2.9, 0.45, 1.3), (3.9, 0.6, 1.9), (4.8, 0.5, 1.4), (5.7, 0.45, 1.2)):
        x, y = k.point(a, k.rand(1.05, 1.12))
        crag(k, x, y, r=r, h=h, color="#9a9cb4", top=MIST, lean=k.rand(-0.15, 0.15), ground=False, z=-0.2)
    for a, t, s in ((0.7, 1.13, 0.9), (5.3, 1.12, 1.0), (1.75, 1.12, 0.9), (4.4, 1.12, 0.9)):
        fx, fy = k.point(a, t)
        cloud(k, fx, fy, 0.15, s=s, color=MIST, n=3)
    for fx, fy, s in ((1.3, -5.3, 0.65), (-4.3, -3.9, 0.6), (4.9, -1.6, 0.6)):
        cloud(k, fx, fy, k.height(fx, fy) + 0.28, s=s, color=MIST, n=3)

    # Le ciel bas : deux nuages gris accrochés aux tours.
    for fx, fy, fz, s in ((-4.7, 3.2, 9.4, 1.5), (4.5, 3.5, 8.7, 1.3)):
        cloud(k, fx, fy, fz, s=s, color="#8587a3", n=4)
