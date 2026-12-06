"""Archipel de Boin : la « forêt de la gourmandise », une île-fleur carnivore aux pétales dentés, pleine de champignons, de courges et de plantes à mâchoires."""

import math

from lib import TAU, loft_piece
from motifs import bush

CAMERA = {"zoom": 1.08, "look": 3.2}

LIME = "#a6dc3a"
LIME_LIGHT = "#d6f05a"
GREEN = "#58b53e"
GREEN_DEEP = "#2f8a4a"
MAGENTA = "#e63392"
PINK = "#ff9acb"
CRIMSON = "#cf1f5c"
CORAL = "#ff7a5e"
ORANGE = "#ff8a2e"
YELLOW = "#ffd23f"
CREAM = "#fff1cc"
PURPLE = "#8a3aa8"
COVE = 0.0

# Largeur d'une lame le long de sa nervure (part de la longueur, part de la largeur).
PETAL = ((0.0, 0.5), (0.14, 0.8), (0.3, 0.96), (0.46, 1.0), (0.62, 0.92), (0.76, 0.72), (0.89, 0.42), (1.0, 0.08))
JAW = ((0.0, 0.4), (0.15, 0.8), (0.35, 1.0), (0.58, 1.0), (0.78, 0.84), (0.92, 0.52), (1.0, 0.14))
LEAF = ((0.0, 0.2), (0.15, 0.6), (0.35, 0.95), (0.5, 1.0), (0.7, 0.8), (0.88, 0.4), (1.0, 0.04))


def shape(profile, t):
    for (t0, w0), (t1, w1) in zip(profile, profile[1:]):
        if t <= t1:
            return w0 + (w1 - w0) * (t - t0) / (t1 - t0)
    return profile[-1][1]


def blade(k, length, width, lean, curl, color, top=None, lining=None, lining_top=None, fangs=None, cup=0.24, thick=0.3,
          profile=PETAL, steps=7, fang=0.55, per=2, first=2, splay=0.5, fine=True):
    """
    Lame charnue (pétale, mâchoire, feuille géante) dans le repère courant : elle part de l'origine, penche de `lean`
    vers -y puis s'enroule de `curl` vers +y. Sa face creuse regarde +y ; `lining` la double d'une seconde teinte,
    `fangs` borde ses deux rives de dents. `fine=False` : section en losange, pour les simples feuilles.
    """
    frames = []
    y = z = 0.0
    for i in range(steps + 1):
        t = i / steps
        if i:
            tm = lean - curl * (t - 0.5 / steps)
            y -= math.sin(tm) * length / steps
            z += math.cos(tm) * length / steps
        frames.append((y, z, lean - curl * t, width * shape(profile, t)))

    def section(frame, outer, inner, grow, off):
        fy, fz, th, w = frame
        ny, nz = math.cos(th), math.sin(th)
        tk = thick * min(1.0, 1.6 * w / width)
        pts = []
        for us, fat in ((outer, 0.0), (inner, tk)):
            for u in us:
                c = cup * w * (u * grow) ** 2 + off + fat * (1 - u * u)
                pts.append((u * grow * w / 2, fy + ny * c, fz + nz * c))
        return pts

    outer, inner = ((-1, -0.5, 0, 0.5, 1), (0.5, 0, -0.5)) if fine else ((-1, 0, 1), (0,))
    k.add(loft_piece([section(f, outer, inner, 1.0, 0.0) for f in frames]), color, top=top, shade=(0.78, 1.08))
    if lining:
        k.add(loft_piece([section(f, (-1, 0, 1), (0.5, 0, -0.5), 0.84, 0.07) for f in frames]), lining, top=lining_top,
              shade=(0.9, 1.1))
    if fangs:
        for i in range(first, steps):
            for j in range(per):
                f = j / per
                fy, fz, th, w = (frames[i][n] + (frames[i + 1][n] - frames[i][n]) * f for n in range(4))
                ny, nz, dy, dz = math.cos(th), math.sin(th), -math.sin(th), math.cos(th)
                size = fang * (0.6 + 0.4 * w / width)
                for sx in (-1, 1):
                    c = cup * w
                    bx, by, bz = sx * w / 2, fy + ny * c, fz + nz * c
                    vx, vy, vz = sx * splay, ny * 0.8 + dy * 0.25, nz * 0.8 + dz * 0.25
                    n = math.sqrt(vx * vx + vy * vy + vz * vz)
                    vx, vy, vz = vx / n, vy / n, vz / n
                    k.tube([(bx - vx * 0.12, by - vy * 0.12, bz - vz * 0.12), (bx + vx * size, by + vy * size, bz + vz * size)],
                           [size * 0.26, 0], fangs, seg=4, shade=(0.9, 1.08))


