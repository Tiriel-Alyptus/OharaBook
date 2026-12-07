"""Thriller Bark : un navire-île ceint d'une muraille sombre à la porte en gueule de monstre, sa forêt morte, son cimetière, le manoir gothique à la très haute tour et le grand mât à la voile en lambeaux."""

import math

from lib import TAU, Piece, prism_piece
from motifs import cloud, patch, path, rock, tree

STONE = "#7a76a2"
STONE_DARK = "#4a4569"
WALL = "#9892b8"
ROOF = "#5a3b8c"
ROOF_DARK = "#3f2c66"
ROOF_LIGHT = "#7a57bd"
BARK = "#3a2c3c"
SAIL = "#372c58"
FOG = "#c3bfd6"
BONE = "#f1ebd9"

H = 1.3  # hauteur du pont (le plateau)
GATE = 0.3  # demi-ouverture de la muraille, devant

CAMERA = {"zoom": 1.16, "look": 4.0}


def wall_piece(k, a0, a1, r_out, thick, z0, z1, steps):
    """Pan de muraille qui suit la rive, de l'angle a0 à a1 : un anneau ouvert, fermé aux deux bouts."""
    verts, faces = [], []
    for i in range(steps + 1):
        a = a0 + (a1 - a0) * i / steps
        rr = k.shore(a) * r_out
        for r, z in ((rr, z0), (rr, z1), (rr - thick, z1), (rr - thick, z0)):
            verts.append((math.sin(a) * r, -math.cos(a) * r, z))
    for i in range(steps):
        for j in range(4):
            j2 = (j + 1) % 4
            faces.append((i * 4 + j, (i + 1) * 4 + j, (i + 1) * 4 + j2, i * 4 + j2))
    faces.append((0, 1, 2, 3))
    faces.append(tuple(reversed(range(steps * 4, steps * 4 + 4))))
    return Piece(verts, faces)


def spire(k, x, y, r, h, roof_h, z=0.0, wall=WALL, roof=ROOF, seg=6, lit=True):
    """Tourelle gothique : fût mince, toit en aiguille."""
    k.cyl(r * 0.9, r, h, wall, seg=seg, x=x, y=y, z=z)
    k.cone(r * 1.25, roof_h, roof, seg=seg, x=x, y=y, z=z + h, shade=(0.86, 1.12))
    if lit:
        k.box(r * 0.5, 0.06, r * 0.9, "window", x=x, y=y - r * 0.93, z=z + h * 0.68, bucket="glow")


def tattered_sail(k, z, width, drop, lengths, color, y=-0.22, billow=0.3):
    """Voile en lambeaux : entière en haut (sur `drop`), déchirée en laizes inégales et pointues en bas, bombée vers le lecteur."""
    n = len(lengths)
    w = width / n
    for i, length in enumerate(lengths):
        u = (i + 0.5) / n
        a, b, c = w * 0.5, w * k.rand(0.3, 0.42), w * k.rand(0.3, 0.42)
        pts = [(-a, 0), (-a, -drop), (-b, -drop - 0.12), (-b, -length + k.rand(0.3, 0.7)), (k.rand(-0.25, 0.25) * w, -length),
               (c, -length + k.rand(0.3, 0.7)), (c, -drop - 0.12), (a, -drop), (a, 0)]
        k.add(prism_piece(pts, 0.06), color, x=(u - 0.5) * width, y=y - billow * math.sin(u * math.pi), z=z,
              rx=math.pi / 2 - 0.08 - 0.08 * math.sin(u * math.pi), shade=(0.72, 1.3), jitter=0.05)


