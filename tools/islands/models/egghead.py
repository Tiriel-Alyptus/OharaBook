"""Egghead : l'île du futur — une base tropicale, une ville de bâtiments ronds et colorés, et, sur un anneau de nuages, l'œuf géant à la coquille fêlée."""

import math

from lib import TAU, Piece, mix
from motifs import bush, palm, patch, rock, tree

PINK = "#f0649a"
CYAN = "#35c3d6"
YELLOW = "#f8cf45"
VIOLET = "#8b6fe0"
ORANGE = "#f58a3c"
LIME = "#9bd94e"
WHITE = "#f6f7fb"
CLOUD = "#f1ecf6"
PLAZA = "#e7e2f0"
DOOR = "#3b4466"

# Centre de la colonne de nuages et de l'œuf.
CX, CY = 0.0, 2.3
CLOUD_Z = 5.8

CAMERA = {"zoom": 1.1}


def gloss(color, t=0.25):
    """Teinte éclaircie : le haut d'un bâtiment verni."""
    return mix(color, "#ffffff", t)


def egg(radius, height, t):
    """Profil d'œuf : (rayon, z) pour t de 0 (gros bout, en bas) à 1 (pointe)."""
    th = t * math.pi
    return radius * math.sin(th) * (1 + 0.22 * math.cos(th)), height * (1 - math.cos(th)) / 2


def shell_piece(k, radius, height, t0, t1, seg=18, rings=5, jag=0.05):
    """Coquille fêlée : un œuf coupé en dents de scie, refermé vers l'intérieur."""
    verts, faces = [], []
    for i in range(rings + 1):
        t = t0 + (t1 - t0) * i / rings
        for j in range(seg):
            a = j / seg * TAU
            tt = t
            if i == rings:
                # Bord en dents : une pointe sur deux monte, l'autre descend.
                tt += jag * (1 if j % 2 else -0.75) * k.rand(0.55, 1.25)
            r, z = egg(radius, height, tt)
            verts.append((math.cos(a) * r, math.sin(a) * r, z))
    # Lèvre intérieure puis fond, cachés sous le dôme.
    r, z = egg(radius * 0.8, height, t1 - jag * 1.6)
    for j in range(seg):
        a = j / seg * TAU
        verts.append((math.cos(a) * r, math.sin(a) * r, z))
    center = len(verts)
    verts.append((0, 0, z - 0.3))
    for i in range(rings + 1):
        for j in range(seg):
            j2 = (j + 1) % seg
            a, b = i * seg, (i + 1) * seg
            faces.append((a + j, a + j2, b + j2, b + j))
    last = (rings + 1) * seg
    for j in range(seg):
        faces.append((last + j, last + (j + 1) % seg, center))
    faces.append(tuple(reversed(range(seg))))
    return Piece(verts, faces)


def big_egg(k, x, y, z, radius=2.3, height=5.7):
    """L'œuf-laboratoire, enfoncé dans le nuage : coquille blanche fêlée, dôme lisse qui en dépasse."""
    t0, crack = 0.2, 0.6
    base = egg(radius, height, t0)[1]
    with k.at(x, y, z=z - base, ground=False):
        k.add(shell_piece(k, radius, height, t0, crack), WHITE, shade=(0.8, 1.06), jitter=0.0)
        inner = [egg(radius * 0.9, height, crack - 0.14 + (1.14 - crack) * i / 7) for i in range(8)]
        inner[-1] = (0.0, height)
        k.lathe(inner, "#ffd76a", seg=18, top="#fff3c4", shade=(0.9, 1.06), jitter=0.0)
        # Ceinture rose, hublots et porte du hangar, côté lecteur.
        r, zz = egg(radius, height, 0.3)
        k.torus(r + 0.02, 0.13, PINK, seg=18, tube_seg=5, z=zz)
        r, zz = egg(radius, height, 0.43)
        for i in range(7):
            a = -math.pi / 2 + (i - 3) * 0.36
            k.box(0.3, 0.12, 0.36, "window", x=math.cos(a) * r, y=math.sin(a) * r, z=zz - 0.18, rz=a + math.pi / 2,
                  bucket="glow")
        r, zz = egg(radius, height, 0.24)
        k.box(0.8, 0.3, 0.9, DOOR, y=-r - 0.02, z=zz - 0.1)
        # Antenne.
        k.cyl(0.03, 0.05, 0.6, "steel", seg=5, z=height - 0.05)
        k.ball(0.1, PINK, z=height + 0.5)