def petal(k, a, root, length, width, lean, curl):
    """Pétale-mâchoire du pourtour, planté dans la direction a (0 = face au lecteur)."""
    x, y = k.point(a, root)
    with k.at(x, y, z=-0.5, rz=a):
        blade(k, length, width, lean, curl, GREEN, top=LIME, lining=MAGENTA, lining_top=PINK, fangs=CREAM, fang=0.62)
    k.reserve(x, y, width * 0.3)


def flytrap(k, x, y, h, s=1.0, rz=0.0, tilt=0.75, reach=1.0, jaw=3.0, gape=(0.8, 0.38), curl=0.95, steps=7, per=2,
            leaves=3):
    """Plante carnivore : tige épaisse et tête à deux mâchoires dentées, gueule ouverte vers le lecteur."""
    with k.at(x, y, rz=rz, s=s):
        hy = -reach
        f = jaw / 3.0
        stem = [(0.0, 0.5, -0.4), (0.25, 0.75, h * 0.3), (-0.15, 0.55, h * 0.62), (0.0, hy + 0.7, h * 0.9), (0.0, hy, h)]
        k.tube(stem, [0.6 * f, 0.48 * f, 0.4 * f, 0.36 * f, 0.42 * f], GREEN_DEEP, seg=6, top=GREEN, shade=(0.78, 1.06))
        for la, ll in ((0.9, 2.8), (-1.3, 2.4), (2.9, 2.6))[:leaves]:
            with k.at(0.0, 0.5, 0.0, rz=la):
                blade(k, ll, 1.5, 1.0, -0.35, GREEN, top=LIME, cup=0.12, thick=0.16, profile=LEAF, steps=4, fine=False)
        with k.at(0.0, hy, h, rx=tilt):
            k.blob(0.72 * f, GREEN, detail=1, rough=0.12, squash=(1.2, 1.0, 0.8), z=-0.5 * f, top=LIME)
            k.ball(0.5 * f, CRIMSON, detail=1, z=0.1 * f, shade=(0.8, 1.0))
            for side, lean in ((0.0, gape[0]), (math.pi, gape[1])):
                with k.at(0.0, -0.22 * f * math.cos(side), 0.0, rz=side):
                    blade(k, jaw, jaw, lean, curl, LIME, top=LIME_LIGHT, lining=CRIMSON, lining_top=CORAL, fangs=CREAM, cup=0.3,
                          thick=0.3 * f, profile=JAW, steps=steps, per=per, first=1, fang=0.6 * f, splay=0.3)
    k.reserve(x, y, 1.2 * s)


def mushroom(k, x, y, s=1.0, cap=ORANGE, top=YELLOW, spots=True):
    """Champignon géant à chapeau tacheté."""
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        k.lathe([(0.3, -0.2), (0.2, 0.55), (0.17, 1.05)], CREAM, seg=6, shade=(0.8, 1.02))
        k.lathe([(0.2, 0.92), (0.86, 0.9), (0.82, 1.08), (0.56, 1.36), (0.22, 1.54), (0, 1.58)], cap, seg=8, top=top, shade=(0.84, 1.08))
        if spots:
            for a, r, z in ((0.3, 0.72, 1.12), (2.2, 0.66, 1.18), (4.3, 0.7, 1.14), (5.4, 0.36, 1.4)):
                k.cone(0.15, 0.16, CREAM, seg=5, x=math.cos(a) * r, y=math.sin(a) * r, z=z, shade=(1, 1.06))
    k.reserve(x, y, 0.7 * s)


