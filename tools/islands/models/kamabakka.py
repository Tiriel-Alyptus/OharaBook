"""Île Momoiro, royaume de Kamabakka : une île rose en forme de cœur, sa forêt de barbe à papa et un palais de bonbon dont la grande tour porte un cœur géant."""

import math

from lib import TAU, Piece, prism_piece
from motifs import boat, bush, dock, flowers, palm, path, rock

GRASS = "#ee5f9d"
GRASS_LIGHT = "#f98fbd"
SAND = "#ffc7cf"
CLIFF = "#8d62cf"
STRATA = "#5f3fa3"
CREAM = "#fff3e2"
PINK = "#ff9cc4"
PINK_PALE = "#ffc2d9"
ROSE = "#ff5c9d"
MAGENTA = "#d92b8a"
VIOLET = "#9a5ad6"
PLUM = "#6d3a8c"
RED = "#ec1b4b"
GOLD = "gold"

COVE = 0.0

# Feuillages de barbe à papa : (teinte, teinte du haut).
PUFFS = (("#d81f7f", "#ff6fb0"), ("#ff6fa8", "#ffc4dc"), ("#a044d8", "#d58cf2"), ("#ff3f7a", "#ff9db5"), ("#ffa9cf", "#ffe9f3"))

CAMERA = {"zoom": 1.05}


def heart_pts(w=1.0, n=20):
    """Contour d'un cœur de largeur w dans le plan (x, z) : la pointe en (0, 0), le creux en haut."""
    pts = []
    for i in range(n):
        t = i / n * TAU
        x = math.sin(t) ** 3
        z = (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t) + 17) / 16
        pts.append((x * w / 2, z * w / 2))
    return pts


def heart_piece(w, t, n=20):
    """Cœur en volume, bombé, debout face au lecteur : pointe à l'origine, épaisseur t le long de y."""
    pts = heart_pts(w, n)
    cz = 0.95 * w / 2
    verts = []
    for scale, y in ((0.6, -t / 2), (1.0, -t * 0.2), (1.0, t * 0.2), (0.6, t / 2)):
        verts += [(x * scale, y, cz + (z - cz) * scale) for x, z in pts]
    front, back = len(verts), len(verts) + 1
    verts += [(0, -t * 0.58, cz), (0, t * 0.58, cz)]
    faces = []
    for ring in range(3):
        a, b = ring * n, (ring + 1) * n
        for i in range(n):
            j = (i + 1) % n
            faces.append((a + i, a + j, b + j, b + i))
    for i in range(n):
        j = (i + 1) % n
        faces.append((front, j, i))
        faces.append((back, 3 * n + i, 3 * n + j))
    return Piece(verts, faces)