def cloud_ring(k, x, y, z, r=2.45, n=8):
    """Anneau de nuages épais, plein au centre."""
    k.blob(r * 0.95, CLOUD, detail=2, rough=0.1, squash=(1, 1, 0.42), x=x, y=y, z=z - 0.1, ground=False, shade=(0.74, 1.05))
    for i in range(n):
        a = i / n * TAU + 0.2
        rr = k.rand(1.15, 1.4)
        k.blob(rr, CLOUD, detail=2, rough=0.16, squash=(1.2, 1.2, 0.72), x=x + math.cos(a) * r, y=y + math.sin(a) * r,
               z=z + k.rand(-0.15, 0.15), ground=False, shade=(0.72, 1.06), rz=k.rand(0, TAU))


def cloud_stem(k, x, y, z0, z1):
    """Colonne de nuages qui porte l'anneau."""
    steps = ((0.0, 1.35, 0.0, 0.0), (0.24, 0.95, 0.3, -0.1), (0.48, 0.8, -0.2, 0.1), (0.72, 0.95, 0.15, 0.1))
    for t, r, dx, dy in steps:
        k.blob(r, CLOUD, detail=2, rough=0.18, squash=(1.1, 1.1, 0.85), x=x + dx, y=y + dy, z=z0 + (z1 - z0) * t,
               ground=False, shade=(0.72, 1.04), rz=k.rand(0, TAU))


def capsule(k, x, y, r, h, color, s=1.0, band="window", antenna=False):
    """Tour-gélule : fût lisse, calotte ronde, bandeau de fenêtres."""
    with k.at(x, y, s=s):
        profile = [(r * 0.92, -0.35), (r, 0.12), (r, h - r)]
        profile += [(r * math.cos(i / 4 * math.pi / 2), h - r + r * math.sin(i / 4 * math.pi / 2)) for i in range(1, 5)]
        k.lathe(profile, color, seg=10, top=gloss(color), shade=(0.82, 1.08))
        k.cyl(r * 1.1, r * 1.1, 0.12, WHITE, seg=10, z=0.0)
        k.cyl(r * 1.03, r * 1.03, 0.12, band, seg=10, z=(h - r) * 0.62, bucket="glow")
        if antenna:
            k.cyl(0.02, 0.035, 0.5, "steel", seg=4, z=h - 0.03)
            k.ball(0.07, YELLOW, z=h + 0.42)
    k.reserve(x, y, r * s + 0.35)


def bulb(k, x, y, r, h, color, ring=WHITE, s=1.0):
    """Boule sur pied, ceinte d'un anneau."""
    with k.at(x, y, s=s):
        k.lathe([(r * 0.55, -0.3), (r * 0.3, 0.2), (r * 0.24, h)], WHITE, seg=7)
        k.ball(r, color, detail=2, z=h + r * 0.75, top=gloss(color), shade=(0.8, 1.08))
        k.torus(r * 1.12, r * 0.13, ring, seg=12, tube_seg=4, z=h + r * 0.75, rx=0.18)
        k.box(r * 0.5, 0.08, r * 0.3, "window", y=-r * 0.96, z=h + r * 0.62, bucket="glow")
    k.reserve(x, y, r * s + 0.35)


def pod(k, x, y, r, color, s=1.0, rz=0.0):
    """Maison-dôme."""
    with k.at(x, y, s=s, rz=rz):
        k.cyl(r * 1.06, r * 1.1, 0.4, WHITE, seg=10, z=-0.28)
        k.dome(r, color, seg=10, rings=3, z=0.1, top=gloss(color), shade=(0.84, 1.08))
        k.box(r * 0.42, 0.1, r * 0.5, DOOR, y=-r * 0.98, z=0.1)
        k.ball(r * 0.16, "window", x=r * 0.55, y=-r * 0.72, z=r * 0.42, bucket="glow")
    k.reserve(x, y, r * s + 0.3)


