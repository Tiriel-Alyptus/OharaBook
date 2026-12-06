"""Amazon Lily : une île de jungle dont la montagne creuse abrite un village aux toits rouges retroussés et un palais-pagode, sous la garde de serpents de pierre géants dressés au sommet."""

import math

from lib import TAU, Piece, ellipse, loft_piece, smoothstep
from mathutils import Vector, noise
from motifs import bush, palm, path, rock, tree

CX, CY = 0.0, 0.9  # centre de la montagne
RO, R_OUT, R_IN, RF = 4.5, 3.0, 2.8, 2.1  # pied, crête (bord extérieur, bord intérieur), fond du cratère
BASE = 0.6

ROCK = "#8f6243"
ROCK_TOP = "#dcb88a"
SNAKE = "#b9b7a6"
SNAKE_LIGHT = "#eceadb"
RED = "#d23d32"
COLUMN = "#b52f2a"
STONE = "#e6dab8"
TERRACE = "#d8c79b"
BONE = "#f6f1e0"

CAMERA = {"zoom": 1.12, "look": 3.7}


def opening(a):
    """1 dans l'échancrure qui regarde le lecteur, 0 ailleurs."""
    return 1 - smoothstep(0.55, 0.98, abs(a))


def floor(dy):
    """Fond du cratère : il monte de l'entrée vers le fond."""
    return 1.0 + 1.9 * min(1.0, max(0.0, (dy + 2.2) / 3.6))


def crest(a):
    back = 0.5 - 0.5 * math.cos(a)
    return 6.2 + 1.5 * back + 0.45 * math.sin(3 * a + 0.8) + 0.3 * math.sin(7 * a)


def mh(x, y):
    """Altitude de la montagne en (x, y) : un fer à cheval ouvert vers le lecteur."""
    dx, dy = x - CX, y - CY
    r = math.hypot(dx, dy)
    a = math.atan2(dx, -dy)
    w = opening(a)
    top = crest(a) * (1 - w) + floor(-R_OUT * math.cos(a)) * w
    if r >= R_OUT:
        t = min(1.0, max(0.0, (RO - r) / (RO - R_OUT)))
        return BASE + (top - BASE) * t ** 0.7
    if r >= R_IN:
        return top
    t = min(1.0, (R_IN - r) / (R_IN - RF))
    return top + (floor(dy) - top) * smoothstep(0.0, 1.0, t)


def surf(a, r, lift=0.0):
    x, y = CX + math.sin(a) * r, CY - math.cos(a) * r
    return x, y, mh(x, y) + lift


def mountain_piece(seg=24):
    radii = (RO, 4.05, 3.6, 3.25, R_OUT, R_IN, 2.45, RF, 1.4, 0.7)
    verts, faces = [], []
    for ri, r in enumerate(radii):
        for i in range(seg):
            a = -math.pi + i / seg * TAU
            x, y, z = surf(a, r)
            if 0 < ri < 5:
                # Roche cabossée sur le versant.
                n = noise.noise(Vector((x * 0.7, y * 0.7, ri * 1.3)))
                f = 1 + 0.07 * n
                x, y, z = CX + (x - CX) * f, CY + (y - CY) * f, z + 0.5 * n * (1 - opening(a))
            verts.append((x, y, z))
    for ri in range(len(radii) - 1):
        for i in range(seg):
            j = (i + 1) % seg
            faces.append((ri * seg + i, ri * seg + j, (ri + 1) * seg + j, (ri + 1) * seg + i))
    last = (len(radii) - 1) * seg
    verts.append((CX, CY, mh(CX, CY)))
    for i in range(seg):
        faces.append((last + i, last + (i + 1) % seg, len(verts) - 1))
    faces.append(tuple(reversed(range(seg))))
    return Piece(verts, faces)


def ribbon(k, pts, w, color, thick=0.3):
    """Ruban d'eau le long de points (x, y, z) : cascade, rivière."""
    sections = []
    for i, (x, y, z) in enumerate(pts):
        x0, y0, _ = pts[max(i - 1, 0)]
        x1, y1, _ = pts[min(i + 1, len(pts) - 1)]
        d = math.hypot(x1 - x0, y1 - y0) or 1.0
        nx, ny = -(y1 - y0) / d * w / 2, (x1 - x0) / d * w / 2
        sections.append([(x - nx, y - ny, z), (x + nx, y + ny, z), (x + nx, y + ny, z - thick), (x - nx, y - ny, z - thick)])
    k.add(loft_piece(sections), color, ground=False, shade=(0.96, 1.06), jitter=0.02)


