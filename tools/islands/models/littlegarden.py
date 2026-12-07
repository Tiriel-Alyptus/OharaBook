"""Little Garden : une jungle préhistorique entre deux volcans, des ossements géants et un dinosaure au long cou."""

import math

from lib import TAU, arc, ellipse, loft_piece
from motifs import bush, palm, rock

CAMERA = {"zoom": 1.15, "look": 2.0}

BONE = "#efe6cc"
BONE_DARK = "#cdbf9c"
LAVA = "#ff8a2e"
WATER = "#58bdf2"
DINO = "#6f93b8"
DINO_BELLY = "#b9cfdc"
MOUTH = -0.22
GREENS = ("#2f8a4a", "#3fa55a", "#57b356", "#2e7a4d", "#4aa84a")


def ribbon(k, points, width, color, lift=0.05, step=0.4, shade=(0.96, 1.06)):
    """Ruban posé sur le relief le long d'une ligne brisée : la rivière."""
    line = []
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        n = max(1, round(math.hypot(x1 - x0, y1 - y0) / step))
        line += [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) for i in range(n)]
    line.append(points[-1])
    sections = []
    for i, (x, y) in enumerate(line):
        xa, ya = line[max(i - 1, 0)]
        xb, yb = line[min(i + 1, len(line) - 1)]
        d = math.hypot(xb - xa, yb - ya) or 1.0
        nx, ny = -(yb - ya) / d * width / 2, (xb - xa) / d * width / 2
        zl = max(k.height(x + nx, y + ny), -0.02) + lift
        zr = max(k.height(x - nx, y - ny), -0.02) + lift
        sections.append([(x + nx, y + ny, zl - 0.45), (x - nx, y - ny, zr - 0.45), (x - nx, y - ny, zr), (x + nx, y + ny, zl)])
    k.add(loft_piece(sections), color, ground=False, shade=shade, jitter=0.02)


def volcano(k, x, y, r, h, drift=1.0, flows=(4.3, 5.2)):
    """Volcan : cône tronqué, cratère de lave, coulées et panache de fumée."""
    shape = [(1.16, -0.4), (0.98, 0.06), (0.76, 0.32), (0.55, 0.62), (0.41, 0.88), (0.36, 1.0)]
    with k.at(x, y):
        k.massif([(r * fr, h * fz if fz > 0 else fz) for fr, fz in shape], "#4a3f3c", seg=10, rough=0.08, twist=0.15,
                 top="#8a5442")
        k.torus(r * 0.36, r * 0.1, "#3a302e", seg=10, tube_seg=5, z=h)
        k.cyl(r * 0.32, r * 0.32, 0.2, LAVA, seg=10, z=h - 0.06, bucket="glow")
        # Coulées de lave sur le flanc tourné vers le lecteur.
        for a in flows:
            path = []
            for fr, fz in shape[2:]:
                rr = r * fr * 1.03 + 0.03
                wob = a + 0.12 * math.sin(fz * 9 + a)
                path.append((math.cos(wob) * rr, math.sin(wob) * rr, h * fz))
            k.tube(path, [0.06, 0.12, 0.15, 0.16], LAVA, seg=5, bucket="glow")
        # Fumée : des bouffées qui grossissent en montant.
        for i, (dz, rr) in enumerate(((0.55, 0.42), (1.25, 0.56), (2.05, 0.72))):
            k.blob(rr * r / 1.6, "#d9d4cf" if i else "#bdb6b0", detail=2, rough=0.2, squash=(1.15, 1, 0.85),
                   x=drift * 0.3 * i * i, y=0.1 * i, z=h + dz, shade=(0.82, 1.06))
    k.reserve(x, y, r * 1.1)


def jungle_tree(k, x, y, s=1.0, leaf="leaf", top="#8fd060"):
    """Arbre de jungle : fût haut, houppier large et aplati."""
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        k.cyl(0.1, 0.17, 1.5, "woodDark", seg=5, z=-0.2)
        k.blob(0.78, leaf, detail=2, rough=0.32, squash=(1.1, 1.1, 0.62), z=1.45, top=top)
        k.blob(0.46, leaf, detail=1, rough=0.25, squash=(1, 1, 0.7), x=0.55, y=0.15, z=1.05, top=top)
        k.blob(0.4, leaf, detail=1, rough=0.25, squash=(1, 1, 0.7), x=-0.4, y=-0.35, z=1.0, top=top)


def fern(k, x, y, s=1.0, leaf="#6fc04a"):
    """Fougère géante : une couronne de frondes."""
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        for i in range(5):
            with k.at(rz=i / 5 * TAU):
                k.cone(0.2, 0.85, leaf, seg=4, s=(1, 0.32, 1), ry=1.05, z=0.05, shade=(0.8, 1.12))