def factory(k, x, y):
    """L'usine : gros tambour sous coupole, cheminées et tuyaux."""
    with k.at(x, y):
        k.cyl(1.4, 1.5, 1.25, "#2a9fb0", seg=12, z=-0.35)
        k.torus(1.42, 0.1, WHITE, seg=12, tube_seg=4, z=0.9)
        k.dome(1.3, CYAN, seg=12, rings=3, squash=0.55, z=0.9, top="#a9ecf0", shade=(0.86, 1.08))
        k.cyl(1.43, 1.43, 0.14, "window", seg=12, z=0.42, bucket="glow")
        k.box(0.5, 0.1, 0.55, DOOR, y=-1.45, z=-0.05)
        for cx, cy, h, c in ((-0.75, 0.55, 2.5, ORANGE), (0.1, 0.85, 3.1, PINK)):
            k.cyl(0.24, 0.3, h, c, seg=8, x=cx, y=cy, z=0.6, top=gloss(c))
            k.torus(0.3, 0.06, WHITE, seg=8, tube_seg=4, x=cx, y=cy, z=0.6 + h)
    k.reserve(x, y, 1.9)


def pipe(k, points, color, r=0.13):
    """Tuyau : points (x, y, hauteur au-dessus du sol)."""
    k.tube([(x, y, k.height(x, y) + dz) for x, y, dz in points], r, color, seg=6)


def saucer(k, x, y, z, s=1.0, color=WHITE):
    """Disque volant : soucoupe et son anneau de lumière."""
    with k.at(x, y, z=z, s=s, ground=False):
        k.lathe([(0.0, 0.0), (0.46, 0.08), (0.6, 0.17), (0.46, 0.24), (0.0, 0.3)], color, seg=10)
        k.dome(0.26, PINK, seg=8, rings=2, z=0.24)
        k.torus(0.68, 0.05, "#8ff3ff", seg=12, tube_seg=4, z=0.17, bucket="glow")


