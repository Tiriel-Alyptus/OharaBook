"""Île des Hommes-Poissons : une cité de corail pastel et son palais aux dômes de coquillage, sous une grande bulle posée sur un tertre du fond marin."""

import math

from lib import TAU, lathe_piece, mix
from motifs import rock

CAMERA = {"zoom": 1.02, "look": 3.4}

PINK = "#f0608f"
ORANGE = "#ff8a2e"
TEAL = "#17b8ad"
YELLOW = "#ffc933"
LILAC = "#9a6fe0"
PEARL = "#fff4ea"
KELP = "#1fa765"
BUBBLE = "#6cc4ee"

CENTER = (0.0, 0.5)   # le grand corail qui porte le palais
DOME_R = 5.3
DOME_Z = 1.4


def bubble_piece(radius, phi0=-math.pi / 2, rings=7, seg=18):
    """Bulle : sphère (ou calotte, à partir de la latitude phi0), centrée sur l'origine."""
    profile = []
    for i in range(rings + 1):
        phi = phi0 + (math.pi / 2 - phi0) * i / rings
        r = radius * math.cos(phi)
        profile.append((r if r > 1e-4 else 0.0, radius * math.sin(phi)))
    return lathe_piece(profile, seg)


def coral(k, x, y, h, color, s=1.0, arms=5, rz=None):
    """Corail branchu : un tronc et des bras qui montent, bouts arrondis et clairs."""
    tip = mix(color, "#ffffff", 0.3)
    with k.at(x, y, s=s, rz=k.rand(0, TAU) if rz is None else rz):
        k.tube([(0, 0, -0.3), (0.06, 0.0, h * 0.4), (-0.05, 0.04, h * 0.75), (0, 0, h)], [0.42, 0.36, 0.28, 0.22], color, seg=6, top=tip)
        k.ball(0.3, tip, z=h)
        for i in range(arms):
            a = i / arms * TAU + k.rand(-0.3, 0.3)
            z0 = h * (0.2 + 0.5 * i / arms)
            reach, up = k.rand(0.6, 0.95), k.rand(0.9, 1.5)
            c, sn = math.cos(a), math.sin(a)
            path = [(c * 0.1, sn * 0.1, z0), (c * reach * 0.75, sn * reach * 0.75, z0 + up * 0.22),
                    (c * reach, sn * reach, z0 + up * 0.62), (c * reach * 1.03, sn * reach * 1.03, z0 + up)]
            k.tube(path, [0.24, 0.21, 0.18, 0.16], color, seg=5, top=tip)
            k.ball(0.22, tip, x=c * reach * 1.03, y=sn * reach * 1.03, z=z0 + up)


def pipes(k, x, y, color, s=1.0, n=5):
    """Corail en tuyaux d'orgue."""
    lip = mix(color, "#ffffff", 0.4)
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        for i in range(n):
            a = i / max(1, n - 1) * TAU
            d = 0.0 if i == 0 else 0.33
            hh = 1.45 if i == 0 else k.rand(0.6, 1.2)
            k.cyl(0.21, 0.15, hh + 0.2, color, seg=6, x=math.cos(a) * d, y=math.sin(a) * d, z=-0.2, top=lip)


def table(k, x, y, color, s=1.0):
    """Corail en plateau, sur son pied."""
    tip = mix(color, "#ffffff", 0.3)
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        k.cyl(0.12, 0.2, 0.7, mix(color, "#5a3a5a", 0.35), seg=5, z=-0.2)
        k.lathe([(0.12, 0.38), (0.78, 0.56), (0.82, 0.64), (0, 0.72)], color, seg=8, top=tip)
        k.lathe([(0.08, 0.66), (0.46, 0.84), (0.5, 0.9), (0, 0.96)], color, seg=7, top=tip, x=0.12, y=0.05)


def shell_house(k, x, y, color, s=1.0, rz=0.0, door="#7a4a78"):
    """Maison-coquillage : une spire à bourrelets, une porte ronde et une fenêtre allumée."""
    tip = mix(color, "#ffffff", 0.4)
    with k.at(x, y, s=s, rz=rz):
        k.lathe([(0.62, -0.3), (0.67, 0.3), (0.5, 0.55), (0.53, 0.68), (0.36, 0.9), (0.38, 1.0), (0.2, 1.2), (0, 1.48)], color,
                seg=8, rz=math.pi / 8, top=tip)
        k.box(0.24, 0.07, 0.4, door, y=-0.615)
        k.box(0.15, 0.07, 0.15, "window", x=0.34, y=-0.5, z=0.22, rz=math.pi / 4, bucket="glow")
        k.box(0.13, 0.06, 0.13, "window", y=-0.47, z=0.72, bucket="glow")


