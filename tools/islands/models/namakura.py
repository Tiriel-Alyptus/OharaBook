"""Île de Namakura (Harahettania) : un marais de boue et de bois mort, des huttes de guingois sur pilotis reliées par des passerelles, et le grand cercle rituel de pierre cerné de cierges, sous une tour de guet en rondins."""

import math

from lib import TAU, Piece
from motifs import patch, rock

MUD = "#86664a"
MUD_DARK = "#5c4a3b"
MOSS = "#5f7f42"
MOSS_DARK = "#48693a"
POOL = "#3a6d6a"
STONE = "#8079a0"
STONE_DARK = "#514a6a"
STONE_GREY = "#9a9aa2"
INLAY = "#e4dabb"
WAX = "#ece2c6"
FLAME = "#ffae35"
BARK = "#3f3230"
BARK_GREY = "#a3978a"
WOOD = "#7d5c41"
WOOD_DARK = "#4a3528"
ROPE = "#bda777"
WALLS = ("#80603f", "#6b5441", "#8d6e4c", "#6a5166")
THATCH = ("#a08c4c", "#6f8046", "#a9773f", "#837a6c")
PLANKS = ("#8a6746", "#6f553f", "#9a7a55")
CLOTH = "#74529a"
REED = "#86994a"

CX, CY = 0.0, -2.2  # centre du cercle rituel
TOP = 0.75  # dessus de la dalle, dans le repère du cercle

CAMERA = {"zoom": 1.06}


def ring_piece(r_in, r_out, h, seg=24):
    """Couronne à section rectangulaire : un anneau de pierre incrusté, en relief."""
    verts, faces = [], []
    for i in range(seg):
        a = i / seg * TAU
        c, s = math.cos(a), math.sin(a)
        for r, z in ((r_out, 0), (r_out, h), (r_in, h), (r_in, 0)):
            verts.append((c * r, s * r, z))
    for i in range(seg):
        n = (i + 1) % seg
        for j in range(4):
            j2 = (j + 1) % 4
            faces.append((i * 4 + j, n * 4 + j, n * 4 + j2, i * 4 + j2))
    return Piece(verts, faces)


def flame(k, x, y, z, r=0.1, h=0.34):
    k.lathe([(0, 0), (r, h * 0.32), (0, h)], FLAME, seg=5, x=x, y=y, z=z, bucket="glow")


def candle(k, x, y, z, h=0.8, r=0.1):
    """Cierge épais, sa coulée de cire et sa flamme."""
    k.cyl(r * 1.7, r * 1.9, 0.07, WAX, seg=6, x=x, y=y, z=z)
    k.cyl(r * 0.9, r, h, WAX, seg=6, x=x, y=y, z=z, shade=(0.8, 1.05))
    flame(k, x, y, z + h, r=r * 0.95)


def torch(k, x, y, z=0.0, h=1.6, lean=0.0):
    """Torche : un pieu, une coupe, une flamme."""
    k.cyl(0.05, 0.07, h + 0.3, WOOD_DARK, seg=5, x=x, y=y, z=z - 0.3, ry=lean)
    tx = x + math.sin(lean) * h
    k.cyl(0.17, 0.08, 0.16, "#352c36", seg=6, x=tx, y=y, z=z + h - 0.04)
    flame(k, tx, y, z + h + 0.1, r=0.14, h=0.46)


def menhir(k, x, y, h=2.0, r=0.42, lean=0.0, rz=0.0):
    """Pierre levée, moussue au sommet."""
    profile = [(r * 1.1, -0.4), (r, h * 0.25), (r * 0.86, h * 0.7), (r * 0.62, h * 0.94), (r * 0.22, h)]
    k.lathe(profile, "#5f5d6c", seg=5, x=x, y=y, ry=lean, rz=rz, s=(1, 0.62, 1), top=STONE_GREY, cap=(MOSS, 0.93))
    k.reserve(x, y, 0.55)


