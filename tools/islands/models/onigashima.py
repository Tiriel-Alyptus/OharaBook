"""Onigashima : un dôme de roche sombre en forme de crâne cornu dressé dans la mer, sa gueule ouverte pour entrée, une allée de grands torii rouges depuis le débarcadère."""

import math

from mathutils import Vector, noise

from lib import TAU, Piece, prism_piece, smoothstep
from motifs import boat, cloud, crag, dock, path, rock

ROCK = "#403b57"
ROCK_LIGHT = "#8782a2"
ROCK_DARK = "#2f2b42"
PALE = "#cfcbe0"
INK = "#15111d"
BONE = "#efe6cf"
HORN = "#5b5169"
HORN_TIP = "#ece2c9"
RED = "#cf332b"
ROOF = "#2a2e47"
WALL = "#e2d6bf"
GOLD = "#f6c453"
EMBER = "#ff5a2e"
FOG = "#bdb7d3"

CY = 1.5  # centre du crâne
RX, RYF, RYB = 4.2, 3.4, 4.1  # demi-largeur, demi-profondeur de la face, de l'arrière
# Profil du crâne : (part du rayon, altitude). Mâchoire étroite, pommettes, calotte bombée.
RINGS = [(0.80, -0.5), (0.81, 0.45), (0.84, 1.25), (0.88, 1.9), (0.93, 2.4), (0.97, 3.0), (1.0, 3.6), (1.0, 4.2), (0.985, 4.8),
         (0.94, 5.4), (0.86, 5.95), (0.73, 6.45), (0.55, 6.85), (0.3, 7.12)]
TOP = 7.2
NS = 40
EYE_A, EYE_Z = 0.43, 4.45
NOSE_Z = 3.05
LIP = 0.9  # part du rayon où pendent les dents
COVE = 0.45  # la grève du débarcadère, devant à droite

CAMERA = {"zoom": 1.15, "look": 2.8}


def scale_at(z):
    for (s0, z0), (s1, z1) in zip(RINGS, RINGS[1:]):
        if z <= z1:
            return s0 + (s1 - s0) * max(0.0, (z - z0) / (z1 - z0))
    return RINGS[-1][0]


def shell(a, s, z):
    """Point du crâne lisse à l'azimut a (0 = face au lecteur), à la part s du rayon."""
    ry = RYF if math.cos(a) > 0 else RYB
    return Vector((RX * s * math.sin(a), -ry * s * math.cos(a), z))


def surface(a, z):
    return shell(a, scale_at(z), z)


def normal(a, z):
    n = (surface(a + 0.05, z) - surface(a - 0.05, z)).cross(surface(a, z + 0.1) - surface(a, z - 0.1)).normalized()
    return n if n.dot(Vector((math.sin(a), -math.cos(a), 0))) > 0 else -n


def skull_piece(seed=3.0):
    """Le dôme : orbites, fosse nasale et gueule creusées dans la face, arcades et pommettes saillantes."""
    offset = Vector((seed * 3.7, seed * 1.9, seed * 2.3))
    ex = RX * math.sin(EYE_A)
    verts, faces = [], []
    for s, z in RINGS:
        for i in range(NS):
            a = i / NS * TAU
            p = shell(a, s, z)
            front = smoothstep(0.1, 0.5, math.cos(a))
            rough = 1 + (1 - 0.65 * front) * (0.11 * noise.noise(p * 0.4 + offset) + 0.05 * noise.noise(p * 1.1 - offset))
            p.x *= rough
            p.y *= rough
            if front > 0:
                da = abs((a + math.pi) % TAU - math.pi)
                # La gueule : la roche recule sous la lèvre.
                if z < 2.2:
                    w = 1 - smoothstep(0.7, 0.92, da)
                    p.x *= 1 - 0.24 * w
                    p.y *= 1 - 0.24 * w
                for sx in (-1, 1):
                    # Orbite.
                    d = math.hypot((p.x - sx * ex) / 1.35, (z - EYE_Z) / 1.15)
                    p.y += 0.85 * front * (1 - smoothstep(0.7, 1.25, d))
                    # Arcade sourcilière.
                    d = math.hypot((p.x - sx * (ex + 0.1)) / 1.7, (z - 5.45) / 0.5)
                    p.y -= 0.38 * front * (1 - smoothstep(0.3, 1.0, d))
                    # Pommette.
                    d = math.hypot((p.x - sx * 2.9) / 0.9, (z - 3.1) / 0.7)
                    p.y -= 0.3 * front * (1 - smoothstep(0.3, 1.0, d))
                # Fosse nasale.
                d = math.hypot(p.x / 0.7, (z - NOSE_Z) / 0.75)
                p.y += 0.5 * (1 - smoothstep(0.5, 1.2, d))
            verts.append(p)
    for r in range(len(RINGS) - 1):
        for i in range(NS):
            j = (i + 1) % NS
            faces.append((r * NS + i, r * NS + j, (r + 1) * NS + j, (r + 1) * NS + i))
    apex = len(verts)
    verts.append((0, 0.2, TOP))
    last = (len(RINGS) - 1) * NS
    for i in range(NS):
        faces.append((last + i, last + (i + 1) % NS, apex))
    faces.append(tuple(reversed(range(NS))))
    return Piece(verts, faces)


