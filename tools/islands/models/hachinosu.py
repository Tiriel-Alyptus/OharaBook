"""Hachinosu : l'île des pirates — un rocher colossal en forme de crâne, pâle et fissuré, dressé derrière un port sans loi aux toits dépareillés."""

import math

from mathutils import Vector, noise

from lib import Piece, loft_piece, smoothstep
from motifs import boat, bush, chevron_piece, crag, crates, dock, hull_piece, palm, path, rock

BONE = "#988f79"
BONE_LIGHT = "#dfd6bc"
CAMERA = {"zoom": 1.04}
BONE_DARK = "#8f8877"
HOLLOW = "#27222f"
CRACK = "#6f685a"
TOOTH = "#fdf8e8"
LANTERN = "#ffb752"
EARTH = "#cfae76"
CLIFF = "#a39c8c"
CLIFF_DARK = "#6f6a62"
STONE = "#d9c69c"

WALLS = ("#dcc08e", "#a8703f", "#c99f68", "#8b5a3c", "#e6d2a6", "#b5653a")
ROOFS = ("roofRed", "roofTeal", "#d8a83e", "#7d5aa6", "roofOrange", "roofBlue", "roofDark", "#b8415f")

# --- Le crâne -----------------------------------------------------------------------------
# Repère du crâne : la face regarde -y, z = 0 est le bas des dents. Chaque niveau est une ellipse :
# (z, demi-largeur, profondeur vers l'avant, profondeur vers l'arrière). Au-dessus de DOME_Z, la calotte.

FACE = [(-1.5, 2.45, 2.35, 2.3), (0.0, 2.0, 2.15, 1.9), (0.9, 2.1, 2.3, 2.1), (1.7, 2.4, 2.4, 2.45), (2.4, 3.0, 2.6, 2.85),
        (3.3, 3.2, 2.8, 3.1), (4.6, 3.35, 3.0, 3.3)]
DOME_Z, DOME_H = 4.6, 2.95
SOCKETS = [(-1.35, 3.45, 0.38), (1.35, 3.45, -0.38)]  # (x, z, inclinaison) des orbites
RA, RB = 0.98, 0.95  # demi-axes d'une orbite
SOCKET_DEPTH, SOCKET_SLOPE = 0.75, 0.45
NOSE_Z, NOSE_H, NOSE_DEPTH = 1.85, 0.6, 0.5


def section(z):
    """Demi-largeur et profondeurs (avant, arrière) du crâne à la hauteur z."""
    if z >= DOME_Z:
        c = math.sqrt(max(0.0, 1 - ((z - DOME_Z) / DOME_H) ** 2))
        _, w, f, b = FACE[-1]
        return w * c, f * c, b * c
    for (z0, *p0), (z1, *p1) in zip(FACE, FACE[1:]):
        if z <= z1:
            t = min(1.0, max(0.0, (z - z0) / (z1 - z0)))
            return tuple(a + (b - a) * t for a, b in zip(p0, p1))
    return tuple(FACE[-1][1:])


def front(x, z):
    """y de la face du crâne au point (x, z)."""
    w, f, _ = section(z)
    if w < 1e-6:
        return 0.0
    return -f * math.sqrt(max(0.0, 1 - (x / w) ** 2))


def on_face(x, z, lift=0.05):
    """Point de la face, décollé de `lift` vers l'extérieur."""
    y = front(x, z)
    n = Vector((x, y, z - min(z, DOME_Z)))
    n = n.normalized() if n.length > 1e-6 else Vector((0, -1, 0))
    return (x + n.x * lift, y + n.y * lift, z + n.z * lift)


def around(a, z, lift=0.05):
    """Point du crâne dans la direction a (0 = face, π = nuque) à la hauteur z, décollé de `lift`."""
    w, f, b = section(z)
    c = math.cos(a)
    x, y = w * math.sin(a), -(f if c > 0 else b) * c
    n = Vector((x, y, z - min(z, DOME_Z)))
    n = n.normalized() if n.length > 1e-6 else Vector((0, 0, 1))
    return (x + n.x * lift, y + n.y * lift, z + n.z * lift)


def socket_floor(cx, cz, x):
    return front(cx, cz) + SOCKET_DEPTH + SOCKET_SLOPE * (abs(x) - abs(cx))


def nose_half(z):
    return 0.18 + 0.42 * min(1.0, max(0.0, (NOSE_Z + NOSE_H - z) / (2 * NOSE_H)))