def ritual_circle(k):
    """Le cercle rituel : une estrade ronde à deux degrés, ses anneaux et son étoile incrustés, ses cierges."""
    with k.at(CX, CY):
        k.cyl(3.1, 3.3, 0.85, STONE_DARK, seg=18, z=-0.55)
        k.cyl(2.8, 2.86, 0.45, STONE_DARK, seg=18, z=0.3, top=STONE)
        # Anneaux concentriques.
        for r_in, r_out in ((2.3, 2.48), (2.0, 2.09), (0.72, 0.85)):
            k.add(ring_piece(r_in, r_out, 0.14, 28), INLAY, z=TOP - 0.05, shade=(1, 1), jitter=0.0)
        # L'étoile à cinq branches, une pointe vers le fond.
        radius = 2.04
        tips = [(math.cos(math.pi / 2 + i * TAU / 5) * radius, math.sin(math.pi / 2 + i * TAU / 5) * radius) for i in range(5)]
        for i in range(5):
            (x0, y0), (x1, y1) = tips[i], tips[(i + 2) % 5]
            k.box(math.hypot(x1 - x0, y1 - y0), 0.14, 0.145 + 0.005 * i, INLAY, x=(x0 + x1) / 2, y=(y0 + y1) / 2, z=TOP - 0.05,
                  rz=math.atan2(y1 - y0, x1 - x0), shade=(1, 1), jitter=0.0)
        k.cyl(0.26, 0.3, 0.17, INLAY, seg=8, z=TOP - 0.05, shade=(1, 1))
        # Les cierges, sur le bord de la dalle : plus hauts au fond, pour ne pas cacher l'étoile.
        for i in range(10):
            a = math.pi / 2 + i * TAU / 10
            h = 0.55 + 0.55 * max(0.0, math.sin(a)) + k.rand(0, 0.2)
            candle(k, math.cos(a) * 2.64, math.sin(a) * 2.64, TOP, h=h, r=0.1 if i % 2 else 0.12)
        # Les marches, devant, entre deux torches.
        k.box(1.5, 0.5, 0.5, STONE, y=-3.42, z=-0.35)
        k.box(1.3, 0.45, 0.24, STONE, y=-2.98, z=0.3)
        for sx in (-1, 1):
            torch(k, sx * 1.15, -3.35, z=0.0, h=1.5, lean=sx * 0.08)
    k.reserve(CX, CY, 3.5)


def watchtower(k, x, y, rz=0.0, lean=0.09):
    """La tour de guet : quatre rondins liés, entretoisés, une cabane de chaume tout en haut."""
    height, shrink = 5.3, 0.48
    feet = [(-1.15, -1.0), (1.15, -1.0), (1.15, 1.0), (-1.15, 1.0)]

    def leg(i, z):
        f = 1 - (1 - shrink) * z / height
        return feet[i][0] * f, feet[i][1] * f, z

    with k.at(x, y, rz=rz):
        with k.at(0, 0, 0, ry=lean):
            for i in range(4):
                k.tube([leg(i, -0.6), leg(i, height + 0.7)], [0.14, 0.09], WOOD_DARK, seg=5)
            for i in range(4):
                j = (i + 1) % 4
                for z in (1.7, 3.5):
                    k.tube([leg(i, z), leg(j, z)], 0.06, WOOD, seg=4)
                # Entretoises en zigzag.
                k.tube([leg(i, 0.15), leg(j, 1.7)], 0.05, WOOD, seg=4)
                k.tube([leg(j, 1.7), leg(i, 3.5)], 0.05, WOOD, seg=4)
                k.tube([leg(i, 3.5), leg(j, height)], 0.05, WOOD, seg=4)
                # Ligatures de corde.
                for z in (1.7, 3.5):
                    lx, ly, lz = leg(i, z)
                    k.cyl(0.16, 0.16, 0.2, ROPE, seg=5, x=lx, y=ly, z=lz - 0.1)
            # Le plancher et son garde-fou.
            k.box(2.1, 1.95, 0.12, WOOD, z=height)
            for sx in (-1, 1):
                k.tube([(sx * 1.0, -0.92, height + 0.45), (sx * 1.0, 0.92, height + 0.45)], 0.04, WOOD_DARK, seg=4)
            k.tube([(-1.0, -0.92, height + 0.45), (-0.25, -0.92, height + 0.45)], 0.04, WOOD_DARK, seg=4)
            for px, py in ((-1.0, -0.92), (1.0, -0.92), (1.0, 0.92), (-1.0, 0.92)):
                k.box(0.07, 0.07, 0.5, WOOD_DARK, x=px, y=py, z=height + 0.1)
            # La cabane, de travers, et son chaume.
            with k.at(0.15, 0.15, height + 0.12, rz=0.2, ry=-0.07):
                k.box(1.25, 1.1, 1.0, WALLS[0])
                k.box(1.3, 1.15, 0.07, WOOD_DARK, z=0.5)
                k.box(0.3, 0.06, 0.3, "window", x=0.15, y=-0.55, z=0.45, bucket="glow")
                k.lathe([(1.2, 0.0), (0.8, 0.45), (0.3, 1.15), (0.0, 1.5)], THATCH[0], seg=4, z=0.95, rz=math.pi / 4, top=THATCH[2],
                        shade=(0.8, 1.1))
                # Une perche et son chiffon, sans emblème.
                k.cyl(0.03, 0.045, 1.5, WOOD_DARK, seg=4, z=2.2, ry=0.1)
                k.box(0.62, 0.04, 0.34, CLOTH, x=0.48, z=3.25, shade=(0.9, 1.1))
            # L'échelle, devant.
            for sx in (-1, 1):
                k.tube([(0.35 + sx * 0.2, -1.75, -0.2), (0.35 + sx * 0.2, -1.0, height + 0.1)], 0.04, WOOD_DARK, seg=4)
            for i in range(9):
                t = (i + 0.7) / 9.4
                k.box(0.46, 0.05, 0.05, WOOD, x=0.35, y=-1.75 + 0.75 * t, z=-0.2 + (height + 0.3) * t)
            # Une lanterne pendue sous le plancher.
            k.tube([(-0.5, -0.6, height), (-0.5, -0.6, height - 0.5)], 0.02, WOOD_DARK, seg=3)
            k.box(0.2, 0.2, 0.26, "window", x=-0.5, y=-0.6, z=height - 0.76, bucket="glow")
    k.reserve(x, y, 1.7)