def build(k):
    k.ground(6.7, 1.25, "grass", shore="sand", cliff="#c9824c", strata="#a8623a", coves=[(0.45, 0.72)],
             patch="grassLight", phase=(0.9, 2.6, 4.0), hills=[(CX, CY, 0.35, 2.6)])

    # La colonne de nuages, l'anneau, et l'œuf géant posé dessus.
    cloud_stem(k, CX, CY, k.height(CX, CY) + 0.5, CLOUD_Z - 0.9)
    cloud_ring(k, CX, CY, CLOUD_Z)
    big_egg(k, CX, CY + 0.2, CLOUD_Z + 0.35)
    k.reserve(CX, CY, 1.9)
    # Le petit laboratoire à coupole et deux tours, au bord du nuage.
    with k.at(CX + 2.3, CY - 1.7, z=CLOUD_Z + 0.7, ground=False):
        k.cyl(0.86, 0.9, 0.5, WHITE, seg=10, z=-0.3)
        k.dome(0.8, WHITE, seg=10, rings=3, z=0.2, cap=(CYAN, 0.62))
        k.cyl(0.83, 0.83, 0.1, "window", seg=10, z=0.02, bucket="glow")
    with k.at(CX - 2.5, CY - 1.4, z=CLOUD_Z + 0.65, ground=False):
        for dx, dy, r, h, c in ((0.0, 0.0, 0.34, 1.5, PINK), (0.6, -0.35, 0.26, 1.0, VIOLET)):
            profile = [(r, -0.3), (r, h - r), (r * 0.7, h - r * 0.3), (0.0, h)]
            k.lathe(profile, c, seg=8, x=dx, y=dy, top=gloss(c))
            k.cyl(r * 1.04, r * 1.04, 0.09, "window", seg=8, x=dx, y=dy, z=(h - r) * 0.6, bucket="glow")
    # Un anneau de lumière autour de l'œuf, deux disques volants.
    k.torus(2.95, 0.05, "#8ff3ff", seg=24, tube_seg=4, x=CX, y=CY + 0.2, z=CLOUD_Z + 2.9, rx=0.2, ry=-0.12, ground=False,
            bucket="glow")
    saucer(k, -5.6, -2.4, 5.0, s=1.2)
    saucer(k, 5.6, -1.2, 5.6, s=1.0, color=YELLOW)

    # La ville du futur, devant la colonne.
    patch(k, 0.4, -1.7, 1.3, PLAZA, seg=10)
    k.reserve(0.4, -1.7, 1.0)
    factory(k, -2.6, 0.3)
    capsule(k, 1.8, -0.2, 0.6, 3.0, PINK, antenna=True)
    capsule(k, 3.2, 1.0, 0.5, 2.2, VIOLET)
    capsule(k, -0.8, -3.0, 0.5, 1.8, YELLOW)
    capsule(k, -4.6, 1.7, 0.46, 2.0, VIOLET, antenna=True)
    bulb(k, 3.5, -1.7, 0.58, 0.9, CYAN, ring=YELLOW)
    bulb(k, -4.4, -1.5, 0.5, 0.75, ORANGE)
    bulb(k, 5.1, 1.6, 0.45, 0.8, LIME)
    pod(k, 1.7, -3.2, 0.68, ORANGE, rz=0.2)
    pod(k, -2.6, -2.9, 0.75, PINK, rz=-0.3)
    pod(k, 0.3, -4.5, 0.52, CYAN)
    # Une serre sous bulle de verre.
    with k.at(-0.5, -0.6):
        k.cyl(0.74, 0.78, 0.3, WHITE, seg=10, z=-0.2)
        k.blob(0.36, "leaf", detail=1, z=0.42)
        k.cyl(0.05, 0.06, 0.3, "wood", seg=4, z=0.05)
        k.dome(0.7, "#bfeff5", seg=10, rings=3, z=0.1, bucket="glass")
    k.reserve(-0.5, -0.6, 0.9)

    # Les tuyaux : de l'usine à la colonne, et d'une tour à l'autre.
    pipe(k, [(-1.5, 0.8, 0.9), (-1.0, 1.3, 1.7), (-0.5, 1.8, 1.7)], ORANGE, r=0.16)
    pipe(k, [(-2.6, -1.1, 0.3), (-2.3, -1.9, 0.14), (-1.4, -2.2, 0.14), (-0.6, -2.0, 0.14)], YELLOW)
    pipe(k, [(1.3, -1.9, 0.14), (1.9, -1.5, 0.14), (2.0, -0.8, 0.5)], YELLOW)
    pipe(k, [(2.3, 0.0, 1.5), (2.7, 0.5, 1.8), (2.9, 0.8, 1.4)], CYAN)
    pipe(k, [(3.3, -1.2, 0.7), (2.9, -0.7, 1.0), (2.3, -0.4, 0.9)], ORANGE, r=0.1)

    # Palmiers, arbres et buissons de la base tropicale.
    cx, cy = k.point(0.45, 0.8)
    for dx, dy, s, lean in ((-0.5, 0.1, 1.2, 0.5), (0.5, 0.5, 1.0, -0.4), (0.0, -0.4, 0.9, 0.3)):
        palm(k, cx + dx, cy + dy, s=s, lean=lean)
    k.reserve(cx, cy, 1.0)
    k.scatter(11, 4.3, 6.4, 0.95, lambda x, y, i: palm(k, x, y, s=k.rand(0.9, 1.2), lean=k.rand(0.25, 0.55)), margin=0.05)
    k.scatter(6, 2.2, 6.0, 0.9, lambda x, y, i: tree(k, x, y, s=k.rand(0.7, 1.0), leaf="leaf", top="grassLight"))
    k.scatter(9, 1.5, 6.2, 0.7, lambda x, y, i: bush(k, x, y, s=k.rand(0.7, 1.1), leaf="leaf"))

    # Rochers de glace pâle, tout autour, dans la mer d'hiver.
    for a in (0.0, 1.3, 2.1, 2.9, 3.6, 4.4, 5.1, 5.8):
        x, y = k.point(a, k.rand(1.06, 1.17))
        k.blob(k.rand(0.45, 0.8), "ice", detail=1, rough=0.32, squash=(1.2, 1, 0.6), x=x, y=y, z=0.05, ground=False,
               top="snow")
    for a in (2.5, 4.0, 5.5):
        x, y = k.point(a, 1.12)
        rock(k, x, y, s=k.rand(0.7, 1.1), color="#d8eef8", ground=False, z=0.0)
