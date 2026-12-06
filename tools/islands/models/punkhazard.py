"""Punk Hazard : une île coupée en deux, moitié brasier, moitié banquise, un lac entre les deux et un laboratoire à l'abandon derrière sa grille."""

import math

from lib import TAU
from motifs import crag, fence, pine, rock

CAMERA = {"zoom": 1.0}

H = 0.8
LAVA = "#ff5a14"
LAVA_HOT = "#ffd24a"
BURNT = "#3a2f33"
ASH = "#2b2428"
EMBER = "#7a2a20"
ICE = "#6fb7e3"
FROST = "#eefaff"
CONCRETE = "#8d93a1"
RUST = "#a8582f"
STEEL = "#5d6371"
DARK = "#2f333d"


def flame(k, x, y, s=1.0, z=0.0, ground=True):
    """Flamme : rouge au pied, jaune à la pointe."""
    k.lathe([(0.2, -0.05), (0.3, 0.22), (0.2, 0.55), (0.07, 0.9), (0, 1.15)], "#ff4b14", seg=6, x=x, y=y, z=z, s=s, top=LAVA_HOT,
            bucket="glow", ground=ground, rz=k.rand(0, TAU))


def volcano(k, x, y, r, h, streams=(), smoke=0):
    """Mont calciné : cratère de lave, coulées sur les flancs, panache de fumée."""
    profile = [(r * 1.25, -0.4), (r * 0.95, h * 0.25), (r * 0.62, h * 0.62), (r * 0.4, h * 0.9), (r * 0.33, h), (r * 0.2, h - 0.15)]
    k.massif(profile, ASH, seg=9, rough=0.06, twist=0.0, x=x, y=y, top=EMBER)
    z0 = k.height(x, y)
    k.cyl(r * 0.3, r * 0.3, 0.25, LAVA, seg=9, x=x, y=y, z=h - 0.3, bucket="glow", top=LAVA_HOT)
    for a in streams:
        c, sn = math.cos(a), math.sin(a)
        pts = [(x + c * rr * f, y + sn * rr * f, z0 + zz) for rr, zz, f in ((r * 0.33, h - 0.02, 0.9), (r * 0.4, h * 0.9, 1.0),
                                                                           (r * 0.62, h * 0.62, 1.0), (r * 0.95, h * 0.25, 1.0),
                                                                           (r * 1.22, 0.02, 1.0), (r * 1.5, 0.02, 1.0))]
        k.tube(pts, [0.12, 0.13, 0.15, 0.17, 0.19, 0.0], LAVA, seg=5, bucket="glow", top=LAVA_HOT)
    for i in range(smoke):
        k.blob(0.55 + 0.2 * i, "#4f4b55", detail=2, rough=0.2, squash=(1.15, 1.0, 0.85), x=x - 0.16 * i * i, y=y + 0.15 * i,
               z=z0 + h + 0.35 + 0.75 * i, ground=False, top="#7d7882", shade=(0.85, 1.05))
    k.reserve(x, y, r * 1.3)


def ice_peak(k, x, y, r, h, lean=0.0, rz=0.0):
    """Pic de glace : arêtes vives, pointe blanche."""
    profile = [(r * 1.15, -0.4), (r * 0.92, h * 0.2), (r * 0.6, h * 0.55), (r * 0.27, h * 0.85), (0, h)]
    k.massif(profile, ICE, seg=6, rough=0.12, twist=0.25, x=x, y=y, top=FROST, ry=lean, rz=rz)
    for i in range(2):
        a = k.rand(0, TAU)
        k.blob(r * 0.45, "snow", detail=1, rough=0.2, squash=(1.2, 1.2, 0.5), x=x + math.cos(a) * r * 1.05, y=y + math.sin(a) * r * 1.05,
               z=0.05, shade=(0.88, 1.04))
    k.reserve(x, y, r * 1.2)


def crack(k, pts, r=0.07):
    """Fissure de lave au ras du sol."""
    k.tube([(x, y, k.height(x, y) + 0.02) for x, y in pts], r, LAVA, seg=4, bucket="glow")