def mast(k, h, width, drop, lengths, color, r=0.11, flag=True):
    """Mât, vergue, voile en lambeaux et hune. À poser dans un repère local."""
    k.cyl(r * 0.55, r, h, BARK, seg=6)
    yard = h - 0.8
    k.tube([(-width / 2 - 0.25, -0.16, yard), (width / 2 + 0.25, -0.16, yard)], r * 0.55, BARK, seg=5)
    tattered_sail(k, yard - 0.02, width, drop, lengths, color)
    k.cyl(r * 2.4, r * 1.8, 0.26, BARK, seg=6, z=yard + 0.24)
    if flag:
        k.box(0.7, 0.04, 0.34, ROOF, x=0.38, z=h - 0.38, shade=(0.9, 1.1))


def manor(k, x, y):
    """Le manoir : logis à pignons, tourelles, et la grande tour."""
    with k.at(x, y):
        k.box(4.7, 3.0, 0.55, STONE_DARK, z=-0.35)
        # Le logis et son avant-corps.
        k.box(4.0, 2.2, 2.0, WALL, z=0.1, top="#b3add0")
        k.gable(4.2, 2.4, 1.5, ROOF, z=2.1, shade=(0.84, 1.12))
        k.box(1.5, 0.9, 2.7, WALL, y=-1.3, z=0.1, top="#b3add0")
        k.gable(1.9, 1.7, 1.3, ROOF_DARK, y=-0.95, z=2.8, rz=math.pi / 2, shade=(0.84, 1.12))
        k.box(0.5, 0.06, 0.85, "#1c1526", y=-1.76, z=0.1)
        k.cyl(0.3, 0.3, 0.06, "window", seg=8, y=-1.75, z=2.2, rx=math.pi / 2, bucket="glow")
        for wx, on in ((-1.55, True), (-1.05, False), (1.05, True), (1.55, True)):
            k.box(0.2, 0.06, 0.7, "window" if on else "#231a30", x=wx, y=-1.11, z=0.85, bucket="glow" if on else "lit")
        # Tourelles d'angle.
        for sx in (-1, 1):
            spire(k, sx * 2.0, -1.1, 0.38, 3.0, 1.4, z=-0.1)
            spire(k, sx * 2.0, 1.1, 0.34, 3.4, 1.3, z=-0.1, lit=False)
            spire(k, sx * 1.0, 0.1, 0.3, 4.2, 1.2, roof=ROOF_DARK, lit=False)
        # La grande tour, bien plus haute que le reste.
        k.cyl(0.74, 0.88, 6.0, WALL, seg=8, y=0.25, top="#bdb7dc")
        k.cyl(0.95, 0.8, 0.32, STONE, seg=8, y=0.25, z=5.7)
        k.cone(1.05, 2.3, ROOF, seg=8, y=0.25, z=6.0, top=ROOF_LIGHT, shade=(0.84, 1.14))
        for wz in (2.9, 3.9, 4.9):
            k.box(0.24, 0.06, 0.55, "window", y=-0.56, z=wz, bucket="glow")
        for i in range(4):
            a = i * TAU / 4 + TAU / 8
            k.cone(0.17, 0.8, ROOF_DARK, seg=4, x=math.cos(a) * 0.86, y=0.25 + math.sin(a) * 0.86, z=6.0)


def tombstone(k, x, y, cross=False):
    with k.at(x, y, rz=k.rand(-0.4, 0.4), rx=k.rand(-0.22, 0.22), ry=k.rand(-0.28, 0.28), s=1.5):
        if cross:
            k.box(0.1, 0.1, 0.7, "#c2bed6", z=-0.1)
            k.box(0.42, 0.1, 0.1, "#c2bed6", z=0.36)
        else:
            k.box(0.34, 0.12, 0.45, "#b1adc8", z=-0.1)
            k.box(0.22, 0.12, 0.1, "#b1adc8", z=0.35)