def carve(x, z):
    """Sommet de la face : resserré en bord franc autour des orbites et du nez, reculé au fond. → (x, y, z, taillé)."""
    for cx, cz, tilt in SOCKETS:
        ct, st = math.cos(tilt), math.sin(tilt)
        dx, dz = x - cx, z - cz
        u, v = (dx * ct + dz * st) / RA, (-dx * st + dz * ct) / RB
        d = math.hypot(u, v)
        if d < 1.4:
            inside = d < 0.72
            nd = d * 0.8 / 0.72 if inside else 1.0 + (d - 0.72) / 0.68 * 0.18
            f = nd / d if d > 1e-6 else 0.0
            u, v = u * f, v * f
            x, z = cx + u * RA * ct - v * RB * st, cz + u * RA * st + v * RB * ct
            return x, (socket_floor(cx, cz, x) if inside else front(x, z)), z, True
    m = max(abs(x) / nose_half(z), abs(z - NOSE_Z) / NOSE_H)
    if m < 1.5:
        inside = m < 0.7
        nm = m * 0.8 / 0.7 if inside else 1.0 + (m - 0.7) / 0.8 * 0.2
        f = nm / m if m > 1e-6 else 0.0
        x, z = x * f, NOSE_Z + (z - NOSE_Z) * f
        return x, (front(0, NOSE_Z) + NOSE_DEPTH if inside else front(x, z)), z, True
    return x, front(x, z), z, False


def skull_piece(nf=24, nb=8, seed=4.2):
    """Le rocher : une peau tendue sur les niveaux du crâne, plus fine sur la face que sur la nuque."""
    levels = [-1.5, -0.6, 0.0, 0.45, 0.9, 1.3, 1.7, 2.05, 2.4, 2.8, 3.2, 3.6, 4.0, 4.6]
    levels += [DOME_Z + DOME_H * math.sin(math.radians(p)) for p in (14, 28, 42, 56, 68, 79)]
    angles = [-math.pi / 2 + math.pi * i / nf for i in range(nf)] + [math.pi / 2 + math.pi * i / nb for i in range(nb)]
    n = len(angles)
    offset = Vector((seed * 3.1, seed * 1.7, seed * 2.9))
    verts, faces = [], []
    for z in levels:
        w, f, b = section(z)
        for a in angles:
            c = math.cos(a)
            x, y, zz, cut = w * math.sin(a), -(f if c > 0 else b) * c, z, False
            if c > 0.2 and z > 0.9:
                x, y, zz, cut = carve(x, z)
            if not cut:
                p = Vector((x, y, zz))
                g = 1 + smoothstep(1.0, 1.8, z) * (0.05 * noise.noise(p * 0.45 + offset) + 0.02 * noise.noise(p * 1.3 - offset))
                x, y = x * g, y * g
            verts.append((x, y, zz))
    for j in range(len(levels) - 1):
        a0, b0 = j * n, (j + 1) * n
        for i in range(n):
            i2 = (i + 1) % n
            faces.append((a0 + i, a0 + i2, b0 + i2, b0 + i))
    faces.append(tuple(reversed(range(n))))
    apex = len(verts)
    verts.append((0, 0, DOME_Z + DOME_H))
    last = (len(levels) - 1) * n
    for i in range(n):
        faces.append((last + i, last + (i + 1) % n, apex))
    return Piece(verts, faces)


def taper_piece(w0, d0, w1, d1, h):
    """Bloc à fruit : rectangle w0 × d0 à la base, w1 × d1 au sommet."""
    def rect(w, d, z):
        return [(-w / 2, -d / 2, z), (w / 2, -d / 2, z), (w / 2, d / 2, z), (-w / 2, d / 2, z)]
    return loft_piece([rect(w0, d0, 0), rect(w1, d1, h)])