def clam(k, x, y, s=1.0, rz=0.0, color=LILAC):
    """Bénitier entrouvert sur sa perle."""
    with k.at(x, y, s=s, rz=rz):
        k.dome(0.6, color, seg=8, rings=2, squash=0.5, z=0.3, rx=math.pi)
        k.ball(0.22, PEARL, z=0.3, shade=(0.95, 1.1))
        k.dome(0.6, color, seg=8, rings=2, squash=0.5, y=0.5, z=0.28, rx=-0.75, top=PEARL)


def kelp(k, x, y, h=2.0, n=3, color=KELP):
    """Rubans de varech."""
    with k.at(x, y, rz=k.rand(0, TAU)):
        for j in range(n):
            hh, ph = h * k.rand(0.65, 1.0), k.rand(0, TAU)
            with k.at((j - (n - 1) / 2) * 0.26, k.rand(-0.1, 0.1), s=(1, 0.4, 1)):
                pts = [(0.16 * math.sin(ph + t * 1.9), 0, -0.2 if t == 0 else t * hh / 4) for t in range(5)]
                k.tube(pts, [0.1, 0.12, 0.11, 0.09, 0.0], color, seg=4, top="#9be08a")


def palace(k, x, y, z):
    """Le palais : une tour nacrée sous un dôme de coquillage, quatre tourelles, de l'or partout."""
    with k.at(x, y, z=z, ground=False):
        k.cyl(1.4, 1.25, 0.3, "gold", seg=10, z=-0.08)
        k.cyl(0.72, 0.8, 1.05, PEARL, seg=8, z=0.2, rz=math.pi / 8)
        k.cyl(0.8, 0.8, 0.1, "gold", seg=8, z=1.22, rz=math.pi / 8)
        k.lathe([(0.9, 0), (0.95, 0.18), (0.72, 0.5), (0.75, 0.6), (0.47, 0.88), (0.49, 0.96), (0.22, 1.2), (0, 1.5)], "#f2668c", seg=8,
                z=1.3, rz=math.pi / 8, top="#ffc6d6")
        k.cone(0.09, 0.55, "gold", seg=5, z=2.72)
        k.ball(0.11, "gold", z=3.28)
        k.box(0.26, 0.07, 0.46, "#8a4a78", y=-0.74, z=0.2)
        for wx in (-0.42, 0.42):
            k.box(0.14, 0.07, 0.2, "window", x=wx, y=-0.6, z=0.7, rz=wx * 0.9, bucket="glow")
        for i, a in enumerate((0.55, 2.6, 3.75, 5.65)):
            with k.at(math.cos(a) * 1.02, math.sin(a) * 1.02):
                k.cyl(0.24, 0.27, 0.95, PEARL, seg=6, z=0.15)
                k.cyl(0.29, 0.29, 0.07, "gold", seg=6, z=1.06)
                k.lathe([(0.34, 0), (0.36, 0.1), (0.24, 0.3), (0.25, 0.36), (0.1, 0.52), (0, 0.7)], TEAL if i % 2 else ORANGE, seg=6,
                        z=1.1, top=PEARL)
                k.cone(0.04, 0.22, "gold", seg=4, z=1.76)