def dead_tree(k, x, y, s=1.0):
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        k.tube([(0, 0, -0.2), (0.06, 0, 0.7), (-0.05, 0.05, 1.3), (0.1, 0, 2.0)], [0.15, 0.12, 0.08, 0.0], BARK, seg=5)
        k.tube([(0.04, 0, 0.8), (0.5, 0.1, 1.2), (0.75, 0.1, 1.8)], [0.07, 0.05, 0.0], BARK, seg=4)
        k.tube([(-0.03, 0.03, 1.1), (-0.45, -0.1, 1.5), (-0.6, -0.2, 2.1)], [0.06, 0.045, 0.0], BARK, seg=4)
        k.tube([(0, 0.05, 1.3), (0.1, 0.4, 1.7), (0.0, 0.62, 2.2)], [0.05, 0.04, 0.0], BARK, seg=4)


def gate(k):
    """La porte : une gueule aux dents blanches entre deux tours."""
    front = -k.shore(0.0) * 0.99
    with k.at(0, front + 0.45, ground=False, s=1.15):
        k.box(3.4, 1.5, 3.4, STONE, z=-0.4, top="#8a86ad")
        k.box(3.7, 1.7, 0.28, STONE_DARK, z=3.0)
        for i in range(5):
            k.box(0.4, 1.7, 0.22, STONE_DARK, x=(i - 2) * 0.82, z=3.28)
        # La gueule : lèvres, gosier, crocs.
        cz, rw, rh = 1.2, 1.22, 0.74
        k.torus(rw, 0.17, "#a12f5a", seg=14, tube_seg=5, y=-0.78, z=cz, rx=math.pi / 2, s=(1, rh, 1), shade=(0.9, 1.1))
        k.cyl(rw, rw, 0.1, "#150f1c", seg=14, y=-0.7, z=cz, rx=math.pi / 2, s=(1, rh, 1), shade=(1, 1))
        for tx in (-0.8, -0.48, -0.16, 0.16, 0.48, 0.8):
            reach = rh * math.sqrt(rw * rw - tx * tx) * 0.94
            k.cone(0.16, 0.46, BONE, seg=4, x=tx, y=-0.86, z=cz + reach, rx=math.pi, shade=(1, 1.05))
            k.cone(0.16, 0.36, BONE, seg=4, x=tx, y=-0.86, z=cz - reach, shade=(1, 1.05))
        # Les yeux.
        for sx in (-1, 1):
            k.box(0.62, 0.08, 0.2, "#ffd04a", x=sx * 0.8, y=-0.77, z=2.42, ry=-sx * 0.32, bucket="glow")
        for sx in (-1, 1):
            spire(k, sx * 2.1, 0.1, 0.66, 3.7, 1.5, z=-0.4, wall=STONE, seg=8)