def skull(k, x, y, z, tilt=-0.12):
    """Le rocher-crâne, légèrement renversé pour que la face se lise d'en haut."""
    with k.at(x, y, z=z, rx=tilt, ground=False):
        k.add(skull_piece(), BONE, top=BONE_LIGHT, shade=(0.82, 1.0), jitter=0.0)

        # Orbites : un fond sombre dans le creux, une arcade en relief, deux lueurs.
        for cx, cz, tl in SOCKETS:
            side = 1 if cx > 0 else -1
            ct, st = math.cos(tl), math.sin(tl)
            ring = []
            for i in range(12):
                a = i / 12 * math.tau
                u, v = math.cos(a) * RA * 0.97, math.sin(a) * RB * 0.97
                ring.append((u * ct - v * st, u * st + v * ct))
            fy = socket_floor(cx, cz, cx)
            k.prism(ring, 0.14, HOLLOW, x=cx, y=fy - 0.34, z=cz, rx=math.pi / 2, rz=side * math.atan(SOCKET_SLOPE), shade=(0.9, 1.1))
            brow = []
            for i in range(7):
                b = -1.15 + 2.3 * i / 6
                u, v = math.sin(b) * RA * 1.2, math.cos(b) * RB * 1.2
                brow.append(on_face(cx + u * ct - v * st, cz + u * st + v * ct, 0.06))
            k.tube(brow, [0.07, 0.16, 0.2, 0.21, 0.2, 0.16, 0.07], BONE_LIGHT, seg=5, shade=(0.9, 1.0))
            for dx, dz, sz in ((-0.28 * side, -0.42, 0.2), (0.12 * side, -0.5, 0.13)):
                k.box(sz, 0.1, sz * 1.2, LANTERN, x=cx + dx, y=fy - 0.52 + SOCKET_SLOPE * dx * side, z=cz + dz, bucket="glow")

        # Le nez : un cœur renversé.
        heart = [(0, 0.62), (-0.22, 0.24), (-0.58, -0.34), (-0.36, -0.6), (0, -0.4), (0.36, -0.6), (0.58, -0.34), (0.22, 0.24)]
        k.prism(heart, 0.14, HOLLOW, y=front(0, NOSE_Z) + 0.3, z=NOSE_Z, rx=math.pi / 2, shade=(0.9, 1.1))

        # La gueule : une bande d'ombre sous la mâchoire, et la rangée de dents par-dessus.
        sections = []
        for i in range(13):
            a = -1.02 + 2.04 * i / 12
            sec = []
            for zz, sc in ((-1.3, 0.85), (-1.3, 1.035), (0.9, 1.035), (0.9, 0.85)):
                w, f, _ = section(zz)
                sec.append((w * math.sin(a) * sc, -f * math.cos(a) * sc, zz))
            sections.append(sec)
        k.add(loft_piece(sections), HOLLOW, shade=(0.85, 1.1))
        w, f, _ = section(0.5)
        for i in range(9):
            a = -0.86 + 1.72 * i / 8
            h = (0.82, 0.74, 0.86, 0.8, 0.84, 0.5, 0.86, 0.76, 0.8)[i]
            k.add(taper_piece(0.27, 0.26, 0.4, 0.36, h), TOOTH, x=w * math.sin(a) * 1.07, y=-f * math.cos(a) * 1.07, z=0.92 - h,
                  rz=math.atan2(math.sin(a) / w, math.cos(a) / f), top="#e9e0c6" if i % 2 else None, shade=(0.88, 1.04))
        # Bourrelet de la mâchoire au-dessus des dents.
        gum = []
        for i in range(9):
            a = -1.05 + 2.1 * i / 8
            w1, f1, _ = section(1.0)
            gum.append((w1 * math.sin(a) * 1.03, -f1 * math.cos(a) * 1.03, 1.0))
        k.tube(gum, [0.1, 0.17, 0.19, 0.19, 0.19, 0.19, 0.19, 0.17, 0.1], BONE_LIGHT, seg=5, shade=(0.88, 1.04))

        # Fissures.
        for line in ([(0.5, 7.05), (0.25, 6.5), (0.62, 5.9), (0.3, 5.3), (0.5, 4.8)], [(0.62, 5.9), (1.2, 5.65), (1.55, 5.2)],
                     [(-1.9, 6.4), (-2.15, 5.7), (-1.7, 5.25), (-2.0, 4.85)], [(-2.15, 5.7), (-2.7, 5.4)],
                     [(2.75, 5.6), (2.55, 5.0), (2.9, 4.4)], [(-0.9, 7.0), (-1.1, 6.6), (-0.8, 6.2)],
                     [(-2.45, 2.3), (-2.05, 1.85), (-2.15, 1.3)], [(1.3, 1.9), (1.6, 1.5), (1.45, 1.15)]):
            radii = [0.02] + [0.065] * (len(line) - 2) + [0.02]
            k.tube([on_face(px, pz, 0.03) for px, pz in line], radii, CRACK, seg=4, shade=(1, 1))

        # La nuque aussi est fendue et moussue.
        for line in ([(2.6, 6.6), (2.9, 5.8), (2.7, 5.0), (3.0, 4.2)], [(2.9, 5.8), (3.35, 5.5), (3.5, 4.9)],
                     [(3.9, 6.2), (3.7, 5.4), (4.0, 4.7)], [(2.1, 3.6), (2.3, 2.8), (2.1, 2.1)]):
            radii = [0.02] + [0.07] * (len(line) - 2) + [0.02]
            k.tube([around(a, pz, 0.03) for a, pz in line], radii, CRACK, seg=4, shade=(1, 1))
        for a, mz, r in ((3.4, 6.9, 0.5), (2.4, 4.4, 0.4), (4.3, 5.6, 0.42), (3.6, 3.4, 0.45)):
            px, py, pz = around(a, mz, -0.05)
            k.blob(r, "leaf", detail=1, rough=0.3, squash=(1.2, 1.2, 0.6), x=px, y=py, z=pz - r * 0.3, top="grassLight")

        # Un peu de mousse accrochée à la roche.
        for mx, mz, r in ((-2.3, 6.1, 0.5), (1.7, 6.75, 0.42), (2.95, 3.1, 0.4), (-0.6, 7.3, 0.4)):
            px, py, pz = on_face(mx, mz, -0.05)
            k.blob(r, "leaf", detail=1, rough=0.3, squash=(1.2, 1.2, 0.6), x=px, y=py, z=pz - r * 0.3, top="grassLight")