def hut(k, x, y, rz=0.0, s=1.0, stilt=1.0, lean=0.08, kind="gable", wall=0, roof=0, lit=True):
    """Hutte de guingois sur pilotis : murs de planches, toit de chaume, une échelle. Rend l'altitude de son plancher."""
    w, d, h = 1.3, 1.15, 0.8
    with k.at(x, y, rz=rz, s=s):
        for sx in (-1, 1):
            for sy in (-1, 1):
                k.tube([(sx * (w / 2 + 0.16), sy * (d / 2 + 0.14), -0.6), (sx * (w / 2 - 0.04), sy * (d / 2 - 0.04), stilt)], 0.065,
                       WOOD_DARK, seg=4)
        k.tube([(-w / 2 - 0.12, -d / 2 - 0.1, 0.1), (w / 2 - 0.05, -d / 2 - 0.05, stilt - 0.1)], 0.04, WOOD, seg=4)
        k.box(w + 0.45, d + 0.5, 0.09, WOOD, z=stilt, rz=k.rand(-0.07, 0.07))
        with k.at(0, 0.05, stilt + 0.09, ry=lean, rx=k.rand(-0.04, 0.04)):
            if kind == "round":
                k.cyl(0.62, 0.68, h, WALLS[wall], seg=7)
                k.cyl(0.7, 0.7, 0.07, WOOD_DARK, seg=7, z=h * 0.5)
                k.lathe([(1.02, 0.0), (0.66, 0.42), (0.22, 1.05), (0.0, 1.3)], THATCH[roof], seg=7, z=h - 0.08, top=THATCH[(roof + 2) % 4],
                        shade=(0.8, 1.1))
                front = -0.66
                k.box(0.22, 0.06, 0.22, "window" if lit else "#2a2024", x=w * 0.2, y=front, z=h * 0.42, bucket="glow" if lit else "lit")
            else:
                k.box(w, d, h, WALLS[wall])
                k.box(w + 0.05, d + 0.05, 0.07, WOOD_DARK, z=h * 0.5)
                # Toit de chaume en A, pignon face au lecteur, rapiécé d'un chiffon.
                rw, rd, rh = w + 0.7, d + 0.6, 1.25
                k.gable(rd, rw, rh, THATCH[roof], z=h - 0.12, rz=math.pi / 2, top=THATCH[(roof + 2) % 4], shade=(0.8, 1.1))
                k.box(0.08, rd + 0.5, 0.08, WOOD_DARK, z=h + rh - 0.2)
                slope = math.atan2(rh, rw / 2)
                k.box(0.4, 0.45, 0.05, CLOTH if roof % 2 else THATCH[(roof + 1) % 4], x=-rw / 4, y=-0.15, z=h - 0.12 + rh / 2 - 0.02,
                      ry=-slope)
                if lit:
                    k.box(0.24, 0.06, 0.24, "window", y=-rd / 2, z=h + 0.2, bucket="glow")
                front = -d / 2
            k.box(0.26, 0.06, 0.46, "#2a2024", x=-w * 0.18, y=front)
        # L'échelle.
        lx = -w * 0.18
        for sx in (-1, 1):
            k.tube([(lx + sx * 0.15, -d / 2 - 0.8, -0.15), (lx + sx * 0.15, -d / 2 - 0.3, stilt + 0.1)], 0.03, WOOD_DARK, seg=3)
        for i in range(3):
            t = (i + 1) / 4
            k.box(0.34, 0.04, 0.04, WOOD, x=lx, y=-d / 2 - 0.8 + 0.5 * t, z=-0.15 + (stilt + 0.25) * t)
    k.reserve(x, y, 1.15 * s)
    return k.height(x, y) + (stilt + 0.09) * s