def sweep_roof(h=0.45, lift=0.15):
    """Toit à quatre pans aux angles retroussés, sur un carré de demi-côté 1."""

    def ring(scale, zc, zm):
        pts = []
        for i in range(8):
            a = i * TAU / 8
            if i % 2 == 0:
                pts.append((round(math.cos(a)) * scale, round(math.sin(a)) * scale, zm))
            else:
                pts.append((math.copysign(scale, math.cos(a)), math.copysign(scale, math.sin(a)), zc))
        return pts

    verts = [(0, 0, 0)] + ring(1.0, lift, 0.02) + ring(0.6, h * 0.36, h * 0.32) + ring(0.28, h * 0.72, h * 0.7) + [(0, 0, h)]
    faces = []
    for i in range(8):
        j = (i + 1) % 8
        faces += [(0, 1 + j, 1 + i), (1 + i, 1 + j, 9 + j, 9 + i), (9 + i, 9 + j, 17 + j, 17 + i), (17 + i, 17 + j, 25)]
    return Piece(verts, faces)


def house(k, x, y, z, w=0.9, d=0.72, h=0.5, rz=0.0, s=1.0):
    """Maison du village : murs clairs, toit rouge retroussé."""
    with k.at(x, y, z=z, rz=rz, s=s, ground=False):
        k.box(w, d, h + 0.3, "wall", z=-0.3)
        k.add(sweep_roof(0.42, 0.15), RED, z=h - 0.03, s=(w * 0.74, d * 0.8, 1), shade=(0.84, 1.12))
        k.box(0.2, 0.05, 0.3, "woodDark", y=-d / 2)
        k.box(0.14, 0.05, 0.14, "window", x=w * 0.3, y=-d / 2, z=0.2, bucket="glow")


def palace(k, x, y, z, s=1.0):
    """Le palais : une pagode à trois étages, colonnes rouges et faîte doré."""
    with k.at(x, y, z=z, s=s, ground=False):
        zc = 0.0
        for i, (w, d, h, rh) in enumerate(((2.2, 1.2, 0.7, 0.5), (1.5, 0.9, 0.5, 0.45), (0.95, 0.65, 0.45, 0.62))):
            k.box(w, d, h, "wall", z=zc)
            n = 4 - i
            for c in range(n):
                k.box(0.1, 0.1, h, COLUMN, x=(c / (n - 1) - 0.5) * (w - 0.1), y=-d / 2)
            if i:
                k.box(0.2, 0.05, 0.22, "window", y=-d / 2 - 0.01, z=zc + 0.12, bucket="glow")
            else:
                k.box(0.34, 0.05, 0.5, "woodDark", y=-d / 2 - 0.01, z=zc)
            k.box(w + 0.12, d + 0.12, 0.07, "gold", z=zc + h - 0.07)
            k.add(sweep_roof(rh, 0.2), RED, z=zc + h - 0.02, s=(w * 0.7, d * 0.8, 1), shade=(0.84, 1.12))
            zc += h + rh * 0.45
        k.cone(0.1, 0.45, "gold", seg=4, z=zc + 0.3)


def gate(k, x, y, z):
    with k.at(x, y, z=z, ground=False):
        for sx in (-1, 1):
            k.box(0.18, 0.18, 1.2, COLUMN, x=sx * 0.48, z=-0.2)
        k.box(1.3, 0.2, 0.12, COLUMN, z=0.86)
        k.add(sweep_roof(0.32, 0.16), RED, z=0.98, s=(0.95, 0.4, 1), shade=(0.84, 1.12))


