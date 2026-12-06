"""Dressrosa : un royaume ceint de gros rochers ronds, son colisée, la ville aux toits rouges, des champs de fleurs et le palais royal sur son plateau à pic."""

import math

from lib import TAU, loft_piece
from motifs import bush, flag, house, patch, path, tower, tree

CAMERA = {"zoom": 1.06}

H = 1.3
BOULDER = "#c46f28"
BOULDER_LIGHT = "#e59a48"
STONE = "#ead6aa"
STONE_DARK = "#5a4030"
ROOFS = ("roofRed", "roofOrange", "#e0662f", "#c9442f")


def boulders(k, n=18):
    """La ceinture de l'île : deux rangs de gros rochers ronds, le second posé sur le bord du plateau."""
    for i in range(n):
        a = i / n * TAU + 0.1
        front = 0.5 + 0.5 * math.cos(a)
        x, y = k.point(a, 0.94)
        r = k.rand(1.1, 1.35) * (1 - 0.12 * front)
        k.blob(r, BOULDER, detail=2, rough=0.16, squash=(1.05, 1.05, 0.82), x=x, y=y, z=0.4, ground=False, top=BOULDER_LIGHT,
               rz=k.rand(0, TAU), shade=(0.7, 1.05))
    for i in range(n):
        a = (i + 0.5) / n * TAU + 0.1
        front = 0.5 + 0.5 * math.cos(a)
        x, y = k.point(a, 0.86)
        r = k.rand(0.9, 1.1) * (1 - 0.32 * front)
        k.blob(r, BOULDER, detail=2, rough=0.16, squash=(1.08, 1.08, 0.85), x=x, y=y, z=H + r * 0.3, ground=False, top=BOULDER_LIGHT,
               rz=k.rand(0, TAU), shade=(0.74, 1.05))


def arch_piece(w, h, d):
    """Baie cintrée, épaisse de d le long de y."""
    x = w / 2
    outline = [(-x, 0), (x, 0), (x, h * 0.6), (x * 0.6, h * 0.92), (0, h), (-x * 0.6, h * 0.92), (-x, h * 0.6)]
    return loft_piece([[(px, -d / 2, pz) for px, pz in outline], [(px, d / 2, pz) for px, pz in outline]])


def colosseum(k, x, y, r=2.0, h=2.0, seg=16):
    """Le colisée : un anneau à deux rangs d'arcades, des gradins et une arène de sable à ciel ouvert."""
    turn = TAU / (2 * seg)
    with k.at(x, y):
        k.lathe([(r, -0.4), (r, h), (r - 0.26, h), (r - 0.3, h - 0.28), (r * 0.72, 0.95), (r * 0.52, 0.3), (r * 0.52, 0.12)], STONE,
                seg=seg, rz=turn, top="#f6e8c6")
        k.lathe([(r - 0.29, 0.05), (r - 0.29, h - 0.24), (r * 0.72, 1.0), (r * 0.52, 0.35), (r * 0.52, 0.14)], "#c99a6a", seg=seg,
                rz=turn, top="#e7c08d", shade=(0.9, 1.05))
        k.cyl(r * 0.5, r * 0.5, 0.22, "#f0d089", seg=seg, rz=turn, z=0.0, shade=(1, 1.05))
        k.torus(r, 0.07, "#f6e8c6", seg=seg, tube_seg=4, z=0.98, rz=turn)
        k.torus(r - 0.02, 0.08, "roofRed", seg=seg, tube_seg=4, z=h - 0.02, rz=turn)
        face = r * math.cos(turn)
        for i in range(seg):
            a = i / seg * TAU
            c, sn = math.cos(a), math.sin(a)
            gate = i == seg * 3 // 4
            if sn > 0.8:
                continue   # le dos du colisée est collé au plateau royal : pas d'arcades là
            for z, hh in ((0.12, 0.66), (1.12, 0.56)):
                if gate and z < 1.0:
                    k.add(arch_piece(0.56, 0.84, 0.16), STONE_DARK, x=c * face, y=sn * face, z=0.02, rz=a + math.pi / 2, shade=(1, 1))
                else:
                    k.add(arch_piece(0.42, hh, 0.1), STONE_DARK, x=c * (face - 0.01), y=sn * (face - 0.01), z=z, rz=a + math.pi / 2,
                          shade=(1, 1))
        # Oriflammes sur la crête, sans emblème.
        for i, a in enumerate((3.5, 4.3, 5.1, 5.9, 0.6, 2.6)):
            flag(k, math.cos(a) * (r - 0.13), math.sin(a) * (r - 0.13), h=0.75, color="roofRed" if i % 2 else "gold", z=h, ground=False)
    k.reserve(x, y, r + 0.35)