# --- Le port ------------------------------------------------------------------------------


def roof_on(k, w, d, z, kind, color, wall):
    """Toit dépareillé : gable (faîtage en façade), front (pignon en façade), shed (un pan), hip ou flat."""
    if kind == "gable":
        k.gable(w, d, 0.5, wall, z=z)
        k.add(chevron_piece(w + 0.3, d + 0.34, 0.62), color, z=z - 0.08, shade=(0.84, 1.1))
    elif kind == "front":
        with k.at(0, 0, z, rz=math.pi / 2):
            k.gable(d, w, 0.55, wall)
            k.add(chevron_piece(d + 0.34, w + 0.3, 0.68), color, z=-0.08, shade=(0.84, 1.1))
    elif kind == "shed":
        run = d + 0.3
        k.add(loft_piece([[(-w / 2 - 0.12, -run / 2, z), (-w / 2 - 0.12, run / 2, z), (-w / 2 - 0.12, run / 2, z + 0.55)],
                          [(w / 2 + 0.12, -run / 2, z), (w / 2 + 0.12, run / 2, z), (w / 2 + 0.12, run / 2, z + 0.55)]]),
              color, shade=(0.84, 1.1))
    elif kind == "hip":
        k.hip(w + 0.3, d + 0.3, 0.7, color, z=z, shade=(0.84, 1.1))
    else:
        k.box(w + 0.16, d + 0.16, 0.1, color, z=z)
        k.box(0.3, 0.3, 0.28, "wood", x=w * 0.2, y=d * 0.1, z=z + 0.1, rz=0.4)
    k.cyl(0.06, 0.06, 0.7, "steel", seg=5, x=-w * 0.28, y=d * 0.2, z=z + 0.15, ry=-0.15)