def pool(k, x, y, r):
    """Mare de lave bordée de roche noire."""
    with k.at(x, y):
        k.cyl(r * 1.25, r * 1.35, 0.3, ASH, seg=7, z=-0.2)
        k.cyl(r, r, 0.12, LAVA, seg=7, z=0.02, bucket="glow", top=LAVA_HOT)
    k.reserve(x, y, r * 1.5)


def dead_tree(k, x, y, s=1.0):
    """Arbre calciné."""
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        k.tube([(0, 0, -0.15), (0.04, 0, 0.6), (-0.03, 0.02, 1.15)], [0.09, 0.07, 0.03], "#1e181b", seg=5)
        k.tube([(0.03, 0, 0.5), (0.3, 0.05, 0.85), (0.38, 0.05, 1.1)], [0.05, 0.04, 0.0], "#1e181b", seg=4)
        k.tube([(0.0, 0, 0.7), (-0.25, -0.08, 0.95), (-0.3, -0.1, 1.2)], [0.045, 0.035, 0.0], "#1e181b", seg=4)


def lab(k, x, y):
    """Le laboratoire à l'abandon : dômes gris, cuve rouillée, cheminée et tuyaux."""
    with k.at(x, y):
        k.box(4.7, 2.9, 0.3, "#6f7480", z=-0.2)
        # Grand dôme, sa ceinture, sa trappe et sa porte.
        dx, dy = -0.25, 0.3
        k.dome(1.42, CONCRETE, seg=10, rings=3, squash=0.95, x=dx, y=dy, z=0.08, rz=TAU / 20, top="#b4bac4")
        k.cyl(1.46, 1.46, 0.18, STEEL, seg=10, x=dx, y=dy, z=0.06, rz=TAU / 20)
        k.cyl(0.9, 0.9, 0.08, STEEL, seg=10, x=dx, y=dy, z=1.1, rz=TAU / 20)
        k.cyl(0.26, 0.3, 0.3, STEEL, seg=6, x=dx, y=dy, z=1.36)
        k.box(0.56, 0.16, 0.62, DARK, x=dx, y=dy - 1.36, z=0.1)
        k.box(0.74, 0.24, 0.1, STEEL, x=dx, y=dy - 1.36, z=0.72)
        for wx in (-0.75, 0.75):
            k.box(0.2, 0.1, 0.2, DARK, x=dx + wx, y=dy - 1.1, z=0.55, rz=wx * 0.75)
        # Petit dôme, fendu.
        k.dome(0.86, "#a5abb6", seg=8, rings=3, x=1.55, y=0.5, z=0.08, top="#c3c8d0")
        k.cyl(0.9, 0.9, 0.14, STEEL, seg=8, x=1.55, y=0.5, z=0.06)
        k.box(0.12, 0.6, 0.4, DARK, x=1.55, y=-0.05, z=0.36, rx=-0.55, rz=0.3)
        # Cuve rouillée.
        k.cyl(0.5, 0.5, 1.45, RUST, seg=8, x=-2.0, y=0.45, z=0.05, top="#c98a5e")
        k.dome(0.5, "#7a4a34", seg=8, rings=2, squash=0.5, x=-2.0, y=0.45, z=1.5)
        k.cyl(0.53, 0.53, 0.09, STEEL, seg=8, x=-2.0, y=0.45, z=0.75)
        # Cheminée.
        k.cyl(0.15, 0.22, 2.7, STEEL, seg=6, x=2.05, y=-0.7, z=0.05)
        k.cyl(0.2, 0.2, 0.16, RUST, seg=6, x=2.05, y=-0.7, z=1.9)
        k.cyl(0.2, 0.2, 0.12, "#3b3b4a", seg=6, x=2.05, y=-0.7, z=2.65)
        # Tuyaux.
        k.tube([(-2.0, 0.0, 1.1), (-2.0, -0.7, 1.1), (-1.5, -0.95, 0.65), (-1.2, -0.7, 0.45)], 0.1, RUST, seg=5)
        k.tube([(0.9, -0.75, 0.05), (0.95, -1.05, 0.45), (1.6, -1.05, 0.45), (1.7, -0.3, 0.45)], 0.09, "#7b8291", seg=5)
        k.tube([(dx + 0.3, dy, 1.45), (1.0, 0.45, 1.5), (1.4, 0.5, 0.95)], 0.08, RUST, seg=5)
        # Fûts : l'un debout, l'autre renversé.
        k.cyl(0.15, 0.15, 0.4, "#d9a927", seg=6, x=0.55, y=-1.2, z=0.26, rx=math.pi / 2, rz=0.6)
        k.cyl(0.15, 0.15, 0.4, RUST, seg=6, x=-1.35, y=-1.25, z=0.1)
    k.reserve(x, y, 2.6)
    k.reserve(x - 1.9, y, 1.4)
    k.reserve(x + 1.9, y, 1.4)