def landing(k, x, y, rz=0.0, stilt=0.7):
    """Ponton bas sur pilotis : planches disjointes, un séchoir vide, une lanterne au bout d'une perche."""
    with k.at(x, y, rz=rz):
        for sx, sy, up in ((-1, -1, 0.5), (1, -1, 0.15), (1, 1, 0.7), (-1, 1, 0.3)):
            k.cyl(0.055, 0.07, stilt + 0.6 + up, WOOD_DARK, seg=4, x=sx * 0.66, y=sy * 0.58, z=-0.6, ry=sx * 0.05)
        k.box(1.45, 1.3, 0.09, WOOD, z=stilt, rz=0.05)
        for i, px in enumerate((-0.45, 0.05, 0.5)):
            k.box(0.3, 1.36, 0.04, PLANKS[i], x=px, z=stilt + 0.09, rz=k.rand(-0.1, 0.1))
        # Le séchoir : rien n'y pend que deux chiffons.
        for px in (-0.55, 0.35):
            k.cyl(0.03, 0.04, 0.95, WOOD_DARK, seg=4, x=px, y=0.45, z=stilt)
        k.tube([(-0.7, 0.45, stilt + 0.9), (0.5, 0.45, stilt + 0.86)], 0.03, WOOD, seg=4)
        k.box(0.2, 0.04, 0.4, CLOTH, x=-0.25, y=0.45, z=stilt + 0.46, shade=(0.9, 1.1))
        k.box(0.16, 0.04, 0.28, "#8a8272", x=0.12, y=0.45, z=stilt + 0.58, shade=(0.9, 1.1))
        # La lanterne.
        k.tube([(0.6, -0.5, stilt), (0.66, -0.5, stilt + 1.3), (0.4, -0.5, stilt + 1.5)], 0.035, WOOD_DARK, seg=4)
        k.box(0.18, 0.18, 0.24, "window", x=0.4, y=-0.5, z=stilt + 1.2, bucket="glow")
    k.reserve(x, y, 1.1)
    return k.height(x, y) + stilt + 0.13


def walkway(k, a, b, width=0.62):
    """Passerelle branlante entre deux points (x, y, z) : planches de travers, quelques-unes manquantes, pieux et corde."""
    (x0, y0, z0), (x1, y1, z1) = a, b
    length = math.hypot(x1 - x0, y1 - y0)
    ang = math.atan2(y1 - y0, x1 - x0)
    nx, ny = -math.sin(ang), math.cos(ang)

    def at(t, side=0.0, dz=0.0):
        return (x0 + (x1 - x0) * t + nx * side, y0 + (y1 - y0) * t + ny * side, z0 + (z1 - z0) * t - 0.14 * math.sin(math.pi * t) + dz)

    n = max(2, round(length / 0.36))
    for i in range(n):
        if k.rand() < 0.1 and 0 < i < n - 1:
            continue
        px, py, pz = at((i + 0.5) / n)
        k.box(0.27, width * k.rand(0.85, 1.12), 0.05, PLANKS[i % 3], x=px, y=py, z=pz, rz=ang + k.rand(-0.14, 0.14), rx=k.rand(-0.1, 0.1),
              ground=False)
    for side in (-1, 1):
        k.tube([at(0.0, side * width * 0.3, -0.04), at(0.5, side * width * 0.3, -0.04), at(1.0, side * width * 0.3, -0.04)], 0.035,
               WOOD_DARK, seg=3)
    m = max(1, round(length / 1.6))
    rope = []
    for j in range(m + 1):
        for side in (-1, 1):
            px, py, pz = at(j / m, side * width * 0.5)
            gz = k.height(px, py)
            k.cyl(0.04, 0.05, pz - gz + 0.95, WOOD_DARK, seg=4, x=px, y=py, z=gz - 0.5, ground=False, ry=k.rand(-0.05, 0.05))
            if side == 1:
                rope.append((px, py, pz + 0.4))
    if len(rope) > 1:
        k.tube(rope, 0.02, ROPE, seg=3)
    for j in range(1, 4):
        px, py, _ = at(j / 4)
        k.reserve(px, py, 0.55)