def den(k, x, y, w=1.3, d=1.1, h=0.95, wall=0, roof=0, kind="gable", rz=0.0, lean=0.0, s=1.0, upper=None, awning=None):
    """Bicoque de guingois. `upper` : (largeur, hauteur, décalage, tour) d'un étage posé de travers ; `awning` : teinte d'un auvent."""
    c_wall = WALLS[wall % len(WALLS)]
    c_roof = ROOFS[roof % len(ROOFS)]
    with k.at(x, y, rz=rz, s=s):
        with k.at(ry=lean):
            k.box(w, d, h + 0.5, c_wall, z=-0.5)
            k.box(w + 0.06, d + 0.06, 0.07, "woodDark", z=h * 0.5)
            k.box(0.24, 0.05, 0.42, "woodDark", x=-w * 0.2, y=-d / 2)
            k.box(0.2, 0.05, 0.2, "window", x=w * 0.24, y=-d / 2, z=h * 0.58, bucket="glow")
            if awning:
                k.add(loft_piece([[(-w * 0.46, -d / 2 - 0.55, h * 0.62), (-w * 0.46, -d / 2, h * 0.62), (-w * 0.46, -d / 2, h * 0.9)],
                                  [(w * 0.46, -d / 2 - 0.55, h * 0.62), (w * 0.46, -d / 2, h * 0.62), (w * 0.46, -d / 2, h * 0.9)]]),
                      awning, shade=(0.9, 1.08))
                for px in (-w * 0.42, w * 0.42):
                    k.cyl(0.03, 0.03, h * 0.62 + 0.3, "woodDark", seg=4, x=px, y=-d / 2 - 0.5, z=-0.3)
            if upper:
                uw, uh, ux, turn = upper
                c_up = WALLS[(wall + 3) % len(WALLS)]
                k.box(w + 0.2, d + 0.2, 0.08, "woodDark", z=h)
                with k.at(ux, 0.0, h + 0.08, rz=turn, ry=-lean * 2):
                    k.box(uw, d * 0.82, uh, c_up)
                    k.box(0.2, 0.05, 0.22, "window", y=-d * 0.41, z=uh * 0.42, bucket="glow")
                    roof_on(k, uw, d * 0.82, uh, kind, c_roof, c_up)
            else:
                roof_on(k, w, d, h, kind, c_roof, c_wall)
    k.reserve(x, y, max(w, d) * s * 0.7)


def tavern(k, x, y, s=1.0, rz=0.0):
    """La grande taverne : trois étages empilés de travers, auvent, balcon, mât et pavillon uni."""
    with k.at(x, y, rz=rz, s=s):
        k.box(2.4, 1.8, 1.7, WALLS[0], z=-0.5)
        k.box(2.46, 1.86, 0.08, "woodDark", z=0.6)
        k.box(0.44, 0.06, 0.6, "woodDark", y=-0.9)
        for wx in (-0.8, 0.8):
            k.box(0.28, 0.06, 0.28, "window", x=wx, y=-0.9, z=0.4, bucket="glow")
        k.add(loft_piece([[(-1.3, -1.65, 0.86), (-1.3, -0.9, 0.86), (-1.3, -0.9, 1.16)],
                          [(1.3, -1.65, 0.86), (1.3, -0.9, 0.86), (1.3, -0.9, 1.16)]]), "#b8415f", shade=(0.9, 1.08))
        for px in (-1.2, 0.0, 1.2):
            k.cyl(0.04, 0.04, 1.2, "woodDark", seg=4, x=px, y=-1.56, z=-0.3)
        with k.at(0.1, 0.0, 1.2, rz=0.12, ry=0.05):
            k.box(2.6, 2.0, 0.09, "woodDark")
            k.box(1.95, 1.5, 1.05, WALLS[1], z=0.09)
            for wx in (-0.6, 0.0, 0.6):
                k.box(0.22, 0.06, 0.28, "window", x=wx, y=-0.75, z=0.5, bucket="glow")
            k.box(2.3, 0.05, 0.05, "woodDark", y=-0.97, z=0.36)
            for bx in (-1.1, -0.37, 0.37, 1.1):
                k.box(0.05, 0.05, 0.3, "woodDark", x=bx, y=-0.97, z=0.08)
            with k.at(-0.15, 0.05, 1.14, rz=-0.2, ry=-0.1):
                k.box(2.2, 1.75, 0.1, "#d8a83e")
                k.box(1.3, 1.1, 0.85, WALLS[5], z=0.1)
                k.box(0.24, 0.06, 0.26, "window", y=-0.55, z=0.42, bucket="glow")
                roof_on(k, 1.3, 1.1, 0.95, "front", "#7d5aa6", WALLS[5])
                k.cyl(0.04, 0.06, 1.6, "woodDark", seg=5, x=-0.3, y=0.2, z=1.2)
                k.cyl(0.22, 0.17, 0.2, "wood", seg=7, x=-0.3, y=0.2, z=2.1)
                k.box(0.62, 0.04, 0.38, "#c0392b", x=-0.63, y=0.2, z=2.4, shade=(0.95, 1.05))
        # Appentis et tonneaux.
        k.box(0.9, 1.2, 1.1, WALLS[3], x=1.6, y=0.2, z=-0.5)
        k.add(loft_piece([[(1.15, -0.5, 0.6), (1.15, 0.9, 0.6), (1.15, 0.9, 1.0)], [(2.15, -0.5, 0.6), (2.15, 0.9, 0.6), (2.15, 0.9, 0.62)]]),
              "roofTeal", shade=(0.86, 1.08))
        for bx, by in ((-1.5, -1.25), (1.7, -0.75)):
            barrel(k, bx, by)