def palace(k, x, y, z):
    """Le palais royal : un donjon rond à deux étages, dôme rouge, tourelles et flèche dorée."""
    with k.at(x, y, z=z, ground=False):
        k.cyl(1.6, 1.68, 0.3, "#e9d9b8", seg=10, z=-0.1)
        k.cyl(1.05, 1.15, 1.2, "wall", seg=10, z=0.2, rz=TAU / 20)
        k.torus(1.07, 0.08, "roofRed", seg=10, tube_seg=4, z=1.42, rz=TAU / 20)
        k.cyl(0.7, 0.76, 0.95, "wall", seg=8, z=1.4, rz=TAU / 16)
        k.torus(0.72, 0.06, "gold", seg=8, tube_seg=4, z=2.35, rz=TAU / 16)
        k.dome(0.82, "roofRed", seg=8, rings=3, squash=1.05, z=2.35, rz=TAU / 16, shade=(0.86, 1.1))
        k.cone(0.07, 0.6, "gold", seg=4, z=3.15)
        k.box(0.34, 0.08, 0.6, STONE_DARK, y=-1.1, z=0.2)
        for wx in (-0.5, 0.5):
            k.box(0.16, 0.08, 0.3, "window", x=wx, y=-0.97, z=0.65, rz=wx * 0.6, bucket="glow")
        k.box(0.18, 0.08, 0.3, "window", y=-0.7, z=1.75, bucket="glow")
        for i, a in enumerate((0.45, 2.69, 3.85, 5.57)):
            with k.at(math.cos(a) * 1.22, math.sin(a) * 1.22):
                k.cyl(0.27, 0.3, 1.6, "wall", seg=6, z=0.15)
                k.cone(0.4, 0.85, "roofOrange" if i % 2 else "roofRed", seg=6, z=1.75, shade=(0.86, 1.1))
                k.cone(0.035, 0.22, "gold", seg=4, z=2.55)
        flag(k, 0.0, 0.0, h=0.7, color="roofRed", z=3.65, ground=False)


def flower_field(k, x, y, r, color, rz=0.0, squash=0.34, lift=0.05):
    """Bande de fleurs : une plaque de couleur vive, bombée de massifs de la même teinte."""
    patch(k, x, y, r, color, squash=squash, rz=rz, seg=8, lift=lift)
    for i in range(5):
        t = (i - 2) / 2.5
        fx = x + math.cos(rz) * r * t + k.rand(-0.08, 0.08)
        fy = y + math.sin(rz) * r * t + k.rand(-0.05, 0.05)
        k.blob(0.2, color, detail=1, rough=0.25, squash=(1.3, 1.0, 0.6), x=fx, y=fy, z=0.1, shade=(0.9, 1.2))


def build(k):
    k.ground(7.2, H, "#8fcc66", shore="sand", cliff="#b9773a", strata="#8f5a2c", patch="#dcd083", amp=(0.05, 0.04, 0.02),
             phase=(0.9, 2.4, 4.0), rough=0.06)
    boulders(k)

    # Le plateau royal, à pic, et le palais à son sommet.
    px, py = 0.0, 2.9
    k.massif([(2.25, -0.4), (1.95, 0.5), (1.82, 2.6), (1.88, 4.5), (1.8, 5.0), (0, 5.03)], "#b9773a", seg=10, rough=0.07, twist=0.15,
             x=px, y=py, top="#ecc084")
    palace(k, px, py, k.height(px, py) + 5.0)
    k.reserve(px, py, 2.5)

    # Le colisée, devant, et son parvis.
    colosseum(k, 0.0, -2.9)
    patch(k, 0.0, -5.15, 0.75, "#e9d6a4", squash=0.7, seg=8)
    path(k, [(-2.3, -1.2), (-1.2, -0.95), (1.2, -0.95), (2.4, -1.3)], width=0.4, color="#e9d6a4")
    k.reserve(0.0, -5.15, 0.8)

    # La ville : murs blancs, toits rouges et orangés.
    town = ((-1.5, -0.25, 0.1, 0.85), (0.0, 0.0, 0.0, 0.8), (1.5, -0.2, -0.1, 0.85), (-3.0, -0.9, 0.3, 0.9), (-4.3, 0.1, 0.5, 0.85),
            (-2.9, 0.7, 0.2, 0.8), (-4.2, 1.7, 0.6, 0.85), (-3.0, 2.3, 0.4, 0.8), (-4.4, -1.6, 0.6, 0.8), (-3.1, -2.6, 0.5, 0.8),
            (3.0, -1.5, -0.3, 0.9), (4.4, -1.2, -0.5, 0.85), (3.2, -2.9, -0.5, 0.8), (4.3, -2.5, -0.6, 0.75))
    for i, (x, y, rz, s) in enumerate(town):
        house(k, x, y, rz=rz, s=s, roof=ROOFS[i % len(ROOFS)], wall="wall" if i % 3 else "#fbf3e2", chimney=i % 2 == 0)
        k.reserve(x, y, 0.8)
    tower(k, -3.7, 0.9, r=0.36, h=1.7, wall="wall", roof="roofRed", s=1.0)
    k.reserve(-3.7, 0.9, 0.5)

    # Les champs de fleurs, rouges et jaunes, à droite.
    for j, (x, y, r) in enumerate(((3.55, -0.2, 1.45), (3.7, 0.45, 1.5), (3.75, 1.1, 1.5), (3.7, 1.75, 1.45), (3.55, 2.4, 1.35),
                                   (3.3, 3.05, 1.15))):
        flower_field(k, x, y, r, "#e5342f" if j % 2 == 0 else "#f9c81e", rz=0.1, lift=0.05 + 0.004 * j)
    k.reserve(3.6, 0.3, 1.7)
    k.reserve(3.6, 1.7, 1.8)
    k.reserve(3.4, 3.0, 1.3)

    # Arbres et buissons.
    for i, (x, y, s) in enumerate(((-2.6, -4.3, 0.85), (2.5, -4.4, 0.8), (-2.5, 3.9, 0.9), (-3.9, 3.2, 0.8), (-4.9, -0.5, 0.75),
                                   (4.9, -0.2, 0.7))):
        tree(k, x, y, s=s, leaf="leaf" if i % 2 else "grassDeep")
        k.reserve(x, y, 0.5)
    k.scatter(5, 1.0, 5.0, 0.7, lambda x, y, i: bush(k, x, y, s=k.rand(0.7, 1.0)))