def gourd(k, x, y, s=1.0, colors=(ORANGE, CREAM), lying=False, rz=0.0):
    """Courge ventrue à rayures : des tranches de deux teintes."""
    profile = [(0.0, 0.0), (0.56, 0.12), (0.7, 0.42), (0.6, 0.74), (0.34, 1.0), (0.0, 1.22)]
    with k.at(x, y, z=0.5 * s if lying else 0.0, rz=rz, s=s):
        with k.at(0, 0, 0, rx=1.35 if lying else 0.12, ry=0.1):
            for i, (a, b) in enumerate(zip(profile, profile[1:])):
                k.lathe([a, b], colors[i % 2], seg=7, shade=(0.92, 1.06))
            k.tube([(0, 0, 1.16), (0.05, 0, 1.4), (0.2, 0, 1.5)], [0.07, 0.06, 0.03], GREEN_DEEP, seg=4)
    k.reserve(x, y, 0.75 * s)


def rosette(k, x, y, s=1.0, n=4, color=GREEN, top=LIME, lean=0.95):
    """Touffe de feuilles énormes."""
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        for i in range(n):
            with k.at(0, 0, -0.1, rz=i / n * TAU):
                blade(k, 2.0, 1.1, lean + 0.2 * (i % 2), -0.5, color, top=top, cup=0.14, thick=0.14, profile=LEAF, steps=4, fine=False)
    k.reserve(x, y, 0.8 * s)


def tendril(k, x, y, s=1.0, rz=0.0, color=PURPLE):
    """Liane dressée, enroulée en crosse."""
    with k.at(x, y, s=s, rz=rz):
        path = [(0, 0, -0.2), (0.12, 0, 0.8), (0.0, 0, 1.6)]
        for i in range(1, 8):
            a = math.pi - i * 0.85
            r = 0.5 * (1 - i / 9)
            path.append((0.5 + math.cos(a) * r, 0, 1.6 + math.sin(a) * r + i * 0.02))
        k.tube(path, [0.13, 0.12, 0.11] + [0.1 - 0.01 * i for i in range(1, 8)], color, seg=4, top=PINK)


def liana(k, start, end, sag, color=PURPLE, n=6):
    """Liane tendue entre deux points (altitudes absolues), qui pend de `sag` en son milieu."""
    path = []
    for i in range(n + 1):
        t = i / n
        path.append((start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t,
                     start[2] + (end[2] - start[2]) * t - sag * 4 * t * (1 - t)))
    k.tube(path, 0.13, color, seg=4, shade=(0.9, 1.1))


def bloom(k, x, y, s=1.0, color=MAGENTA, top=PINK):
    """Grosse fleur à corolle pointue."""
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        for i in range(5):
            with k.at(rz=i / 5 * TAU):
                k.cone(0.17, 0.46, color, seg=4, s=(1, 0.4, 1), ry=1.15, z=0.12, shade=(0.85, 1.12), top=top)
        k.ball(0.14, YELLOW, z=0.14)