def lookout(k, x, y, s=1.0, rz=0.0):
    """Tour de guet : un fût de pierre blonde, une cabane de planches de travers au sommet, pavillon uni."""
    with k.at(x, y, rz=rz, s=s):
        k.cyl(0.6, 0.74, 2.4, STONE, seg=8, z=-0.5, top="#eadfbd")
        k.box(0.24, 0.06, 0.42, "woodDark", y=-0.71)
        k.box(0.16, 0.08, 0.22, "window", y=-0.63, z=1.05, bucket="glow")
        with k.at(0, 0, 1.9, ry=0.07, rz=0.22):
            k.cyl(0.98, 0.98, 0.08, "woodDark", seg=8)
            k.box(1.15, 1.05, 0.8, WALLS[3], z=0.08)
            k.box(0.22, 0.05, 0.22, "window", y=-0.53, z=0.36, bucket="glow")
            k.hip(1.55, 1.45, 0.8, "#d8a83e", z=0.88, shade=(0.84, 1.1))
            k.cyl(0.03, 0.04, 1.2, "woodDark", seg=4, z=1.5)
            k.box(0.5, 0.04, 0.3, "#2b2b36", x=0.27, z=2.38, shade=(0.95, 1.05))


def barrel(k, x, y, s=1.0, z=0.0, ground=True):
    with k.at(x, y, z=z, s=s, ground=ground):
        k.lathe([(0.13, 0), (0.17, 0.18), (0.13, 0.36)], "#9a6a3c", seg=7)
        k.cyl(0.175, 0.175, 0.05, "roofDark", seg=7, z=0.155)


def lantern(k, x, y, h=1.0, rz=0.0, z=0.0, ground=True):
    """Lanterne sur potence."""
    with k.at(x, y, z=z, rz=rz, ground=ground):
        k.cyl(0.03, 0.04, h + 0.25, "woodDark", seg=4, z=-0.25)
        k.box(0.3, 0.04, 0.04, "woodDark", x=0.12, z=h - 0.05)
        k.box(0.13, 0.13, 0.17, LANTERN, x=0.24, z=h - 0.25, bucket="glow")


def square_sail(k, x, z0, w, h, color, t=0.05, belly=0.22):
    """Voile carrée gonflée vers la proue (+x)."""
    rows = [(0.0, 0.0), (0.5, belly), (1.0, 0.0)]
    k.add(loft_piece([[(x + b, -w / 2, z0 + h * (1 - u)), (x + b, w / 2, z0 + h * (1 - u)), (x + b + t, w / 2, z0 + h * (1 - u)),
                       (x + b + t, -w / 2, z0 + h * (1 - u))] for u, b in rows]), color, shade=(0.9, 1.06))


def ship(k, x, y, rz=0.0, s=1.0, hull="#5a4334", trim="#2f2a2e", sails="#a8433f", pennant="#2b2b36"):
    """Deux-mâts à coque sombre, voiles unies et pavillon sans emblème. Proue vers +x."""
    with k.at(x, y, z=0.04, rz=rz, s=s, ground=False):
        k.add(hull_piece(3.3, 1.2, depth=0.4, free=0.5, bow=0.45, stern=0.32), hull, top=trim)
        k.box(0.95, 0.92, 0.5, hull, x=-1.15, z=0.45)
        k.box(1.05, 1.02, 0.07, "#d8a83e", x=-1.15, z=0.95)
        k.box(0.16, 0.05, 0.16, "window", x=-1.15, y=-0.47, z=0.6, bucket="glow")
        k.tube([(1.45, 0, 0.85), (2.25, 0, 1.15)], [0.05, 0.03], trim, seg=4)
        for mx, mh, sw in ((0.45, 3.2, 1.45), (-0.5, 2.5, 1.15)):
            k.cyl(0.05, 0.07, mh, trim, seg=5, x=mx, z=0.4)
            k.tube([(mx, -sw / 2 - 0.1, mh + 0.05), (mx, sw / 2 + 0.1, mh + 0.05)], 0.035, trim, seg=4)
            square_sail(k, mx + 0.04, mh - 1.35, sw, 1.35, sails)
        k.box(0.5, 0.04, 0.3, pennant, x=0.45 - 0.27, z=3.62, shade=(0.95, 1.05))