def build(k):
    k.ground(6.8, H, "#4f7d5c", cliff=STONE_DARK, amp=(0.035, 0.025, 0.015), phase=(0.6, 1.9, 4.0), patch="#665a8c", rough=0.12)

    # La muraille suit la rive, ouverte devant pour la porte ; créneaux et tours de guet.
    k.add(wall_piece(k, GATE, TAU - GATE, 0.99, 0.55, -0.4, H + 0.6, 44), STONE_DARK, ground=False, top=STONE)
    n = 46
    for i in range(n):
        a = GATE + 0.06 + (TAU - 2 * GATE - 0.12) * i / (n - 1)
        if i % 2 == 0:
            x, y = k.point(a, 0.99)
            rr = math.hypot(x, y) - 0.275
            k.box(0.5, 0.55, 0.2, STONE, x=math.sin(a) * rr, y=-math.cos(a) * rr, z=H + 0.6, rz=a, ground=False)
    for a in (1.0, 1.75, 2.5, math.pi, TAU - 2.5, TAU - 1.75, TAU - 1.0):
        x, y = k.point(a, 0.97)
        with k.at(x, y, ground=False):
            spire(k, 0, 0, 0.55, 3.1, 1.2, z=-0.4, wall=STONE, seg=7, lit=False)
    gate(k)

    # Le manoir, le grand mât dressé derrière lui, puis les deux mâts de côté.
    manor(k, 0, 1.5)
    k.reserve(0, 1.5, 2.9)
    mx, my = 0.0, 4.0
    with k.at(mx, my):
        k.cyl(0.6, 0.75, 0.5, STONE_DARK, seg=8, z=-0.1)
        mast(k, 10.5, 7.6, 2.0, (3.4, 4.6, 3.9, 5.2, 4.3, 5.4, 3.8, 4.9, 4.4, 3.5), SAIL, r=0.26)
    masts = [(mx, my, k.height(mx, my) + 10.3)]
    for sx in (-1, 1):
        mx, my = sx * 4.3, 1.6
        with k.at(mx, my):
            k.cyl(0.4, 0.5, 0.4, STONE_DARK, seg=6, z=-0.1)
            mast(k, 6.2, 2.8, 0.9, (2.0, 2.7, 1.8, 2.5, 2.1), "#aaa3c0", r=0.1, flag=False)
        masts.append((mx, my, k.height(mx, my) + 6.0))
        k.reserve(mx, my, 0.8)

    # Les haubans : du haut des mâts à la muraille.
    for (mx, my, mz), angles in zip(masts, ((0.8, 1.5, 2.3, TAU - 2.3, TAU - 1.5, TAU - 0.8), (TAU - 1.25, TAU - 2.0), (1.25, 2.0))):
        for a in angles:
            wx, wy = k.point(a, 0.95)
            k.tube([(mx, my, mz), (wx, wy, H + 0.6)], 0.028, "#231c2c", seg=3)

    # L'allée, de la porte au manoir.
    path(k, [(0, -5.3), (0.25, -3.6), (-0.1, -1.9), (0, -0.6)], width=0.8, color="#948eb0", step=0.6)
    for px, py in ((0, -5.3), (0.25, -3.6), (-0.1, -1.9), (0, -0.8)):
        k.reserve(px, py, 0.7)

    # Le cimetière : tombes de travers, croix, un arbre mort.
    gx, gy = -3.3, -1.7
    patch(k, gx, gy, 1.7, "#6d6272", seg=9)
    spots = [(-0.9, -0.8), (-0.2, -0.95), (0.55, -0.8), (-1.1, -0.1), (-0.35, -0.2), (0.4, -0.1), (1.05, -0.25), (-0.7, 0.6), (0.1, 0.55),
             (0.8, 0.5)]
    for i, (dx, dy) in enumerate(spots):
        tombstone(k, gx + dx, gy + dy, cross=i in (1, 6, 7))
    dead_tree(k, gx - 0.2, gy + 1.25, s=1.25)
    k.reserve(gx, gy, 1.9)

    # La forêt : arbres sombres et troncs morts.
    leaves = ("#2f6b55", "#356a6e", "#5a3f8a", "#2f7a5a")
    k.scatter(15, 1.2, 5.8, 0.95, lambda x, y, i: tree(k, x, y, s=k.rand(0.9, 1.35), leaf=leaves[i % 4], trunk=BARK))
    k.scatter(7, 1.5, 5.6, 0.9, lambda x, y, i: dead_tree(k, x, y, s=k.rand(0.8, 1.1)))
    k.scatter(5, 1.5, 5.6, 0.7, lambda x, y, i: rock(k, x, y, s=k.rand(0.5, 0.8), color=STONE))

    # Des nappes de brume : sur le pont et au ras de l'eau.
    for fx, fy, s in ((2.9, -3.2, 0.9), (-1.2, -4.3, 0.7), (-4.4, 0.2, 0.8), (3.2, 0.2, 0.7)):
        cloud(k, fx, fy, k.height(fx, fy) + 0.3, s=s, color=FOG, n=3)
    for a, t, s in ((0.55, 1.12, 1.0), (5.5, 1.1, 0.9), (1.9, 1.12, 0.9), (4.3, 1.1, 1.0)):
        fx, fy = k.point(a, t)
        cloud(k, fx, fy, 0.15, s=s, color=FOG, n=4)