def band(a0, a1, s_out, thick, z0, top, steps=10):
    """Pan courbe qui suit la face du crâne de l'azimut a0 à a1 ; `top` : altitude du haut (nombre ou fonction de a)."""
    verts, faces = [], []
    for i in range(steps + 1):
        a = a0 + (a1 - a0) * i / steps
        zt = top(a) if callable(top) else top
        for s, z in ((s_out, z0), (s_out, zt), (s_out - thick, zt), (s_out - thick, z0)):
            verts.append(shell(a, s, z))
    for i in range(steps):
        for j in range(4):
            j2 = (j + 1) % 4
            faces.append((i * 4 + j, (i + 1) * 4 + j, (i + 1) * 4 + j2, i * 4 + j2))
    faces.append((0, 1, 2, 3))
    faces.append(tuple(reversed(range(steps * 4, steps * 4 + 4))))
    return Piece(verts, faces)


def inlay(k, a, z, points, depth, color, h=0.5, bucket="lit"):
    """Plaque sombre enchâssée dans la face : `points` (x, haut) dans le plan tangent au crâne en (a, z)."""
    n = normal(a * 1.18, z)
    o = surface(a, z) - n * (depth + h)
    k.add(prism_piece(points, h), color, x=o.x, y=o.y, z=o.z, rx=math.pi / 2 - math.asin(n.z), rz=math.atan2(n.x, -n.y),
          bucket=bucket, shade=(1, 1), jitter=0.0)