def dead_tree(k, x, y, s=1.0, color=BARK):
    """Arbre mort, nu et tordu."""
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        k.tube([(0, 0, -0.3), (0.14, 0, 0.6), (-0.1, 0.08, 1.2), (0.16, 0, 1.8), (0.02, -0.12, 2.5)], [0.2, 0.15, 0.11, 0.07, 0.0], color, seg=5)
        k.tube([(0.06, 0, 0.9), (0.55, 0.1, 1.15), (0.9, 0.05, 1.7), (0.72, 0.0, 2.1)], [0.08, 0.06, 0.04, 0.0], color, seg=4)
        k.tube([(-0.06, 0.05, 1.25), (-0.5, -0.1, 1.5), (-0.78, -0.2, 2.05), (-0.55, -0.25, 2.4)], [0.07, 0.05, 0.035, 0.0], color, seg=4)
        k.tube([(0.12, 0.02, 1.7), (0.15, 0.45, 2.0), (0.0, 0.7, 2.5)], [0.05, 0.04, 0.0], color, seg=4)


def reeds(k, x, y, s=1.0):
    """Touffe de roseaux et sa massette."""
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        for i in range(4):
            a = i / 4 * TAU + k.rand(0, 0.8)
            dist = k.rand(0.08, 0.26)
            px, py = math.cos(a) * dist, math.sin(a) * dist
            if i:
                k.cone(0.07, k.rand(0.7, 1.15), REED, seg=3, x=px, y=py, z=-0.1, rx=k.rand(-0.25, 0.25), ry=k.rand(-0.25, 0.25))
            else:
                h = k.rand(0.8, 1.05)
                k.cone(0.035, h, REED, seg=3, x=px, y=py, z=-0.1)
                k.cyl(0.065, 0.065, 0.26, "#5c3c28", seg=4, x=px, y=py, z=h - 0.36)