def wall(k, p0, p1, z):
    """Pan du mur d'enceinte, coiffé de tuiles rouges."""
    (x0, y0), (x1, y1) = p0, p1
    length = math.hypot(x1 - x0, y1 - y0)
    with k.at((x0 + x1) / 2, (y0 + y1) / 2, z=z, rz=math.atan2(y1 - y0, x1 - x0), ground=False):
        k.box(length + 0.2, 0.26, 1.0, STONE, z=-0.4)
        k.gable(length + 0.3, 0.44, 0.17, RED, z=0.6)


def snake_head(k, x, y, z, face, s, pitch):
    """Tête de serpent, gueule ouverte, tournée vers `face` (0 = vers le lecteur)."""
    with k.at(x, y, z=z, rz=face, rx=pitch, s=s, ground=False):
        skull = [ellipse(0, cy, cz, rx, rz, n=8, squash_bottom=0.3)
                 for cy, cz, rx, rz in ((0.4, 0.0, 0.4, 0.38), (-0.1, 0.06, 0.64, 0.42), (-0.6, 0.05, 0.56, 0.32), (-1.15, 0.0, 0.36, 0.2),
                                        (-1.45, -0.03, 0.2, 0.12))]
        k.add(loft_piece(skull), SNAKE, top=SNAKE_LIGHT)
        with k.at(0, 0.1, -0.1, rx=0.55):
            jaw = [ellipse(0, cy, 0, rx, rz, n=6) for cy, rx, rz in ((0.3, 0.36, 0.16), (-0.5, 0.46, 0.13), (-1.1, 0.3, 0.1), (-1.38, 0.14, 0.06))]
            k.add(loft_piece(jaw), SNAKE)
            k.box(0.52, 0.95, 0.06, "#b23a48", y=-0.6, z=0.1)
            k.box(0.1, 0.7, 0.04, "#e0344e", y=-1.5, z=0.1)
            for sx in (-1, 1):
                k.box(0.06, 0.32, 0.04, "#e0344e", x=sx * 0.08, y=-1.95, z=0.1, rz=sx * 0.35)
        for sx in (-1, 1):
            k.ball(0.11, "gold", x=sx * 0.48, y=-0.4, z=0.2)
            k.cone(0.07, 0.3, BONE, seg=4, x=sx * 0.2, y=-1.15, z=-0.02, rx=math.pi)


def snake(k, body, face, rise, s=1.0, pitch=0.3):
    """Serpent de pierre : `body` (angle, rayon) court sur la montagne, puis le cou se dresse de `rise` et la tête regarde `face`."""
    pts, radii = [], []
    for i, (a, r) in enumerate(body):
        pts.append(surf(a, r, 0.2 * s))
        radii.append(0.46 * s * min(1.0, 0.25 + i * 0.4))
    x, y, z = pts[-1]
    fx, fy = math.sin(face), -math.cos(face)
    for up, fwd in ((0.42, -0.3), (0.82, -0.25), (1.0, 0.15)):
        pts.append((x + fx * fwd * s, y + fy * fwd * s, z + rise * up))
        radii.append(0.42 * s)
    hx, hy, hz = x + fx * 0.7 * s, y + fy * 0.7 * s, z + rise - 0.08 * s
    pts.append((hx, hy, hz))
    radii.append(0.38 * s)
    k.tube(pts, radii, SNAKE, seg=6, top=SNAKE_LIGHT, shade=(0.8, 1.06))
    snake_head(k, hx, hy, hz, face, s, pitch)