def sloop(k, x, y, rz=0.0, s=1.0, hull="#8b5a3c", sail="#ecdcae", pennant="#c0392b"):
    """Cotre à un mât, voile triangulaire. Proue vers +x."""
    with k.at(x, y, z=0.03, rz=rz, s=s, ground=False):
        k.add(hull_piece(2.5, 0.95, depth=0.34, free=0.38, bow=0.36, stern=0.2), hull, top="woodDark")
        k.box(0.6, 0.6, 0.34, "#c99f68", x=-0.7, z=0.3)
        k.box(0.7, 0.7, 0.06, "roofTeal", x=-0.7, z=0.64)
        k.cyl(0.04, 0.06, 2.6, "woodDark", seg=5, x=0.2, z=0.3)
        k.tube([(0.2, 0, 0.95), (-1.0, 0, 1.05)], 0.035, "woodDark", seg=4)
        k.add(loft_piece([[(0.14, -0.03, 1.05), (-0.95, -0.03, 1.12), (0.14, -0.03, 2.75)],
                          [(0.14, 0.03, 1.05), (-0.95, 0.03, 1.12), (0.14, 0.03, 2.75)]]), sail, shade=(0.9, 1.06))
        k.add(loft_piece([[(0.26, -0.03, 0.9), (1.2, -0.03, 0.75), (0.26, -0.03, 2.4)],
                          [(0.26, 0.03, 0.9), (1.2, 0.03, 0.75), (0.26, 0.03, 2.4)]]), sail, shade=(0.9, 1.06))
        k.box(0.4, 0.04, 0.24, pennant, x=0.0, z=2.95, shade=(0.95, 1.05))