def build(k):
    k.ground(7.0, 0.55, MUD, shore=MUD_DARK, beach=0.075, patch=MOSS, amp=(0.07, 0.05, 0.03), phase=(0.9, 2.3, 4.1), rough=0.05)

    # Les mares, d'abord : tout le reste y a les pieds.
    pools = ((-4.8, -2.1, 1.25, 1.5, 0.15), (4.9, -2.0, 1.2, 1.5, -0.2), (-3.9, 2.9, 1.2, 0.8, 0.6), (4.0, 3.0, 1.1, 0.8, -0.6),
             (-0.6, 5.0, 1.3, 0.7, 0.0), (2.3, -5.9, 1.0, 0.65, 0.25), (-2.1, -6.0, 0.9, 0.65, -0.3))
    for px, py, r, squash, rz in pools:
        patch(k, px, py, r, POOL, squash=squash, rz=rz, seg=10, lift=0.05)
    for px, py in ((-4.4, -1.4), (-5.2, -2.6), (4.5, -1.3), (5.3, -2.5), (-3.6, 2.7), (4.2, 3.2), (-0.9, 4.9), (2.5, -5.8), (-2.3, -6.0)):
        k.cyl(0.17, 0.17, 0.04, "#86ad55", seg=6, x=px, y=py, z=0.06, rz=k.rand(0, TAU))

    # Le cercle rituel, démesuré, au premier plan ; ses pierres levées, plus hautes au fond.
    ritual_circle(k)
    for deg, h, r in ((35, 2.5, 0.46), (70, 3.0, 0.5), (110, 2.7, 0.48), (145, 2.3, 0.44), (195, 1.5, 0.4), (345, 1.6, 0.42),
                      (228, 1.0, 0.36), (312, 1.1, 0.38)):
        a = math.radians(deg)
        menhir(k, CX + math.cos(a) * 3.75, CY + math.sin(a) * 3.75, h=h, r=r, lean=k.rand(-0.14, 0.14), rz=a + math.pi / 2 + k.rand(-0.3, 0.3))

    # La tour de guet, penchée, derrière le cercle.
    watchtower(k, 0.2, 3.0, rz=0.12, lean=0.12)

    # Le village : deux grappes de huttes sur pilotis, de part et d'autre du cercle, reliées par des passerelles
    # qui descendent devant jusqu'à un ponton.
    left = [(-2.6, 4.1, 0.1, 1.15, 1.1, 0.07, "gable", 2, 2, True), (-4.6, 2.2, 0.2, 1.0, 1.25, -0.08, "round", 1, 1, False),
            (-5.1, -0.4, 0.35, 1.1, 1.0, 0.09, "gable", 0, 0, True)]
    right = [(2.9, 4.2, -0.15, 1.1, 1.0, 0.1, "gable", 0, 1, False), (4.8, 2.2, -0.25, 1.0, 1.2, -0.09, "round", 3, 3, True),
             (5.2, -0.3, -0.4, 1.1, 0.95, 0.08, "gable", 2, 2, True)]
    for group, end in ((left, (-4.4, -3.8, 0.2)), (right, (4.4, -3.7, -0.3))):
        decks = []
        for x, y, rz, s, stilt, lean, kind, wall, roof, lit in group:
            z = hut(k, x, y, rz=rz, s=s, stilt=stilt, lean=lean, kind=kind, wall=wall, roof=roof, lit=lit)
            decks.append((x, y, z, 0.85 * s))
        ex, ey, erz = end
        decks.append((ex, ey, landing(k, ex, ey, rz=erz), 0.7))
        for (xa, ya, za, ra), (xb, yb, zb, rb) in zip(decks, decks[1:]):
            length = math.hypot(xb - xa, yb - ya)
            ux, uy = (xb - xa) / length, (yb - ya) / length
            walkway(k, (xa + ux * ra, ya + uy * ra, za), (xb - ux * rb, yb - uy * rb, zb))

    # Bois mort : de grands arbres tordus, blanchis, et d'autres semés jusque sur la vase.
    for x, y, s, color in ((-2.7, 1.9, 1.25, BARK_GREY), (2.7, 2.0, 1.2, BARK), (-5.7, -2.5, 1.25, BARK_GREY), (3.7, -5.2, 1.3, BARK_GREY),
                           (-3.4, -5.5, 1.0, BARK)):
        dead_tree(k, x, y, s=s, color=color)
        k.reserve(x, y, 0.6)
    # L'accès aux marches et le miroir des mares de devant restent dégagés.
    k.reserve(0.0, -6.4, 1.1)
    for px, py, r, _, _ in pools:
        k.reserve(px, py, r * 0.45)
    k.scatter(5, 2.5, 6.4, 1.3, lambda x, y, i: dead_tree(k, x, y, s=k.rand(0.8, 1.2), color=BARK if i % 2 else BARK_GREY), margin=-0.05)

    # Mottes de mousse, rochers, roseaux jusque sur la rive.
    k.scatter(10, 1.5, 6.0, 0.8, lambda x, y, i: k.blob(k.rand(0.3, 0.5), MOSS_DARK if i % 2 else MOSS, detail=1, rough=0.3,
                                                         squash=(1.3, 1.3, 0.5), x=x, y=y, z=0.05))
    k.scatter(5, 2.0, 6.0, 0.8, lambda x, y, i: rock(k, x, y, s=k.rand(0.5, 0.9), color=STONE_GREY))
    k.scatter(26, 3.6, 6.9, 0.6, lambda x, y, i: reeds(k, x, y, s=k.rand(1.0, 1.5)), margin=-0.1)
    k.scatter(11, 5.9, 7.3, 0.55, lambda x, y, i: reeds(k, x, y, s=k.rand(1.0, 1.5)), margin=-0.11, sector=(-1.2, 1.2))
    # La mousse gagne le pied de l'estrade.
    for deg, r in ((205, 0.42), (262, 0.3), (290, 0.36), (338, 0.44), (160, 0.4)):
        a = math.radians(deg)
        k.blob(r, MOSS_DARK, detail=1, rough=0.3, squash=(1.3, 1.3, 0.55), x=CX + math.cos(a) * 3.3, y=CY + math.sin(a) * 3.3, z=0.05)

    # Souches noyées, au ras de l'eau.
    for a in (0.5, 1.4, 2.4, 3.3, 4.3, 5.4):
        x, y = k.point(a, k.rand(1.0, 1.06))
        k.tube([(x, y, -0.3), (x + k.rand(-0.1, 0.1), y, 0.5), (x + k.rand(-0.3, 0.3), y + k.rand(-0.2, 0.2), 1.0)], [0.16, 0.1, 0.0], BARK,
               seg=5)