def build(k):
    cove = 0.55
    k.ground(7.2, 0.9, "#3f9a55", shore="sand", cliff="rockWarm", strata="dirt", coves=[(cove, 0.4)], patch="#62b85c",
             phase=(1.1, 0.4, 2.6))

    # La montagne creuse, ouverte vers le lecteur.
    k.add(mountain_piece(), ROCK, ground=False, top=ROCK_TOP, shade=(0.8, 1.1))
    k.reserve(CX, CY, RO - 0.25)

    # Le village en terrasses dans le cratère, le palais tout au fond.
    for w, d, y, top in ((3.0, 1.1, -0.5, 1.6), (3.9, 1.2, 0.6, 2.2), (3.4, 1.1, 1.65, 2.8), (2.9, 1.6, 2.5, 3.4)):
        k.box(w, d, 1.2, TERRACE, x=0, y=y, z=top - 1.2, ground=False, top=STONE)
    for y, top in ((-1.25, 1.3), (-0.2, 1.9), (0.95, 2.5), (1.6, 3.1)):
        k.box(0.7, 0.5, 0.8, "wall", x=0, y=y, z=top - 0.8, ground=False)
    for sx in (-1, 1):
        house(k, sx * 0.95, -0.5, 1.6, rz=-sx * 0.1)
        house(k, sx * 1.35, 0.6, 2.2, w=1.0, rz=-sx * 0.15)
        house(k, sx * 1.15, 1.65, 2.8, rz=-sx * 0.1, s=0.95)
    palace(k, 0, 2.55, 3.4, s=1.1)

    # Le mur d'enceinte et sa porte, en travers de l'entrée.
    for sx in (-1, 1):
        wall(k, (sx * 2.15, -1.4), (sx * 0.6, -1.95), 1.0)
    gate(k, 0, -1.95, 1.0)
    path(k, [(0, -2.8), (-0.3, -3.9), (0.3, -5.0), (0.0, -6.0)], width=0.5)

    # Les serpents de pierre : deux gardiens sur les cornes de l'entrée, le plus grand dressé au fond.
    for sx in (-1, 1):
        snake(k, [(sx * 1.15, 4.35), (sx * 1.33, 4.1), (sx * 1.5, 3.8), (sx * 1.62, 3.5), (sx * 1.74, 3.2), (sx * 1.85, 2.95)], sx * 0.4, 2.3, pitch=-0.1)
    snake(k, [(2.3, 3.3), (2.45, 3.0), (2.65, 2.9), (2.85, 2.9), (3.02, 2.92), (3.14, 2.95)], 0.3, 3.0, s=1.3, pitch=-0.05)

    # La cascade sur la corne de droite, puis la rivière jusqu'à la crique.
    fall = [surf(0.92, r, 0.1) for r in (3.25, 3.55, 3.9, 4.2, 4.5)]
    course = [(3.6, -1.85), (3.9, -2.8), (3.5, -3.7), (3.0, -4.5)] + [k.point(cove, t) for t in (0.8, 0.9, 0.98, 1.04)]
    river = [(x, y, max(k.height(x, y), 0.0) + 0.05) for x, y in course]
    ribbon(k, fall + river[:1], 0.5, "#9fdcf5")
    ribbon(k, river, 0.75, "water")
    for x, y in course[:5]:
        k.reserve(x, y, 0.6)
    k.reserve(0, -3.9, 0.5)
    k.reserve(0.2, -5.0, 0.5)

    # La jungle : sur les versants, puis tout autour de la montagne.
    for sx in (-1, 1):
        for a, r, s in ((0.98, 3.9, 0.9), (1.55, 4.3, 1.0), (1.9, 3.95, 1.0), (2.3, 3.6, 0.9), (1.2, 3.45, 0.8), (1.42, 3.12, 0.7), (2.5, 3.1, 0.8), (1.3, 4.35, 0.8), (1.05, 3.3, 0.6)):
            if sx > 0 and a < 1.1:  # la cascade passe là
                continue
            x, y, z = surf(sx * a, r, -0.1)
            k.blob(0.62 * s, "leafDark", detail=1, rough=0.3, squash=(1.2, 1.2, 0.6), x=x, y=y, z=z + 0.1, ground=False, top="leaf")
    leaves = (("leafDark", "leaf"), ("#2a8a4f", "#6cc45e"), ("#35793f", "#8ccf7a"))
    k.scatter(30, 4.3, 6.9, 0.85, lambda x, y, i: tree(k, x, y, s=k.rand(1.0, 1.5), leaf=leaves[i % 3][0], top=leaves[i % 3][1]))
    k.scatter(8, 5.2, 7.0, 0.8, lambda x, y, i: palm(k, x, y, s=k.rand(0.9, 1.2)), margin=0.03)
    k.scatter(10, 4.3, 6.9, 0.6, lambda x, y, i: bush(k, x, y, s=k.rand(0.8, 1.2), leaf="leaf"))
    for a in (2.2, 3.4, 4.6, 5.7):
        x, y = k.point(a, 1.05)
        rock(k, x, y, s=k.rand(0.9, 1.4), color="rockWarm", ground=False, z=-0.1)