def grille(k):
    """Battant à barreaux, large de 0,8, qui s'étend vers -x depuis ses gonds."""
    for i in range(5):
        k.box(0.06, 0.06, 1.2, DARK, x=-0.08 - i * 0.16)
    for bz in (0.22, 0.95):
        k.box(0.8, 0.08, 0.08, DARK, x=-0.4, z=bz)


def gate(k, x, y):
    """Le grand portail : deux piliers, un fronton nu barré de jaune et noir, un battant de travers."""
    with k.at(x, y):
        for sx in (-1, 1):
            k.box(0.4, 0.4, 2.0, "#7b8291", x=sx * 1.0, z=-0.3)
            k.box(0.52, 0.52, 0.12, "#3b3b4a", x=sx * 1.0, z=1.7)
        k.box(2.8, 0.26, 0.4, "#9aa1ad", z=1.36)
        for i in range(8):
            k.box(0.3, 0.3, 0.12, "#f2c230" if i % 2 else "#2a2a33", x=(i - 3.5) * 0.345, z=1.25, shade=(1, 1))
        grille(k)
        with k.at(0.8, 0.0, rz=-1.0, ry=0.1):
            grille(k)
    k.reserve(x, y, 1.6)


def build(k):
    k.ground(6.6, H, BURNT, shore="#5a4a48", cliff="#40292a", strata="#8a2f22", patch="#5b2b26",
             east={"top": "snow", "shore": "#bfe0f2", "cliff": "#7fbde3", "strata": "#dff1fb", "patch": "#d3e8fa"},
             amp=(0.12, 0.05, 0.03), phase=(-math.pi / 2, math.pi / 2, math.pi / 2),
             hills=[(-3.9, 1.5, 0.4, 1.6), (3.9, 1.7, 0.4, 1.6)], rough=0.05)

    # Le lac qui sépare le feu de la glace.
    cx, cy = 0.05, 1.75
    shape = []
    for i in range(16):
        a = i / 16 * TAU
        rx = 1.3 * (1 + 0.16 * math.sin(3 * a + 1.0))
        ry = 2.55 * (1 + 0.06 * math.sin(2 * a + 0.5))
        shape.append((cx + math.cos(a) * rx, cy + math.sin(a) * ry))
    k.prism(shape, 0.4, "#3f9bd6", z=H - 0.33, ground=False, shade=(1, 1))
    for y in (-0.4, 0.8, 2.0, 3.3):
        k.reserve(0.0, y, 1.6)
    # Glaçons côté banquise, récifs noirs côté brasier.
    for x, y, r in ((0.75, 0.6, 0.34), (0.6, 2.6, 0.42), (0.95, 1.6, 0.24), (0.4, -0.1, 0.22)):
        k.cyl(r * 0.8, r, 0.14, FROST, seg=6, x=x, y=y, z=H + 0.05, ground=False, rz=k.rand(0, TAU))
    for x, y, s in ((-0.75, 1.2, 0.5), (-0.6, 3.0, 0.6), (-0.8, 0.1, 0.4)):
        rock(k, x, y, s=s, color=ASH, ground=False, z=H + 0.02)

    # Le laboratoire et son portail, devant.
    lab(k, 0.2, -2.75)
    gate(k, 0.1, -5.0)
    fence(k, [(-1.15, -5.0), (-2.7, -4.5), (-3.2, -3.3), (-3.0, -1.7)], color="steel", h=0.6, step=0.5)
    fence(k, [(1.35, -5.0), (2.9, -4.5), (3.5, -3.3), (3.3, -1.7)], color="steel", h=0.6, step=0.5)
    for x, y in ((-2.0, -4.3), (2.2, -4.2), (-3.2, -2.5), (3.4, -2.5)):
        k.reserve(x, y, 1.0)

    # Moitié gauche : le brasier.
    volcano(k, -3.9, 1.5, 1.9, 4.4, streams=(-1.2, -2.2, 0.2), smoke=4)
    volcano(k, -2.5, 3.7, 1.05, 2.7, streams=(-1.6,))
    volcano(k, -5.1, -1.1, 0.9, 2.0, streams=(-0.9,), smoke=2)
    pool(k, -2.6, -0.95, 0.55)
    pool(k, -4.3, -3.1, 0.45)
    crack(k, [(-2.9, -1.2), (-2.6, -0.95)], r=0.12)
    crack(k, [(-4.2, -2.1), (-4.5, -2.6), (-4.3, -3.1)], r=0.1)
    crack(k, [(-4.3, -3.1), (-3.8, -3.7), (-3.9, -4.2)], r=0.08)
    crack(k, [(-1.7, 0.2), (-1.9, -0.3), (-2.6, -0.95)], r=0.08)
    for x, y, s in ((-1.75, -0.9, 1.0), (-3.6, -2.0, 1.35), (-5.3, -2.7, 0.9), (-5.9, 0.7, 1.0), (-1.55, 0.9, 0.85), (-3.6, -3.9, 1.0),
                    (-1.4, 3.6, 0.9), (-4.9, -3.6, 0.75)):
        flame(k, x, y, s=s)
        k.reserve(x, y, 0.4)
    k.scatter(5, 1.6, 6.6, 0.9, lambda x, y, i: dead_tree(k, x, y, s=k.rand(0.9, 1.3)), sector=(math.pi + 0.3, TAU - 0.4))
    k.scatter(6, 1.6, 6.6, 0.8, lambda x, y, i: rock(k, x, y, s=k.rand(0.5, 0.9), color=ASH), sector=(math.pi + 0.2, TAU - 0.3))

    # Moitié droite : la banquise.
    ice_peak(k, 3.9, 1.7, 1.6, 4.9)
    ice_peak(k, 2.6, 3.7, 1.0, 3.0, lean=0.12)
    ice_peak(k, 5.2, -0.9, 0.9, 2.5, lean=-0.1, rz=1.0)
    ice_peak(k, 5.5, 2.9, 0.75, 1.9)
    ice_peak(k, 2.3, -0.3, 0.55, 1.5, lean=0.15, rz=2.0)
    for x, y, r, h, lean, rz in ((4.9, -2.9, 0.36, 1.2, 0.25, 0.4), (5.35, -2.6, 0.26, 0.8, -0.2, 1.0), (3.9, -0.9, 0.3, 1.0, 0.2, 2.6),
                                 (6.3, 0.9, 0.34, 1.1, -0.25, 0.0)):
        crag(k, x, y, r=r, h=h, color=ICE, top=FROST, lean=lean, rz=rz, seg=5)
        k.reserve(x, y, 0.5)
    for x, y, s in ((4.3, -3.4, 1.0), (4.2, -2.2, 1.15), (5.9, -0.9, 0.9)):
        pine(k, x, y, s=s, leaf="#2c6b58", snow="snow")
        k.reserve(x, y, 0.5)
    k.scatter(8, 1.6, 6.6, 0.85, lambda x, y, i: pine(k, x, y, s=k.rand(0.75, 1.15), leaf="#2c6b58", snow="snow"),
              sector=(0.45, math.pi - 0.3))
    k.scatter(6, 1.6, 6.6, 0.8, lambda x, y, i: k.blob(k.rand(0.3, 0.5), "snow", detail=1, rough=0.25, squash=(1.2, 1.2, 0.55),
                                                        x=x, y=y, z=0.05, shade=(0.88, 1.04)), sector=(0.3, math.pi - 0.2))

    # Autour : récifs brûlés à gauche, glaces dérivantes à droite.
    for a in (3.6, 4.3, 5.0, 5.7):
        x, y = k.point(a, 1.05)
        rock(k, x, y, s=k.rand(0.9, 1.4), color="#40292a", ground=False, z=-0.1)
    for a in (0.6, 1.3, 2.0, 2.7):
        x, y = k.point(a, k.rand(1.05, 1.15))
        k.blob(k.rand(0.45, 0.8), "ice", detail=1, rough=0.3, squash=(1.2, 1, 0.5), x=x, y=y, z=0.02, ground=False, top="snow")