def build(k):
    k.ground(6.8, 0.9, "#7fcc4a", shore="#ecd9a0", cliff="#2f8050", strata="#6f3f86", coves=[(COVE, 0.4)], patch="#55b548",
             hills=[(0.3, 1.6, 0.6, 2.6)], amp=(0.045, 0.03, 0.02), phase=(1.2, 0.4, 2.6), rough=0.12)

    # La couronne de pétales dentés : couchés devant pour laisser voir l'intérieur, dressés et recourbés au fond.
    for sign in (-1, 1):
        petal(k, sign * 0.82, 0.74, 3.5, 3.5, 1.25, 0.85)
        petal(k, sign * 1.5, 0.8, 4.7, 3.8, 0.95, 1.2)
        petal(k, sign * 2.18, 0.84, 5.9, 4.0, 0.7, 1.4)
        petal(k, sign * 2.83, 0.86, 6.6, 4.0, 0.55, 1.5)

    # Les deux grandes têtes carnivores, au cœur de la fleur.
    flytrap(k, 0.0, 2.2, 5.5, rz=-0.45, tilt=0.85, reach=1.3, jaw=4.6, gape=(0.85, 0.45), curl=0.5)
    flytrap(k, 2.7, 0.4, 4.4, s=0.85, rz=0.8, tilt=0.65, reach=0.9, gape=(0.85, 0.45), curl=0.7, leaves=2)

    # Deux petites, à l'avant.
    flytrap(k, -3.2, -1.0, 3.4, s=0.66, rz=-0.6, tilt=0.7, steps=4, per=1, leaves=0)
    flytrap(k, 3.2, -2.4, 3.2, s=0.5, rz=0.6, tilt=0.8, steps=4, per=1, leaves=0)

    # Champignons géants et courges rayées.
    mushroom(k, -2.3, 1.6, s=2.0)
    mushroom(k, -3.7, 0.7, s=1.2, cap=MAGENTA, top=PINK)
    mushroom(k, 1.2, -2.3, s=1.35, cap="#f2543a", top=ORANGE)
    mushroom(k, -0.8, -3.3, s=0.9, cap=CORAL, top=YELLOW)
    mushroom(k, 4.1, -0.6, s=1.0, cap=ORANGE, top=YELLOW)
    gourd(k, -1.3, -1.5, s=1.5, colors=(ORANGE, CREAM), lying=True, rz=0.6)
    gourd(k, 0.6, -4.2, s=1.2, colors=(YELLOW, GREEN), rz=0.3)
    gourd(k, 2.5, -3.5, s=0.9, colors=(MAGENTA, CREAM), lying=True, rz=-0.8)
    gourd(k, -2.6, -2.9, s=1.0, colors=(PURPLE, PINK))

    # Feuilles énormes, lianes en crosse.
    rosette(k, -1.9, -4.2, s=1.0)
    rosette(k, -0.3, -0.3, s=1.1, color=GREEN_DEEP, top=LIME)
    tendril(k, -4.2, -1.9, s=1.3, rz=0.4)
    tendril(k, 0.9, -0.7, s=1.5, rz=2.6)
    liana(k, (-0.3, 0.9, 6.3), (3.2, -0.1, 4.5), 1.6)
    liana(k, (-0.8, 1.0, 6.3), (-2.4, 1.5, 4.0), 0.9)

    # Le sous-bois : buissons acides, fleurs, petits champignons.
    greens = (LIME, GREEN, GREEN_DEEP, "#7fd04a")
    k.scatter(14, 0.6, 4.6, 0.8, lambda x, y, i: bush(k, x, y, s=k.rand(1.0, 1.7), leaf=greens[i % len(greens)]))
    k.scatter(6, 0.6, 4.6, 0.7, lambda x, y, i: bloom(k, x, y, s=k.rand(1.0, 1.5), color=(MAGENTA, ORANGE, YELLOW)[i % 3],
                                                    top=(PINK, YELLOW, CREAM)[i % 3]))
    k.scatter(5, 0.6, 4.6, 0.7, lambda x, y, i: mushroom(k, x, y, s=k.rand(0.4, 0.6), cap=(ORANGE, MAGENTA)[i % 2],
                                                       top=(YELLOW, PINK)[i % 2], spots=False))

    # Le calice : des sépales pointus qui dépassent entre les pétales.
    for a in (0.42, 1.16, 1.84, 2.5, TAU / 2, -2.5, -1.84, -1.16, -0.42):
        x, y = k.point(a, 0.8)
        with k.at(x, y, z=-0.05, rz=a):
            blade(k, 2.2, 1.25, 1.4, -0.6, GREEN_DEEP, top=GREEN, cup=0.1, thick=0.2, profile=LEAF, steps=4, fine=False)