def build(k):
    k.ground(6.4, 0.7, "#efd690", shore="#cdb9dd", cliff="#6a4fa3", strata="#9272cf", patch="#c9a2ea",
             amp=(0.04, 0.03, 0.02), phase=(0.6, 2.0, 4.1), hills=[(0.0, 0.5, 0.7, 2.6)], rough=0.1, deep="#2a2350")

    # Le grand corail central : un fût qui s'évase en plateau, et ses bras.
    cx, cy = CENTER
    base = k.height(cx, cy)
    stem = "#e8457c"
    k.massif([(2.1, -0.6), (1.5, 0.6), (1.0, 1.8), (0.85, 3.0), (1.1, 3.9), (1.5, 4.4), (1.45, 4.6), (0, 4.62)], stem, seg=9,
             rough=0.08, twist=0.2, x=cx, y=cy, top="#ffb0c6")
    for a, z0, reach, up in ((3.5, 1.0, 1.9, 1.9), (5.9, 1.3, 2.0, 1.7), (4.7, 0.5, 1.7, 1.3), (1.2, 1.2, 1.8, 1.6), (2.3, 0.9, 1.7, 1.4)):
        c, sn = math.cos(a), math.sin(a)
        path = [(cx + c * 0.6, cy + sn * 0.6, base + z0), (cx + c * reach * 0.8, cy + sn * reach * 0.8, base + z0 + up * 0.25),
                (cx + c * reach, cy + sn * reach, base + z0 + up * 0.65), (cx + c * reach * 1.04, cy + sn * reach * 1.04, base + z0 + up)]
        k.tube(path, [0.36, 0.3, 0.25, 0.2], stem, seg=6, top="#ffb0c6")
        k.ball(0.28, "#ffc6d6", x=cx + c * reach * 1.04, y=cy + sn * reach * 1.04, z=base + z0 + up, ground=False)
    top = base + 4.6
    palace(k, cx, cy, top)
    k.reserve(cx, cy, 2.3)

    # Les tours de corail, plus hautes vers le fond.
    for x, y, h, color, s in ((-2.9, 1.7, 2.8, ORANGE, 1.15), (3.0, 1.5, 2.9, TEAL, 1.15), (-1.7, 3.3, 2.4, LILAC, 1.1),
                              (1.8, 3.3, 2.3, YELLOW, 1.1), (-4.0, -0.5, 1.7, TEAL, 1.0), (4.1, -0.7, 1.6, PINK, 1.0)):
        coral(k, x, y, h, color, s=s)
        k.reserve(x, y, 1.0)

    # La cité : maisons-coquillages devant, tournées vers le lecteur.
    for x, y, color, s, rz in ((-2.3, -1.5, PINK, 1.2, 0.25), (-0.5, -2.7, TEAL, 1.05, 0.05), (1.3, -2.9, YELLOW, 1.0, -0.1),
                               (2.6, -1.5, ORANGE, 1.2, -0.3), (0.5, -1.5, LILAC, 0.9, 0.0), (-3.3, -2.7, ORANGE, 0.9, 0.4),
                               (3.5, -2.8, PINK, 0.9, -0.45), (-1.1, -0.9, PEARL, 0.8, 0.1)):
        shell_house(k, x, y, color, s=s, rz=rz)
        k.reserve(x, y, 0.75 * s)

    # Petits coraux, bénitiers et varech.
    pipes(k, -1.6, -3.9, ORANGE, s=0.95)
    pipes(k, 2.4, -3.7, LILAC, s=0.9)
    pipes(k, 4.3, 0.9, YELLOW, s=1.0)
    table(k, -3.7, 0.7, PINK, s=1.2)
    table(k, 1.7, -0.6, TEAL, s=0.95)
    table(k, 0.3, -4.2, PINK, s=0.85)
    clam(k, -1.9, -2.9, s=0.75, rz=0.4)
    clam(k, 3.5, -1.6, s=0.65, rz=-0.5, color=TEAL)
    for x, y, r in ((-1.6, -3.9, 0.7), (2.4, -3.7, 0.7), (4.3, 0.9, 0.7), (-3.7, 0.7, 1.0), (1.7, -0.6, 0.8), (0.3, -4.2, 0.7),
                    (-1.9, -2.9, 0.6), (3.5, -1.6, 0.5)):
        k.reserve(x, y, r)
    for x, y, h in ((-4.4, 1.9, 2.0), (4.5, 2.2, 1.9), (-3.3, 3.2, 2.2), (3.2, 3.3, 2.3), (-4.4, -1.9, 1.5), (4.5, -2.0, 1.5), (0.0, 4.4, 2.2)):
        kelp(k, x, y, h=h)
        k.reserve(x, y, 0.5)
    k.scatter(8, 1.0, 4.5, 0.8, lambda x, y, i: k.blob(0.26, (TEAL, PINK, YELLOW, LILAC)[i % 4], detail=1, rough=0.3,
                                                        squash=(1.1, 1.1, 0.8), x=x, y=y, z=0.1))
    k.scatter(5, 1.5, 4.6, 0.8, lambda x, y, i: rock(k, x, y, s=k.rand(0.5, 0.8), color="#8f7bb5"))

    # La grande bulle, et celle du palais, qui la coiffe.
    phi0 = math.asin((0.4 - DOME_Z) / DOME_R)
    k.add(bubble_piece(DOME_R, phi0, rings=7, seg=20), BUBBLE, z=DOME_Z, bucket="glass", ground=False)
    k.add(bubble_piece(2.25, rings=7, seg=12), BUBBLE, x=cx, y=cy, z=top + 1.35, bucket="glass", ground=False)

    # Le fond marin autour du tertre : rochers et varech.
    for a in (0.3, 1.2, 2.2, 3.3, 4.3, 5.4):
        x, y = k.point(a, 1.04)
        rock(k, x, y, s=k.rand(1.0, 1.6), color="#75609c", ground=False, z=-0.1)