def build(k):
    half = -math.pi / 2
    # Une île large, creusée d'une baie face au lecteur ; le sol monte vers le rocher.
    k.ground(6.2, 0.9, "grass", shore="sand", cliff=CLIFF, strata=CLIFF_DARK, coves=[(0.0, 1.0)], amp=(0.16, 0.11, 0.03),
             phase=(half, half, half), patch=EARTH, hill_color=BONE_DARK, rough=0.12, hills=[(0.0, 1.8, 1.5, 3.7)])

    # Le crâne, adossé au fond de l'île, et l'épaulement de roche dont il sort.
    k.massif([(3.5, -0.3), (3.3, 1.0), (2.9, 2.3), (2.3, 3.4), (1.3, 4.3), (0, 4.6)], BONE_DARK, seg=10, rough=0.16, twist=0.2,
             x=0.0, y=2.35, z=0.7, s=(1.0, 0.76, 1.0), ground=False, top=BONE)
    skull(k, 0.0, 1.75, 2.5)
    k.reserve(0.0, 2.1, 3.9)
    for x, y, r, h, lean in ((-3.9, 3.0, 0.8, 2.6, 0.12), (4.0, 3.1, 0.85, 3.0, -0.1), (-4.7, 2.0, 0.55, 1.5, 0.2), (3.3, 4.4, 0.6, 1.8, 0.0),
                             (-2.9, 4.5, 0.6, 1.6, 0.1)):
        crag(k, x, y, r=r, h=h, color=BONE_DARK, top=BONE, lean=lean, seg=6)
        k.reserve(x, y, r)

    # La rue qui monte du quai à la gueule du crâne.
    path(k, [(0.0, -3.0), (0.2, -2.0), (-0.1, -1.0), (0.0, -0.2)], width=0.7, color="#ead9ae")
    for y in (-2.8, -1.9, -1.0, -0.3):
        k.reserve(0.0, y, 0.5)

    # Les tavernes : la grande à gauche, la tour de guet à droite.
    tavern(k, -3.35, -0.55, s=1.1, rz=0.2)
    k.reserve(-3.2, -0.8, 2.2)
    lookout(k, 3.5, -0.7, s=1.15)
    k.reserve(3.5, -0.7, 1.2)

    # Les bicoques, serrées du quai au pied du rocher.
    for x, y, rz, wall, roof, kind, lean, upper, awning, s in (
            (-4.9, -2.7, 0.35, 1, 4, "gable", 0.07, None, None, 1.05),
            (-1.5, -2.2, 0.1, 4, 1, "shed", -0.06, None, "#d8a83e", 1.05),
            (1.5, -2.25, -0.1, 3, 0, "gable", 0.06, (1.0, 0.7, 0.1, -0.2), None, 1.0),
            (3.2, -2.75, -0.3, 0, 5, "flat", -0.05, None, "roofRed", 1.05),
            (4.9, -2.4, -0.45, 5, 3, "front", 0.08, None, None, 1.05),
            (-1.6, -0.55, 0.15, 2, 6, "hip", -0.05, None, None, 0.95),
            (1.55, -0.6, -0.15, 1, 2, "front", 0.07, None, "roofTeal", 0.95),
            (5.3, -0.6, -0.6, 4, 7, "gable", -0.07, (0.95, 0.65, -0.1, 0.25), None, 1.0),
            (-5.75, -0.6, 0.6, 2, 0, "shed", 0.06, None, None, 1.0),
            (-5.15, 1.25, 0.8, 5, 1, "front", -0.06, None, None, 0.95),
            (4.8, 1.1, -0.8, 3, 4, "hip", 0.06, None, None, 0.95),
            (-3.1, -3.1, 0.25, 0, 5, "front", -0.07, None, None, 0.9)):
        den(k, x, y, wall=wall, roof=roof, kind=kind, lean=lean, upper=upper, awning=awning, rz=rz, s=s, h=k.rand(0.85, 1.1))

    # Le port : trois pontons, deux navires, une barque, tonneaux et caisses.
    cx, cy = k.point(0.0, 0.93)
    dock(k, cx, cy, length=2.7, width=0.7, z=0.34)
    ends = [(cx, cy - 2.7)]
    for a, length in ((-0.55, 1.9), (0.52, 2.2)):
        x, y = k.point(a, 0.94)
        dock(k, x, y, length=length, rz=a * 0.6, width=0.58, z=0.34)
        ends.append((x + math.sin(a * 0.6) * length, y - math.cos(a * 0.6) * length))
    for (x, y), rz in zip(ends, (0.3, 2.6, 0.6)):
        lantern(k, x + 0.2, y + 0.25, h=0.85, rz=rz, z=0.42, ground=False)
    barrel(k, cx - 0.18, cy - 1.2, z=0.42, ground=False)
    barrel(k, cx + 0.2, cy - 2.2, z=0.42, ground=False)
    ship(k, -1.55, -5.75, rz=math.pi / 2 + 0.08, s=0.9)
    sloop(k, 1.6, -5.4, rz=math.pi / 2 - 0.5, s=0.95)
    boat(k, 3.9, -5.6, rz=0.5, s=0.8, mast=False, hull="#b5653a")
    for x, y in ((-0.9, -3.3), (0.9, -3.4), (-3.9, -3.6), (2.2, -3.7), (4.2, -3.6)):
        crates(k, x, y, s=0.95)
        k.reserve(x, y, 0.45)
    for x, y in ((-0.6, -3.5), (1.3, -3.3), (-2.2, -3.6), (-0.6, -1.5), (0.75, -0.9)):
        barrel(k, x, y)
    for x, y, rz in ((-0.55, -2.6, 0.0), (0.6, -1.4, math.pi), (-0.6, -0.5, 0.0), (2.3, -1.6, 0.3), (-4.3, -1.7, 2.8)):
        lantern(k, x, y, rz=rz)

    # Palmiers, buissons et rochers pâles.
    for x, y, a in ((-6.1, -2.0, 2.4), (6.2, -1.8, 0.6), (-5.9, 1.8, 2.9), (5.9, 2.0, 0.2), (-3.9, -4.0, 3.9), (3.5, -4.1, 5.5)):
        palm(k, x, y, s=k.rand(1.05, 1.35), rz=a)
        k.reserve(x, y, 0.4)
    k.scatter(8, 3.6, 6.8, 0.9, lambda x, y, i: palm(k, x, y, s=k.rand(1.0, 1.4)))
    k.scatter(12, 2.5, 6.8, 0.7, lambda x, y, i: bush(k, x, y, s=k.rand(0.9, 1.5), leaf="leaf" if i % 2 else "leafDark"))
    k.scatter(6, 3.0, 6.6, 0.8, lambda x, y, i: rock(k, x, y, s=k.rand(0.6, 1.0), color=BONE))
    for a in (1.5, 2.0, 2.6, 3.2, 3.8, 4.3, 4.8):
        x, y = k.point(a, 1.04)
        rock(k, x, y, s=k.rand(1.0, 1.7), color=CLIFF, ground=False, z=-0.1)

    # Les pontons et les navires débordent du contour : emprise réelle sur la carte.
    k.radius = 7.3
