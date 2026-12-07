"""Impel Down : la grande prison, donjon de pierre verdâtre dressé en pleine mer, son anneau de quais et sa porte de fer."""

import math

from lib import TAU, Piece, loft_piece
from motifs import flag, hull_piece

STONE = "#6d8c78"
STONE_DARK = "#3d564b"
STONE_LIGHT = "#a6bd9c"
MOSS = "#5f7f6a"
IRON = "#343a45"
IRON_LIGHT = "#7d8796"
SLIT = "#ffb752"
SHALLOW = "#1c5068"
SUNK = "#2c4a50"
HULL = "#8d97a6"

OPEN = 0.62  # demi-ouverture de la passe, face au lecteur

CAMERA = {"zoom": 0.97}


def revolve_piece(profile, seg=24, a0=0.0, a1=TAU):
    """Profil fermé (rayon, z) tourné autour de z, de l'angle a0 à a1 (0 face au lecteur, π/2 à droite)."""
    closed = abs(a1 - a0 - TAU) < 1e-6
    steps = seg if closed else max(1, round(seg * (a1 - a0) / TAU))
    count = steps if closed else steps + 1
    n = len(profile)
    verts, faces = [], []
    for i in range(count):
        a = a0 + (a1 - a0) * i / steps
        for r, z in profile:
            verts.append((math.sin(a) * r, -math.cos(a) * r, z))
    for i in range(steps):
        i2 = (i + 1) % count
        for j in range(n):
            j2 = (j + 1) % n
            faces.append((i * n + j, i2 * n + j, i2 * n + j2, i * n + j2))
    if not closed:
        faces.append(tuple(range(n)))
        faces.append(tuple(reversed(range(steps * n, steps * n + n))))
    return Piece(verts, faces)


def taper_piece(w0, d0, w1, d1, h):
    """Bloc à fruit : rectangle w0 × d0 à la base, w1 × d1 au sommet."""
    def rect(w, d, z):
        return [(-w / 2, -d / 2, z), (w / 2, -d / 2, z), (w / 2, d / 2, z), (-w / 2, d / 2, z)]
    return loft_piece([rect(w0, d0, 0), rect(w1, d1, h)])


def crenels(k, w, d, z, color, size=0.3, h=0.26):
    """Créneaux sur le pourtour d'un rectangle w × d, à l'altitude z (repère local)."""
    for length, fixed, along_x in ((w, -d / 2, True), (w, d / 2, True), (d, -w / 2, False), (d, w / 2, False)):
        n = max(3, round(length / (size * 2)))
        n += 1 - n % 2
        for i in range(0, n, 2):
            p = (i + 0.5) / n * length - length / 2
            if along_x:
                k.box(length / n, size * 0.8, h, color, x=p, y=fixed, z=z)
            else:
                k.box(size * 0.8, length / n, h, color, x=fixed, y=p, z=z)


def round_tower(k, x, y, r, z0, h, slits=(0.0,), roof=False):
    """Tour ronde crénelée ; `slits` : angles (0 = face au lecteur) des meurtrières éclairées."""
    with k.at(x, y, z=z0, ground=False):
        k.cyl(r * 0.9, r, h, STONE_DARK, seg=8, top=STONE)
        k.cyl(r * 1.08, r * 0.98, 0.3, STONE_LIGHT, seg=8, z=h)
        for i in range(8):
            if i % 2 == 0:
                a = (i + 0.5) / 8 * TAU
                k.box(r * 0.5, r * 0.26, 0.22, STONE_LIGHT, x=math.cos(a) * r * 0.94, y=math.sin(a) * r * 0.94, z=h + 0.3,
                      rz=a + math.pi / 2)
        if roof:
            k.cone(r * 0.78, r * 1.5, IRON, seg=8, z=h + 0.3, shade=(0.9, 1.25))
        for a in slits:
            for zz in (h * 0.5, h * 0.78):
                k.box(0.13, 0.08, 0.36, SLIT, x=math.sin(a) * r * 0.93, y=-math.cos(a) * r * 0.93, z=zz, rz=a, bucket="glow")


def warship(k, x, y, rz=0.0, s=1.0):
    """Bâtiment de guerre gris, sans marque : proue vers +x."""
    with k.at(x, y, z=0.05, rz=rz, s=s, ground=False):
        k.add(hull_piece(2.7, 0.86, depth=0.3, free=0.36, bow=0.34, stern=0.3), HULL, top="#c9d0da")
        k.box(1.9, 0.6, 0.1, "#b9a98c", x=-0.05, z=0.3)
        k.box(0.62, 0.56, 0.34, "#c9d0da", x=-0.88, z=0.38)
        k.box(0.7, 0.64, 0.07, "#4f6f9a", x=-0.88, z=0.72)
        for mx, mh in ((0.38, 2.0), (-0.36, 1.7)):
            k.cyl(0.04, 0.05, mh, IRON, seg=5, x=mx, z=0.35)
            k.box(0.06, 0.98, mh * 0.44, "#e9edf2", x=mx + 0.07, z=0.35 + mh * 0.42, shade=(0.9, 1.05))
            k.box(0.05, 1.08, 0.05, IRON, x=mx + 0.03, z=0.35 + mh * 0.88)