def bloom(k, x, y, s=1.0):
    """Fleur géante de la jungle."""
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        for i in range(5):
            with k.at(rz=i / 5 * TAU):
                k.cone(0.16, 0.42, "#e8503f", seg=4, s=(1, 0.4, 1), ry=1.15, z=0.1, shade=(0.85, 1.12), top="#ff9a6a")
        k.ball(0.13, "#ffd98a", z=0.12)


def ribcage(k, x, y, rz=0.0, s=1.0, n=6):
    """Cage thoracique géante : une rangée d'arches et l'échine par-dessus."""
    with k.at(x, y, rz=rz, s=s):
        spine = []
        for i in range(n):
            f = i / (n - 1)
            r = 1.05 - 0.45 * f * f - 0.15 * (1 - f) ** 3
            py = (i - (n - 1) / 2) * 0.62
            k.tube(arc(0, py, -0.05, r, -0.12, math.pi + 0.12, steps=7), [0.07, 0.11, 0.14, 0.15, 0.15, 0.14, 0.11, 0.07], BONE, seg=4,
                   shade=(0.82, 1.06))
            spine.append((0, py, r - 0.02))
        spine = [(0, spine[0][1] - 0.35, spine[0][2] - 0.25)] + spine + [(0, spine[-1][1] + 0.4, 0.3), (0, spine[-1][1] + 0.75, 0.0)]
        k.tube(spine, [0.12] + [0.19] * n + [0.12, 0.03], BONE_DARK, seg=5, top=BONE)


def skull(k, x, y, rz=0.0, s=1.0):
    """Crâne cornu, posé face au lecteur."""
    with k.at(x, y, rz=rz, s=s):
        k.blob(0.82, BONE, detail=2, rough=0.12, squash=(1.15, 1.0, 0.86), z=0.62, shade=(0.8, 1.06))
        # Le mufle, étiré vers l'avant.
        k.add(loft_piece([ellipse(0, -0.3, 0.5, 0.62, 0.45, 8), ellipse(0, -0.95, 0.38, 0.46, 0.34, 8),
                          ellipse(0, -1.45, 0.3, 0.32, 0.24, 8)]), BONE, shade=(0.8, 1.04))
        for sx in (-1, 1):
            k.ball(0.27, "#3a2f2a", x=sx * 0.45, y=-0.5, z=0.94, shade=(0.9, 1.0))
            k.ball(0.09, "#3a2f2a", x=sx * 0.14, y=-1.42, z=0.42, shade=(0.9, 1.0))
            # Cornes recourbées.
            horn = [(sx * 0.55, 0.0, 0.95), (sx * 1.15, -0.05, 1.25), (sx * 1.6, -0.2, 1.85), (sx * 1.65, -0.45, 2.55)]
            k.tube(horn, [0.26, 0.2, 0.12, 0.0], BONE_DARK, seg=6, top=BONE)
            # Dents.
            for j in range(3):
                k.cone(0.07, 0.22, BONE, seg=4, x=sx * (0.38 - 0.07 * j), y=-0.7 - 0.28 * j, z=0.2 - 0.03 * j, rx=math.pi)
        k.cone(0.14, 0.5, BONE_DARK, seg=5, y=-1.25, z=0.5, rx=-0.3, top=BONE)


def sauropod(k, x, y, rz=0.0, s=1.0):
    """Dinosaure au long cou : son encolure dépasse de la canopée. Tête vers +x."""
    with k.at(x, y, rz=rz, s=s):
        stations = ((-1.25, 0.16, 0.16, 1.45), (-0.8, 0.46, 0.5, 1.5), (0.0, 0.62, 0.68, 1.55), (0.7, 0.52, 0.56, 1.62),
                    (1.15, 0.3, 0.32, 1.78))
        k.add(loft_piece([ellipse(px, 0, cz, ry, rzz, 8, plane="yz") for px, ry, rzz, cz in stations]), DINO, shade=(0.72, 1.08))
        neck = [(1.0, 0, 1.75), (1.55, 0, 2.4), (1.85, 0, 3.3), (1.95, 0, 4.2), (2.15, 0, 4.75), (2.5, 0, 4.9)]
        k.tube(neck, [0.32, 0.27, 0.21, 0.17, 0.16, 0.15], DINO, seg=6, top=DINO_BELLY)
        k.blob(0.24, DINO, detail=1, rough=0.1, squash=(1.6, 0.95, 0.85), x=2.7, z=4.72, shade=(0.9, 1.1))
        k.ball(0.05, "#1d2a33", x=2.72, y=-0.2, z=4.95)
        tail = [(-1.1, 0, 1.45), (-1.7, -0.1, 1.15), (-2.1, -0.4, 0.8), (-2.3, -0.8, 0.5)]
        k.tube(tail, [0.26, 0.2, 0.12, 0.0], DINO, seg=6)
        for lx in (-0.6, 0.6):
            for ly in (-0.34, 0.34):
                k.cyl(0.17, 0.2, 1.4, DINO, seg=6, x=lx, y=ly, z=-0.15, shade=(0.7, 1.0))