def heart_ring(k, w, r, color, n=24, **at):
    """Arche en cœur : un tube qui suit le contour, la pointe plantée dans le sol."""
    pts = heart_pts(w, n)
    loop = pts[n // 2:] + pts[:n // 2 + 1]
    k.tube([(x, 0, z) for x, z in loop], r, color, seg=5, **at)


def heart_bed(k, x, y, w, rz=0.0, hedge=MAGENTA, fill=PINK_PALE):
    """Parterre en cœur : une haie et son massif, la pointe vers le lecteur."""
    with k.at(x, y, rz=rz):
        outer = [(px, pz - 0.45 * w) for px, pz in heart_pts(w, 16)]
        inner = [(px * 0.56, py * 0.56 + 0.02 * w) for px, py in outer]
        k.add(prism_piece(outer, 0.42, -0.2), hedge, shade=(0.86, 1.06))
        k.add(prism_piece(inner, 0.5, -0.2), fill, shade=(0.96, 1.06))


def onion(k, r, h, color, top=None, seg=10, **at):
    """Bulbe d'un toit."""
    profile = [(r * 0.7, 0), (r * 1.0, h * 0.14), (r * 1.08, h * 0.3), (r * 0.9, h * 0.48), (r * 0.5, h * 0.68), (r * 0.18, h * 0.86),
               (0, h)]
    k.lathe(profile, color, seg=seg, top=top, shade=(0.84, 1.1), **at)


def turret(k, x, y, r, h, wall, dome, band, z=0.0, heart=False):
    """Tourelle à bulbe ; `heart` : coiffée d'un petit cœur au lieu d'une boule dorée."""
    with k.at(x, y, z):
        k.cyl(r * 0.9, r, h + 0.3, wall, seg=8, z=-0.3)
        k.cyl(r * 1.04, r * 1.04, 0.14, band, seg=8, z=h * 0.5)
        k.cyl(r * 1.22, r * 0.9, 0.22, CREAM, seg=8, z=h - 0.06)
        onion(k, r * 1.16, r * 2.5, dome, seg=8, z=h + 0.14)
        tip = h + 0.14 + r * 2.5
        k.cyl(0.03, 0.045, 0.3, GOLD, seg=4, z=tip - 0.1)
        if heart:
            k.add(heart_piece(r * 1.3, r * 0.45, n=14), RED, z=tip + 0.12, shade=(0.9, 1.08))
        else:
            k.ball(0.11, GOLD, z=tip + 0.22)
        k.box(r * 0.4, 0.08, r * 0.62, "window", y=-r * 0.93, z=h * 0.68, bucket="glow")


def palace(k, x, y, s=1.0):
    """Le palais : un donjon rond à deux étages, six tourelles à bulbes, et la grande tour rayée qui porte le cœur."""
    with k.at(x, y, s=s):
        # Terrasse et perron.
        k.cyl(2.75, 2.95, 0.6, CREAM, seg=16, z=-0.35)
        k.box(1.3, 0.9, 0.3, CREAM, y=-2.95, z=-0.2)
        k.box(1.0, 0.5, 0.2, PINK_PALE, y=-3.0, z=0.05)
        # Donjon.
        k.cyl(2.0, 2.12, 1.55, "#ffa9c9", seg=16, z=0.25, shade=(0.88, 1.04))
        k.cyl(2.12, 2.12, 0.18, MAGENTA, seg=16, z=1.7)
        for i in range(12):
            a = (i + 0.5) / 12 * TAU
            k.ball(0.15, CREAM, x=math.sin(a) * 2.02, y=-math.cos(a) * 2.02, z=1.98)
        # Porte et fenêtres.
        k.box(0.92, 0.2, 1.0, GOLD, y=-2.04, z=0.25)
        k.cyl(0.46, 0.46, 0.2, GOLD, seg=10, y=-1.94, z=1.25, rx=math.pi / 2)
        k.box(0.66, 0.26, 0.95, PLUM, y=-2.05, z=0.25)
        k.cyl(0.33, 0.33, 0.26, PLUM, seg=10, y=-1.92, z=1.2, rx=math.pi / 2)
        for a in (-1.0, -0.55, 0.55, 1.0):
            k.box(0.28, 0.1, 0.46, "window", x=math.sin(a) * 2.04, y=-math.cos(a) * 2.04, z=0.8, rz=a, bucket="glow")
        # Second étage, percé d'une fenêtre en cœur.
        k.cyl(1.25, 1.38, 1.15, CREAM, seg=12, z=1.85, shade=(0.88, 1.04))
        k.cyl(1.36, 1.36, 0.16, ROSE, seg=12, z=2.9)
        k.add(heart_piece(0.7, 0.16, n=14), "window", y=-1.3, z=2.08, bucket="glow")
        # La grande tour, rayée comme un sucre d'orge.
        z, bands = 3.0, 5
        for i in range(bands):
            r0, r1 = 0.74 - 0.08 * i / bands, 0.74 - 0.08 * (i + 1) / bands
            k.cyl(r1, r0, 2.3 / bands, PINK if i % 2 else CREAM, seg=10, z=z + i * 2.3 / bands, shade=(0.94, 1.04))
        z += 2.3
        k.box(0.26, 0.1, 0.4, "window", y=-0.68, z=z - 0.75, bucket="glow")
        k.cyl(1.0, 0.66, 0.32, CREAM, seg=10, z=z)
        k.cyl(1.04, 1.04, 0.13, GOLD, seg=10, z=z + 0.3)
        onion(k, 1.0, 1.6, "#b3259f", top="#ff62b0", seg=10, z=z + 0.4)
        k.cyl(0.05, 0.09, 0.45, GOLD, seg=5, z=z + 1.85)
        # Le cœur géant, face au lecteur.
        k.add(heart_piece(2.6, 0.9, n=20), RED, z=z + 2.15, top="#ff4f74", shade=(0.86, 1.1))
        # Tourelles : deux devant, deux plus hautes derrière, deux sur le second étage.
        turret(k, -2.3, -0.95, 0.5, 1.9, CREAM, VIOLET, PINK, heart=True)
        turret(k, 2.3, -0.95, 0.5, 1.9, CREAM, ROSE, VIOLET, heart=True)
        turret(k, -2.05, 1.35, 0.56, 3.1, PINK_PALE, ROSE, MAGENTA)
        turret(k, 2.05, 1.35, 0.56, 3.1, PINK_PALE, VIOLET, MAGENTA)
        turret(k, -1.3, 0.15, 0.36, 2.3, CREAM, MAGENTA, PINK, z=1.85)
        turret(k, 1.3, 0.15, 0.36, 2.3, CREAM, "#ff86b6", PINK, z=1.85)


def puff_tree(k, x, y, s=1.0, leaf=PUFFS[0][0], top=None):
    """Arbre de barbe à papa : un bâton clair, un grand flocon en œuf et deux petits."""
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        k.cyl(0.07, 0.11, 1.15, CREAM, seg=5, z=-0.15)
        k.blob(0.56, leaf, detail=2, rough=0.22, squash=(1, 1, 1.22), z=1.45, top=top)
        k.blob(0.36, leaf, detail=1, rough=0.2, x=0.34, y=0.05, z=1.05, top=top)
        k.blob(0.3, leaf, detail=1, rough=0.2, x=-0.24, y=-0.2, z=1.85, top=top)


def build(k):
    # Un contour en cœur : deux lobes au fond, la pointe (une plage) vers le lecteur.
    k.ground(6.5, 1.0, GRASS, shore=SAND, cliff=CLIFF, strata=STRATA, coves=[(COVE, 0.4)], patch=GRASS_LIGHT, rough=0.06,
             amp=(0.1, 0.16, 0.06), phase=(-math.pi / 2, math.pi / 2, math.pi / 2))

    # Le palais, au cœur de l'île.
    palace(k, 0.0, 0.7)
    k.reserve(0.0, 0.7, 3.3)

    # L'allée, de la plage au perron, sous une arche en cœur, entre deux parterres.
    path(k, [(0.0, -2.9), (0.0, -3.9), (0.0, -4.8)], width=0.6, color=CREAM)
    with k.at(0.0, -3.9):
        heart_ring(k, 2.0, 0.12, ROSE, z=-0.1)
    heart_bed(k, -2.25, -3.5, 1.75, rz=-0.2)
    heart_bed(k, 2.25, -3.5, 1.75, rz=0.2, hedge=VIOLET)
    for x, y, r in ((0.0, -3.9, 1.2), (0.0, -5.0, 0.8), (-2.25, -3.5, 1.25), (2.25, -3.5, 1.25)):
        k.reserve(x, y, r)

    # Le ponton et sa barque, sur le flanc de la pointe.
    px, py = k.point(0.3, 0.9)
    dock(k, px, py, length=2.4, rz=0.95, width=0.6, color="wallWarm")
    boat(k, px + 2.6, py - 0.6, rz=0.3, hull=CREAM, sail=PINK, trim=MAGENTA)

    # La plage : deux palmiers roses et un parasol.
    palm(k, *k.point(-0.27, 0.87), s=0.85, rz=2.7, leaf=MAGENTA, trunk=CREAM)
    for a, part, color in ((-0.1, 0.9, VIOLET), (0.08, 0.82, MAGENTA)):
        with k.at(*k.point(a, part)):
            k.cyl(0.03, 0.03, 0.9, CREAM, seg=4, z=-0.1)
            k.cone(0.55, 0.3, color, seg=8, z=0.75, top=CREAM)

    # La forêt de barbe à papa.
    k.scatter(24, 3.3, 7.4, 1.05, lambda x, y, i: puff_tree(k, x, y, s=k.rand(0.95, 1.4), leaf=PUFFS[i % 5][0], top=PUFFS[i % 5][1]))
    k.scatter(10, 3.0, 7.2, 0.7, lambda x, y, i: bush(k, x, y, s=k.rand(0.8, 1.2), leaf=PUFFS[(i + 2) % 5][0]))
    k.scatter(5, 3.0, 6.5, 0.9, lambda x, y, i: flowers(k, x, y, r=0.4, colors=(CREAM, "#ffd98a", VIOLET)))

    # Rochers au pied de la falaise.
    for a in (1.3, 2.1, 2.9, 3.6, 4.4, 5.1):
        x, y = k.point(a, 1.05)
        rock(k, x, y, s=k.rand(0.9, 1.4), color=CLIFF, ground=False, z=-0.1)