def build(k):
    k.footprint(6.2)

    # Les niveaux engloutis : un large tambour sombre qui affleure, et le haut-fond autour.
    k.cyl(6.12, 6.3, 1.2, SHALLOW, seg=28, z=-1.14, shade=(0.8, 1.0))
    k.cyl(3.95, 4.1, 1.4, SUNK, seg=20, y=0.45, z=-1.18, shade=(0.8, 1.0))

    # L'anneau de quais, ouvert face au lecteur, et son parapet crénelé.
    k.add(revolve_piece([(5.2, -0.6), (6.02, -0.6), (5.92, 0.42), (5.2, 0.42)], 30, OPEN, TAU - OPEN), STONE_DARK, top=STONE)
    k.add(revolve_piece([(5.66, 0.38), (5.94, 0.38), (5.94, 0.74), (5.66, 0.74)], 30, OPEN, TAU - OPEN), STONE, top=STONE_LIGHT)
    n = 34
    for i in range(n):
        a = OPEN + 0.12 + (TAU - 2 * OPEN - 0.24) * i / (n - 1)
        k.box(0.42, 0.28, 0.2, STONE_LIGHT, x=math.sin(a) * 5.8, y=-math.cos(a) * 5.8, z=0.74, rz=a)
    # Les deux tours de la passe, lanternes allumées, et les tours de guet de l'anneau.
    for side in (-1, 1):
        a = side * (OPEN + 0.03)
        x, y = math.sin(a) * 5.58, -math.cos(a) * 5.58
        round_tower(k, x, y, 0.62, -0.3, 1.9, slits=(0.0,))
        k.cyl(0.2, 0.2, 0.3, SLIT, seg=6, x=x, y=y, z=1.9, bucket="glow")
        k.cone(0.34, 0.4, IRON, seg=6, x=x, y=y, z=2.2, shade=(0.9, 1.25))
    for a in (1.45, 2.5, TAU - 2.5, TAU - 1.45, math.pi):
        round_tower(k, math.sin(a) * 5.6, -math.cos(a) * 5.6, 0.5, -0.3, 1.6, slits=(a,))

    # Le donjon : un tambour de pierre, un bloc trapu, un étage, la tour centrale.
    with k.at(0, 0.45):
        k.cyl(3.3, 3.5, 1.5, STONE_DARK, seg=16, z=-1.0, top=STONE)
        k.add(taper_piece(4.5, 3.6, 4.1, 3.2, 3.0), STONE_DARK, z=0.5, top=STONE)
        k.box(4.3, 3.4, 0.2, STONE_LIGHT, z=3.5)
        crenels(k, 4.2, 3.3, 3.7, STONE_LIGHT)
        k.add(taper_piece(2.9, 2.2, 2.6, 1.9, 1.45), STONE_DARK, z=3.7, top=STONE)
        k.box(2.75, 2.05, 0.16, STONE_LIGHT, z=5.15)
        crenels(k, 2.7, 2.0, 5.31, STONE_LIGHT, size=0.26, h=0.22)
        round_tower(k, 0, 0.1, 0.78, 5.15, 1.5, slits=(0.0, 1.2, -1.2), roof=True)
        flag(k, 0, 0.1, h=1.0, color="#5b6d86", z=7.95, ground=False)
        # Bandeau de mousse et meurtrières sur la façade.
        k.box(4.34, 3.44, 0.12, MOSS, z=2.2)
        for sx in (-1, 1):
            for zz in (1.5, 2.6):
                k.box(0.14, 0.08, 0.42, SLIT, x=sx * 1.72, y=-1.72 + (zz - 0.5) * 0.067, z=zz, bucket="glow")
            k.box(0.14, 0.08, 0.36, SLIT, x=sx * 0.62, y=-1.0, z=4.3, bucket="glow")
        # Tours d'angle.
        for sx in (-1, 1):
            round_tower(k, sx * 2.18, -1.7, 0.72, 0.3, 4.2, slits=(sx * 0.5,))
            round_tower(k, sx * 2.18, 1.7, 0.66, 0.3, 4.7, slits=(sx * 1.6,))

        # La porte de fer, colossale, dans son avant-corps.
        with k.at(0, -1.78):
            k.add(taper_piece(2.7, 0.9, 2.5, 0.8, 2.95), STONE, z=0.5, top=STONE_LIGHT)
            crenels(k, 2.5, 0.8, 3.45, STONE_LIGHT, size=0.24, h=0.2)
            arch = [(-0.92, 0.0), (0.92, 0.0), (0.92, 1.45)]
            arch += [(math.cos(i / 6 * math.pi) * 0.92, 1.45 + math.sin(i / 6 * math.pi) * 0.8) for i in range(1, 6)]
            arch += [(-0.92, 1.45)]
            k.prism(arch, 0.16, IRON, y=-0.36, z=0.5, rx=math.pi / 2, shade=(0.85, 1.2))
            for zz in (1.0, 1.75):
                k.box(1.86, 0.08, 0.14, IRON_LIGHT, y=-0.56, z=zz)
            k.box(0.07, 0.08, 2.2, IRON_LIGHT, y=-0.56, z=0.52)
            for bx in (-0.62, -0.3, 0.3, 0.62):
                for zz in (1.03, 1.78):
                    k.box(0.09, 0.05, 0.09, "#c2cad6", x=bx, y=-0.62, z=zz)
            for sx in (-1, 1):
                k.box(0.16, 0.14, 0.26, SLIT, x=sx * 1.14, y=-0.5, z=2.0, bucket="glow")
        # Le débarcadère, devant la porte.
        k.box(2.4, 1.3, 0.5, STONE, y=-3.0, z=-0.1, top=STONE_LIGHT)
        for i in range(3):
            k.box(2.0, 0.22, 0.4 - i * 0.13, STONE_LIGHT, y=-3.74 - i * 0.2, z=-0.1)
        for sx in (-1, 1):
            k.cyl(0.09, 0.1, 0.3, IRON, seg=6, x=sx * 1.0, y=-3.45, z=0.4)

    # Deux navires de guerre à l'amarre dans le bassin.
    warship(k, -2.05, -4.45, rz=-math.pi / 2 - 0.42, s=0.95)
    warship(k, 2.05, -4.3, rz=-math.pi / 2 + 0.42, s=0.95)