def spline(points, steps=4):
    """Courbe lisse passant par les points (Catmull-Rom)."""
    pts = [Vector(p) for p in points]
    out = []
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        for j in range(steps):
            t = j / steps
            out.append(0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    out.append(pts[-1])
    return out


def horn(k, sx):
    """Corne : elle sort du haut du crâne, part vers le large puis se redresse."""
    pts = [(2.3, 0.3, 4.9), (3.7, 0.2, 5.7), (5.0, 0.05, 6.4), (5.85, -0.1, 7.5), (6.0, -0.25, 8.8), (5.6, -0.35, 9.9), (4.9, -0.4, 10.7)]
    curve = spline([(sx * x, y, z) for x, y, z in pts], 3)
    n = len(curve) - 1
    radii = [1.05 * (1 - i / n) ** 0.75 for i in range(n + 1)]
    k.tube(curve, radii, HORN, seg=8, top=HORN_TIP, shade=(0.8, 1.1))


def skull(k):
    with k.at(0, CY):
        k.add(skull_piece(), ROCK, top=ROCK_LIGHT, cap=(PALE, 0.93), shade=(0.74, 1.1))
        for sx in (-1, 1):
            horn(k, sx)
            # Orbites : obliques, plus hautes vers la tempe ; une braise au fond.
            eye = [(-0.95, -0.25), (-0.5, -0.75), (0.3, -0.85), (0.95, -0.4), (1.1, 0.35), (0.7, 0.85), (-0.2, 0.55), (-0.9, 0.2)]
            eye = [(sx * x, y) for x, y in eye][::sx]
            inlay(k, sx * EYE_A, EYE_Z, eye, 0.3, INK)
            inlay(k, sx * EYE_A, EYE_Z, [(x * 0.36 + sx * 0.05, y * 0.36 - 0.12) for x, y in eye], 0.26, EMBER, bucket="glow")
        inlay(k, 0.0, NOSE_Z, [(0, 0.6), (-0.45, -0.15), (-0.32, -0.55), (0, -0.32), (0.32, -0.55), (0.45, -0.15)], 0.1, INK)

        # La gueule : un antre noir sous la lèvre, la lueur de l'entrée au fond.
        k.add(band(-0.86, 0.86, 0.75, 0.2, -0.4, lambda a: 2.4 * math.sqrt(max(0.0, 1 - abs(a / 0.86) ** 2.6)), 14), INK,
              shade=(1, 1), jitter=0.0)
        k.add(band(-0.11, 0.11, 0.765, 0.1, -0.2, 1.15, 2), "#ff9a3d", bucket="glow")
        door = shell(0.0, 0.785, 0.0).y
        for sx in (-1, 1):
            k.box(0.13, 0.13, 1.5, RED, x=sx * 0.46, y=door, z=-0.2)
        k.box(1.25, 0.2, 0.14, RED, y=door, z=1.2)
        k.box(1.5, 0.3, 0.09, ROOF, y=door, z=1.34)
        # Crocs du haut, plus longs aux canines.
        for a, h, r in ((0.1, 0.8, 0.3), (0.3, 0.85, 0.3), (0.5, 1.3, 0.36), (0.69, 0.6, 0.26)):
            for sx in (-1, 1):
                p = shell(sx * a, LIP, 2.38)
                k.cone(r, h, BONE, seg=5, x=p.x, y=p.y, z=p.z, rx=math.pi, rz=sx * a, shade=(0.86, 1.05))
        # Mâchoire du bas : deux bourrelets de roche hérissés de crocs, ouverts au milieu pour l'allée.
        for sx in (-1, 1):
            k.add(band(sx * 0.2, sx * 0.9, 0.97, 0.16, -0.5, 0.5, 6), ROCK_DARK, top=ROCK)
            for a, h, r in ((0.27, 0.6, 0.26), (0.4, 1.2, 0.34), (0.6, 0.65, 0.28), (0.77, 0.5, 0.24)):
                p = shell(sx * a, LIP, 0.42)
                k.cone(r, h, BONE, seg=5, x=p.x, y=p.y, z=p.z, rz=sx * a, shade=(0.86, 1.05))


def torii(k, x, y, rz=0.0, s=1.0, lamps=False):
    with k.at(x, y, rz=rz, s=s):
        for sx in (-1, 1):
            k.cyl(0.07, 0.09, 1.4, RED, seg=6, x=sx * 0.5, z=-0.2)
            k.cyl(0.12, 0.13, 0.2, INK, seg=6, x=sx * 0.5, z=-0.1)
        k.box(1.25, 0.1, 0.11, RED, z=0.78)
        k.box(1.6, 0.16, 0.14, RED, z=1.08)
        # Linteau du haut, relevé aux deux bouts.
        for sx in (-1, 1):
            k.box(0.5, 0.22, 0.1, "#e8483a", x=sx * 0.68, z=1.24, ry=-sx * 0.22, shade=(1, 1.06))
        k.box(1.0, 0.22, 0.1, "#e8483a", z=1.2, shade=(1, 1.06))
        k.box(0.14, 0.13, 0.2, GOLD, z=0.88)
        if lamps:
            for sx in (-1, 1):
                k.cyl(0.07, 0.07, 0.17, EMBER, seg=6, x=sx * 0.28, z=0.6, bucket="glow")


def lantern(k, x, y, s=1.0):
    """Lanterne rouge sur son poteau."""
    with k.at(x, y, s=s):
        k.cyl(0.04, 0.06, 0.7, INK, seg=5, z=-0.1)
        k.lathe([(0.07, 0.0), (0.16, 0.1), (0.16, 0.26), (0.07, 0.36)], EMBER, seg=6, z=0.58, bucket="glow")
        k.cyl(0.08, 0.09, 0.06, INK, seg=6, z=0.93)


def keep(k, x, y, z, tiers=3, s=1.0, rz=0.0):
    """Donjon à étages accroché à la roche : murs clairs, lisses rouges, toits sombres débordants."""
    with k.at(x, y, z=z, s=s, rz=rz, ground=False):
        k.lathe([(1.3, -0.7), (0.95, 0.5)], ROCK_DARK, seg=4, rz=math.pi / 4, top=ROCK_LIGHT)
        zz = 0.5
        for i in range(tiers):
            f = 1 - 0.2 * i
            w, d = 1.45 * f, 1.25 * f
            last = i == tiers - 1
            k.box(w, d, 0.62, WALL, z=zz)
            k.box(w + 0.05, d + 0.05, 0.1, RED, z=zz + 0.02)
            for sx in (-1, 1):
                k.box(0.14, 0.06, 0.2, "window", x=sx * w * 0.24, y=-d / 2, z=zz + 0.28, bucket="glow")
            zz += 0.62
            k.box(w * 1.38, d * 1.38, 0.07, ROOF, z=zz - 0.03)
            k.hip(w * 1.32, d * 1.32, 0.55 if last else 0.28, ROOF, ridge=w * 0.6 if last else w * 0.86, z=zz + 0.03, shade=(0.86, 1.12))
            zz += 0.55 if last else 0.2
        for sx in (-1, 1):
            k.cone(0.08, 0.28, GOLD, seg=4, x=sx * 1.45 * (1 - 0.2 * (tiers - 1)) * 0.3, z=zz - 0.04)


def ledge(k, x, y, r, h):
    """Ressaut de roche au flanc du crâne ; rend l'altitude de son sommet."""
    k.massif([(r * 1.35, -0.4), (r * 1.2, h * 0.35), (r * 1.05, h * 0.8), (r, h), (0, h + 0.05)], ROCK_DARK, seg=7, rough=0.12, x=x, y=y,
             top=ROCK_LIGHT)
    k.reserve(x, y, r * 1.4)
    return k.height(x, y) + h


def matsu(k, x, y, s=1.0, rz=0.0):
    """Pin tordu : tronc sinueux, feuillage en plateaux."""
    with k.at(x, y, s=s, rz=rz):
        k.tube([(0, 0, -0.15), (0.14, 0, 0.5), (-0.12, 0, 1.0), (0.2, 0, 1.5)], [0.12, 0.1, 0.08, 0.06], "#4b3540", seg=5)
        k.tube([(-0.1, 0, 0.95), (-0.65, 0, 1.12)], [0.065, 0.045], "#4b3540", seg=4)
        for px, py, pz, r in ((0.25, 0.0, 1.5, 0.58), (-0.72, 0.05, 1.12, 0.44), (0.5, -0.1, 0.92, 0.36)):
            k.blob(r, "#2a6152", detail=1, rough=0.2, squash=(1.2, 1.05, 0.4), x=px, y=py, z=pz, top="#4f9a78")


def build(k):
    k.ground(7.0, 0.9, "#807b9e", shore="#b3adc2", cliff=ROCK_DARK, strata="#4a4562", coves=[(COVE, 0.42)], amp=(0.06, 0.04, 0.03),
             phase=(1.2, 0.4, 2.0), patch="#5f8a7a", rough=0.12)

    # Le crâne cornu : toute l'île, ou presque.
    skull(k)
    k.reserve(0, CY, 4.6)
    k.reserve(0, CY - 2.6, 2.6)

    # L'allée des torii, de la gueule au débarcadère : elle oblique vers la grève pour ne pas masquer l'entrée.
    lane = [(0.0, -2.2), (0.45, -3.3), (1.05, -4.1), (1.7, -4.8), (2.35, -5.4)]
    path(k, lane, width=0.9, color="#a39cb6", step=0.45)
    for (x, y), rz, s in zip(lane[1:], (0.3, 0.6, 0.72, 0.8), (1.75, 1.55, 1.4, 1.25)):
        torii(k, x, y, rz=rz, s=s, lamps=s > 1.5)
    for x, y in lane:
        k.reserve(x, y, 1.1)
    for (x, y), s in (((-1.35, -3.2), 1.5), ((-0.55, -4.35), 1.4), ((0.35, -5.25), 1.3), ((2.1, -3.3), 1.5)):
        lantern(k, x, y, s=s)
        k.reserve(x, y, 0.4)

    # Le débarcadère et une barque à voile rouge.
    px, py = k.point(COVE, 0.94)
    dock(k, px, py, length=2.0, rz=COVE, width=0.7, z=0.26, color="#7a5a4a")
    bx, by = k.point(COVE + 0.2, 1.16)
    boat(k, bx, by, rz=COVE + math.pi / 2 + 0.25, s=0.95, hull="#4b3540", sail="#b8342c", trim="#2a2030")
    k.reserve(*k.point(COVE, 0.82), 1.2)

    # Donjons accrochés à la roche, de part et d'autre de la gueule.
    z = ledge(k, -4.75, -1.5, 1.05, 1.9)
    keep(k, -4.75, -1.5, z - 0.05, tiers=3, s=1.0, rz=0.25)
    z = ledge(k, 4.85, -1.0, 0.95, 1.0)
    keep(k, 4.85, -1.0, z - 0.05, tiers=2, s=0.95, rz=-0.3)

    # Aiguilles sombres sur le pourtour, récifs au large.
    for a, t, h in ((1.12, 0.87, 1.4), (1.75, 0.86, 1.8), (2.3, 0.86, 2.8), (2.9, 0.86, 2.2), (3.5, 0.86, 2.6), (4.1, 0.86, 2.9),
                    (4.6, 0.86, 1.7), (5.1, 0.88, 2.4), (5.6, 0.84, 1.5), (6.05, 0.86, 1.0)):
        x, y = k.point(a, t)
        crag(k, x, y, r=0.4 + h * 0.13, h=h, color=ROCK_DARK, top=ROCK_LIGHT, seg=5, lean=k.rand(-0.14, 0.14), rz=k.rand(0, TAU))
        k.reserve(x, y, 0.7)
    for a, t, h in ((1.5, 1.12, 1.6), (2.6, 1.1, 1.2), (3.9, 1.12, 1.5), (4.9, 1.1, 1.7), (5.75, 1.1, 1.2), (6.2, 1.08, 0.8)):
        x, y = k.point(a, t)
        crag(k, x, y, r=0.5, h=h, color=ROCK_DARK, top=ROCK, seg=5, lean=k.rand(-0.2, 0.2), rz=k.rand(0, TAU), ground=False, z=-0.2)

    # Des crocs de roche plus bas, devant à gauche.
    for x, y, h in ((-5.3, -2.6, 1.5), (-4.4, -3.9, 1.1), (-2.9, -5.4, 0.9), (-1.9, -3.3, 0.8)):
        crag(k, x, y, r=0.34 + h * 0.13, h=h, color=ROCK_DARK, top=ROCK_LIGHT, seg=5, lean=k.rand(-0.14, 0.14), rz=k.rand(0, TAU))
        k.reserve(x, y, 0.6)

    # Quelques pins tordus et des blocs, devant.
    for x, y, s, rz in ((-2.7, -4.2, 1.05, 0.3), (-3.6, -2.8, 0.9, 1.2), (-1.3, -5.3, 0.9, 2.0), (3.5, -3.0, 0.95, 2.4)):
        matsu(k, x, y, s=s, rz=rz)
        k.reserve(x, y, 0.6)
    k.scatter(8, 3.2, 6.4, 0.9, lambda x, y, i: rock(k, x, y, s=k.rand(0.5, 0.95), color=ROCK if i % 2 else "#6c6786"))

    # Brume au ras de l'eau.
    for a, t, s in ((1.25, 1.14, 1.0), (2.1, 1.12, 0.9), (4.3, 1.13, 1.0), (5.35, 1.14, 0.9)):
        fx, fy = k.point(a, t)
        cloud(k, fx, fy, 0.16, s=s, color=FOG, n=4)