def build(k):
    k.ground(6.8, 0.9, "#4f9f58", shore="sand", cliff="#8a7a66", strata="#5f574c", coves=[(MOUTH, 0.5)],
             hills=[(-3.6, 2.4, 0.8, 2.4), (3.8, 2.2, 0.7, 2.2)], patch="#3b8a52", phase=(2.0, 0.6, 3.4), rough=0.14)

    # Les deux volcans, de part et d'autre de l'île.
    volcano(k, -3.3, 2.3, 2.15, 5.8, drift=-1.0, flows=(4.2, 5.0))
    volcano(k, 3.4, 2.1, 1.95, 4.8, drift=1.0, flows=(4.5, 5.4))

    # La rivière sort d'entre les volcans et serpente jusqu'à la crique.
    mx, my = k.point(MOUTH, 1.06)
    river = [(0.3, 1.9), (0.7, 0.7), (-0.4, -0.4), (-0.5, -1.6), (0.5, -2.7), (-0.1, -3.9), (mx, my)]
    ribbon(k, river, 0.95, WATER, lift=0.1, step=0.28)
    for (x0, y0), (x1, y1) in zip(river, river[1:]):
        for t in (0.0, 0.5):
            k.reserve(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0.62)
    for d, side, r in ((0.1, 0.0, 0.4), (0.3, 0.45, 0.3), (0.25, -0.45, 0.3)):
        fx, fy = k.point(MOUTH + side * 0.16, 1.05 + d * 0.1)
        k.blob(r, "snow", detail=1, rough=0.25, squash=(1.25, 1.25, 0.4), x=fx, y=fy, z=0.0, ground=False, shade=(0.9, 1.05))

    for x, y, r in ((0.0, 2.3, 1.0), (0.75, 2.2, 0.8), (0.35, 2.6, 1.2)):
        rock(k, x, y, s=r, color="#8a7a66")

    # Le dinosaure : son long cou se dresse entre les deux volcans.
    sauropod(k, -0.8, 3.7, rz=-0.6, s=1.3)
    k.reserve(-0.4, 3.4, 1.7)

    # Les ossements géants : le crâne cornu à gauche, la cage thoracique à droite.
    skull(k, -3.1, -1.9, rz=-0.3, s=1.5)
    k.reserve(-3.1, -2.4, 1.9)
    k.reserve(-3.4, -4.0, 1.0)
    k.reserve(-4.9, -1.6, 1.0)
    k.reserve(-1.5, -2.2, 0.8)
    ribcage(k, 2.6, -2.2, rz=-0.95, s=1.3)
    k.reserve(2.6, -2.2, 2.0)
    k.reserve(3.2, -3.9, 1.1)
    k.reserve(1.4, -3.3, 0.9)
    k.reserve(1.3, -0.9, 0.7)
    for x, y in ((-4.3, -3.5), (-2.2, -4.2), (2.2, -4.0), (4.2, -3.4), (1.6, -1.2)):
        fern(k, x, y, s=1.1)

    # La jungle : grands arbres, fougères, palmiers sur la rive.
    k.scatter(30, 0.5, 6.5, 1.05, lambda x, y, i: jungle_tree(k, x, y, s=k.rand(0.95, 1.55), leaf=GREENS[i % len(GREENS)]))
    k.scatter(8, 0.5, 6.5, 0.8, lambda x, y, i: jungle_tree(k, x, y, s=k.rand(0.6, 0.8), leaf=GREENS[(i + 2) % len(GREENS)]))
    k.scatter(6, 0.5, 6.3, 0.7, lambda x, y, i: bloom(k, x, y, s=k.rand(0.9, 1.3)))
    k.scatter(14, 0.5, 6.4, 0.75, lambda x, y, i: fern(k, x, y, s=k.rand(0.8, 1.2), leaf="#6fc04a" if i % 2 else "#8fd060"))
    k.scatter(8, 1.0, 6.4, 0.7, lambda x, y, i: bush(k, x, y, s=k.rand(0.9, 1.4), leaf="#2e7a4d"))
    for a in (MOUTH - 0.42, MOUTH + 0.4, MOUTH + 0.62):
        palm(k, *k.point(a, 0.9), s=1.2)
    for a in (1.2, 2.1, 3.2, 4.2, 5.2):
        x, y = k.point(a, 1.05)
        rock(k, x, y, s=k.rand(0.9, 1.5), color="#8a7a66", ground=False, z=-0.1)
