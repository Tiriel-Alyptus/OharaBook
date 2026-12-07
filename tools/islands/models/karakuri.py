"""Île Karakuri : une montagne enneigée dont le flanc est un laboratoire à porte d'acier, une machine géante inachevée au-dessus d'un village sous la neige."""

import math

from mathutils import Vector, noise

from lib import TAU, Piece, loft_piece
from motifs import crates, dock, house, path, patch, pine, rock

CAMERA = {"zoom": 1.13}

ROCK = "#5f6b88"
ROCK_LIGHT = "#93a3c0"
GUN = "#4d566b"
GUN_LIGHT = "#77829a"
STEEL = "#a3aec2"
DARK = "#272c38"
COPPER = "#c9743a"
COPPER_LIGHT = "#eba05c"
BRASS = "#dfa63f"
CONCRETE = "#8790a4"
WOOD = "#b5814f"
PLANK = "#d8ab70"
WARM = "#ffc45c"
RED = "#ff3324"
TRAIL = "#a9c6e4"
PINE = "#2c6b58"

# La montagne (centre, au fond à gauche) et l'épaulement qui porte la machine (à droite).
MX, MY = -1.6, 2.3
SX, SY = 3.7, 1.6
TOP = 2.35
FRONT = -math.pi / 2
COVE = -0.4

# --- La montagne : une grille de sommets connue, pour y accrocher porte, hublots et tuyaux ------------------

SEG = 12
RINGS = [(3.8, -1.0), (3.5, 0.0), (3.2, 1.4), (2.8, 3.0), (2.25, 4.6), (1.6, 6.1), (1.0, 7.5), (0.5, 8.7)]
APEX = Vector((0.18, 0.1, 9.9))


def _grid():
    grid = []
    for j, (r, z) in enumerate(RINGS):
        ring = []
        for i in range(SEG):
            a = (i + 0.5) / SEG * TAU
            c, s = math.cos(a), math.sin(a)
            n = noise.noise(Vector((c * r * 0.5 + 7.3, s * r * 0.5 + 2.1, z * 0.45 + 4.4)))
            # Le pan qui regarde le lecteur reste sage en bas : le laboratoire s'y adosse.
            calm = 0.25 if i in (8, 9) and j <= 3 else 1.0
            f = 1 + 0.24 * n * calm
            dz = 0.4 * noise.noise(Vector((i * 1.7, j * 2.3, 9.1))) if j >= 2 else 0.0
            ring.append(Vector((c * r * f, s * r * f, z + dz)))
        grid.append(ring)
    return grid


GRID = _grid()


def mountain_piece():
    verts = [v for ring in GRID for v in ring] + [APEX]
    faces = []
    for j in range(len(GRID) - 1):
        a, b = j * SEG, (j + 1) * SEG
        for i in range(SEG):
            i2 = (i + 1) % SEG
            faces.append((a + i, a + i2, b + i2, b + i))
    last = (len(GRID) - 1) * SEG
    for i in range(SEG):
        faces.append((last + i, last + (i + 1) % SEG, len(verts) - 1))
    faces.append(tuple(reversed(range(SEG))))
    return Piece(verts, faces)


def surf(a, z, out=0.0):
    """Point du flanc de la montagne (repère de la montagne), dans la direction a, à la hauteur z, écarté de `out`."""
    zs = [zz for _, zz in RINGS]
    j = 0
    while j < len(zs) - 2 and z > zs[j + 1]:
        j += 1
    t = min(1.0, max(0.0, (z - zs[j]) / (zs[j + 1] - zs[j])))
    u = (a / TAU * SEG - 0.5) % SEG
    i0 = int(u) % SEG
    i1 = (i0 + 1) % SEG
    fu = u - int(u)
    lo = GRID[j][i0].lerp(GRID[j][i1], fu)
    hi = GRID[j + 1][i0].lerp(GRID[j + 1][i1], fu)
    p = lo.lerp(hi, t)
    d = Vector((p.x, p.y, 0.0)).normalized()
    return p + d * out


def arch(w, h, n=8):
    """Contour (x, z) d'une porte cintrée, posée sur z = 0."""
    r = w / 2
    pts = [(-r, 0.0), (r, 0.0)]
    for i in range(n + 1):
        a = math.pi * i / n
        pts.append((math.cos(a) * r, h - r + math.sin(a) * r))
    return pts


def porthole(k, a, z, r=0.36):
    """Hublot : un fût d'acier qui sort de la roche, une vitre allumée au bout."""
    p = surf(a, z)
    y = p.y - 0.42
    k.cyl(r, r, 1.0, GUN, seg=8, x=p.x, y=y + 1.0, z=p.z, rx=math.pi / 2)
    k.torus(r, 0.075, STEEL, seg=8, tube_seg=4, x=p.x, y=y, z=p.z, rx=math.pi / 2)
    k.cyl(r * 0.7, r * 0.7, 0.06, WARM, seg=8, x=p.x, y=y, z=p.z, rx=math.pi / 2, bucket="glow")


def slope_pipe(k, a, zs, r, color, out=0.1, swing=0.0):
    """Tuyau plaqué sur le flanc : descend le long de la direction a (qui dérive de `swing` en descendant)."""
    n = len(zs)
    pts = [tuple(surf(a + swing * i / max(1, n - 1), z, out + r * 0.6)) for i, z in enumerate(zs)]
    k.tube(pts, r, color, seg=6)
    for p in pts[1:-1:2]:
        k.ball(r * 1.45, GUN, x=p[0], y=p[1], z=p[2] - r * 1.45)
    return pts


def vent(k, a, z, s=1.0, steam=True):
    """Bouche d'aération : caisson à lamelles, petit panache de vapeur."""
    p = surf(a, z, -0.15)
    with k.at(p.x, p.y, p.z, rz=a - FRONT, s=s):
        k.box(0.8, 0.9, 0.62, GUN_LIGHT, y=0.1, z=-0.3)
        k.box(0.9, 1.0, 0.1, GUN, y=0.1, z=0.3)
        for i in range(3):
            k.box(0.6, 0.06, 0.07, DARK, y=-0.36, z=-0.2 + i * 0.16)
        k.cyl(0.09, 0.1, 0.5, COPPER, seg=5, x=0.2, y=0.1, z=0.36)
        if steam:
            k.blob(0.2, "snow", detail=1, rough=0.2, x=0.26, y=0.08, z=1.0, shade=(0.9, 1.04))
            k.blob(0.28, "snow", detail=1, rough=0.2, x=0.4, y=0.14, z=1.4, shade=(0.9, 1.04))


def bunker(k):
    """La façade du laboratoire : un bloc d'acier adossé à la roche, sa grande porte rivetée, sa lampe rouge."""
    y0 = surf(FRONT, 0.2).y - 0.5
    back = -1.0
    depth = back - y0
    h = 3.3
    with k.at(0.0, y0):
        k.box(3.5, depth, h + 0.4, GUN, y=depth / 2, z=-0.4, top=GUN_LIGHT)
        # Contreforts et linteau.
        for sx in (-1, 1):
            k.lathe([(0.52, -0.4), (0.36, h + 0.12)], GUN_LIGHT, seg=4, x=sx * 1.72, y=-0.05, rz=math.pi / 4)
            k.box(0.2, 0.1, 0.26, WARM, x=sx * 1.72, y=-0.33, z=1.95, bucket="glow")
            k.box(0.3, 0.14, 0.07, DARK, x=sx * 1.72, y=-0.33, z=2.21)
        k.box(3.95, depth + 0.3, 0.3, GUN, y=depth / 2 - 0.1, z=h, top=GUN_LIGHT)
        k.blob(1.5, "snow", detail=2, rough=0.14, squash=(1.25, 0.55, 0.24), y=depth / 2 + 0.3, z=h + 0.3, shade=(0.9, 1.04))
        # Seuil.
        k.box(3.0, 0.9, 0.3, CONCRETE, y=-0.4, z=-0.22)
        # Encadrement et porte cintrée.
        k.prism(arch(2.8, 3.0), 0.1, DARK, rx=math.pi / 2, z=0.05)
        k.prism(arch(2.36, 2.72), 0.2, STEEL, rx=math.pi / 2, z=0.08, top="#c3cddd", shade=(0.8, 1.05))
        k.box(0.07, 0.04, 2.6, DARK, y=-0.21, z=0.1)
        for bz in (0.62, 1.86):
            k.box(2.3, 0.05, 0.17, GUN, y=-0.22, z=bz)
            for i in range(6):
                k.box(0.09, 0.05, 0.09, "#dfe6f0", x=(i - 2.5) * 0.4, y=-0.25, z=bz + 0.04, shade=(1, 1))
        # Rivets le long du cintre.
        for i in range(9):
            a = math.pi * (i + 0.5) / 9
            k.box(0.1, 0.05, 0.1, "#dfe6f0", x=math.cos(a) * 1.0, y=-0.22, z=2.72 - 1.18 + 0.03 + math.sin(a) * 1.0, shade=(1, 1))
        # Volant de fermeture.
        k.torus(0.34, 0.07, COPPER, seg=10, tube_seg=4, y=-0.3, z=1.33, rx=math.pi / 2)
        k.cyl(0.12, 0.12, 0.16, BRASS, seg=6, y=-0.2, z=1.33, rx=math.pi / 2)
        for i in range(3):
            with k.at(0, -0.3, 1.33, ry=i * math.pi / 3):
                k.box(0.06, 0.05, 0.66, COPPER, z=-0.33)
        # La lampe d'alerte, au-dessus de la porte.
        k.cyl(0.26, 0.3, 0.2, DARK, seg=6, y=-0.05, z=h + 0.3)
        k.ball(0.27, RED, detail=1, y=-0.05, z=h + 0.68, bucket="glow")


def mountain(k):
    # L'antécime, en retrait à gauche : la même montagne, une épaule plus basse.
    k.massif([(1.9, -1.0), (1.7, 1.2), (1.3, 3.0), (0.8, 4.5), (0.35, 5.5), (0, 6.1)], ROCK, seg=7, rough=0.16, twist=0.3,
             x=MX - 2.0, y=MY + 0.4, top=ROCK_LIGHT, cap=("snow", 0.62), shade=(0.74, 1.06))
    with k.at(MX, MY):
        k.add(mountain_piece(), ROCK, top=ROCK_LIGHT, cap=("snow", 0.6), shade=(0.74, 1.06))
        bunker(k)
        # Hublots dans la roche, au-dessus de la porte.
        porthole(k, FRONT - 0.42, 4.5)
        porthole(k, FRONT + 0.4, 4.7)
        porthole(k, FRONT - 0.02, 5.7, r=0.42)
        # Tuyaux et bouches d'aération sur la pente.
        vent(k, FRONT - 0.95, 5.6)
        slope_pipe(k, FRONT - 0.95, (5.3, 4.4, 3.2, 2.0, 0.9, 0.1), 0.17, COPPER, swing=0.22)
        vent(k, FRONT + 0.85, 3.0, s=0.9, steam=False)
        slope_pipe(k, FRONT + 0.62, (6.9, 6.2, 5.3, 4.4, 3.6), 0.13, COPPER, swing=0.1)
        # La coupole d'observation, près du sommet, et son antenne.
        p = surf(FRONT + 0.2, 7.1, 0.05)
        with k.at(p.x, p.y, p.z):
            k.cyl(0.62, 0.5, 0.5, GUN, seg=8, z=-0.4)
            k.dome(0.56, STEEL, seg=8, rings=3, z=0.1, top="#d5dcea")
            k.box(0.5, 0.1, 0.16, WARM, y=-0.5, z=0.2, bucket="glow")
            antenna(k, 0.25, 0.2, h=1.5, z=0.4)
        # Congères au pied.
        for a, r in ((FRONT - 0.75, 0.9), (FRONT + 0.72, 0.8), (FRONT - 1.5, 1.0), (FRONT + 2.2, 1.0)):
            p = surf(a, 0.0, 0.25)
            k.blob(r, "snow", detail=1, rough=0.2, squash=(1.2, 1.2, 0.5), x=p.x, y=p.y, z=0.0, shade=(0.88, 1.04))
    k.reserve(MX, MY, 3.9)
    k.reserve(MX - 2.0, MY + 0.4, 2.2)
    k.reserve(MX, MY - 4.4, 1.9)


# --- La machine ------------------------------------------------------------------------------------------

TOWER = [(1.2, 0.25), (1.3, 0.5), (1.3, 1.7), (1.08, 2.4), (0.86, 3.0), (0.76, 4.7)]


def tower_r(z):
    for (r0, z0), (r1, z1) in zip(TOWER, TOWER[1:]):
        if z <= z1:
            t = max(0.0, (z - z0) / (z1 - z0))
            return r0 + (r1 - r0) * t
    return TOWER[-1][0]


def rim_piece(r_in, r_out, t, a0, a1, steps):
    """Portion de jante dans le plan xz, épaisse de t selon y."""
    sections = []
    for i in range(steps + 1):
        a = a0 + (a1 - a0) * i / steps
        c, s = math.cos(a), math.sin(a)
        sections.append([(c * r_in, -t / 2, s * r_in), (c * r_out, -t / 2, s * r_out), (c * r_out, t / 2, s * r_out),
                         (c * r_in, t / 2, s * r_in)])
    return loft_piece(sections)


def gear(k, r=1.5, t=0.34, teeth=16, gap=(0.9, 2.95)):
    """La grande roue dentée, face au lecteur ; `gap` : le secteur qui reste à monter."""
    a0, a1 = gap[1] - TAU, gap[0]
    k.add(rim_piece(r - 0.36, r, t, a0, a1, 22), COPPER, top=COPPER_LIGHT, shade=(0.8, 1.08))
    for i in range(teeth):
        a = i / teeth * TAU
        if gap[0] + 0.05 < a < gap[1] - 0.05:
            continue
        with k.at(ry=math.pi / 2 - a):
            k.box(0.36, t, 0.34, COPPER_LIGHT, z=r - 0.04, shade=(0.9, 1.06))
    for i in range(6):
        a = i / 6 * TAU + 0.26
        with k.at(ry=math.pi / 2 - a):
            k.box(0.2, t * 0.55, r - 0.5, BRASS if not gap[0] < a < gap[1] else GUN_LIGHT, z=0.3)
    k.cyl(0.46, 0.46, t + 0.24, GUN, seg=8, y=(t + 0.24) / 2, rx=math.pi / 2)
    k.cyl(0.2, 0.2, 0.12, BRASS, seg=6, y=-(t + 0.24) / 2, rx=math.pi / 2)
    # Le morceau de jante suivant, pendu à la grue.
    b0, b1 = 1.5, 2.1
    lift = 0.75
    k.add(rim_piece(r - 0.36, r, t, b0, b1, 4), COPPER, top=COPPER_LIGHT, z=lift)
    for i in range(teeth):
        a = i / teeth * TAU
        if b0 < a < b1:
            with k.at(0, 0, lift, ry=math.pi / 2 - a):
                k.box(0.36, t, 0.34, COPPER_LIGHT, z=r - 0.04, shade=(0.9, 1.06))
    return lift


def scaffold(k, r=1.5):
    """L'échafaudage : quatre perches jusqu'au sol, deux planchers, une flèche de grue."""
    xs, ys = (-2.25, -1.2), (-0.55, 0.55)
    top = 3.3
    for x in xs:
        for y in ys:
            k.box(0.1, 0.1, top + 5.6, WOOD, x=x, y=y, z=-5.6)
    for z in (0.75, 2.1):
        k.box(1.35, 1.4, 0.07, PLANK, x=-1.72, z=z)
        for y in ys:
            k.tube([(xs[0], y, z + 0.4), (xs[1], y, z + 0.4)], 0.035, WOOD, seg=4)
    # Croisillons.
    for y in ys:
        for z0, z1 in ((-3.6, -1.6), (-1.6, 0.75), (0.75, 2.1)):
            k.tube([(xs[0], y, z0), (xs[1], y, z1)], 0.035, WOOD, seg=4)
        k.tube([(xs[0], y, -1.6), (xs[1], y, -1.6)], 0.035, WOOD, seg=4)
        k.tube([(xs[0], y, top), (xs[1], y, top)], 0.04, WOOD, seg=4)
    for x in xs:
        k.tube([(x, ys[0], top), (x, ys[1], top)], 0.04, WOOD, seg=4)
        k.tube([(x, ys[0], -1.6), (x, ys[1], -1.6)], 0.035, WOOD, seg=4)
    # La flèche et son câble.
    k.tube([(-2.25, 0, top + 0.05), (-0.1, 0, top + 0.45)], 0.07, GUN, seg=4)
    k.tube([(-1.72, 0, top + 0.05), (-1.72, 0, top + 0.75), (-0.1, 0, top + 0.45)], 0.03, DARK, seg=4)
    hx = math.cos(1.8) * (r - 0.1)
    k.tube([(hx, 0, top + 0.32), (hx, 0, math.sin(1.8) * r + 0.7)], 0.025, DARK, seg=4)


def machine(k):
    """La machine à réchauffer l'île : chaudière-cheminée cerclée de cuivre, roue dentée à moitié montée."""
    with k.at(SX, SY):
        k.massif([(3.1, -0.9), (2.75, 0.3), (2.3, 1.3), (1.95, 2.0), (1.65, TOP), (0, TOP + 0.05)], ROCK, seg=7, rough=0.16,
                 twist=0.3, top=ROCK_LIGHT, cap=("snow", 0.95))
        # Une bouche d'évacuation qui perce le rocher, et des congères au pied.
        a = FRONT - 0.25
        c, s = math.cos(a), math.sin(a)
        with k.at(c * 1.4, s * 1.4, 1.05, rz=a - FRONT):
            k.cyl(0.46, 0.46, 1.6, GUN, seg=8, rx=math.pi / 2)
            k.torus(0.46, 0.09, COPPER, seg=8, tube_seg=4, y=-1.6, rx=math.pi / 2)
            k.cyl(0.34, 0.34, 0.05, WARM, seg=8, y=-1.6, rx=math.pi / 2, bucket="glow")
            for bx in (-0.14, 0.14):
                k.box(0.06, 0.05, 0.7, DARK, x=bx, y=-1.66, z=-0.35)
        for a, r in ((FRONT - 0.7, 0.8), (FRONT + 0.35, 0.9), (FRONT + 1.2, 0.8)):
            k.blob(r, "snow", detail=1, rough=0.2, squash=(1.2, 1.2, 0.5), x=math.cos(a) * 2.95, y=math.sin(a) * 2.95, z=0.0,
                   shade=(0.88, 1.04))
        tx, ty = 0.35, 0.35
        with k.at(tx, ty, TOP):
            k.cyl(1.4, 1.5, 0.75, CONCRETE, seg=10, z=-0.45)
            k.lathe(TOWER, GUN, seg=10, top=GUN_LIGHT, shade=(0.8, 1.06))
            for z, c in ((0.62, COPPER), (1.62, COPPER), (3.0, BRASS), (3.9, COPPER)):
                k.torus(tower_r(z) + 0.02, 0.09, c, seg=10, tube_seg=4, z=z)
            # Le foyer et deux regards allumés.
            for a, z, w, h in ((-0.55, 0.72, 0.56, 0.62), (-0.2, 2.0, 0.26, 0.26), (-1.1, 2.0, 0.26, 0.26)):
                rr = tower_r(z + h / 2) * 0.97
                k.box(w + 0.14, 0.12, h + 0.14, DARK, x=math.cos(a) * rr, y=math.sin(a) * rr, z=z - 0.07, rz=a + math.pi / 2)
                k.box(w, 0.2, h, WARM, x=math.cos(a) * rr, y=math.sin(a) * rr, z=z, rz=a + math.pi / 2, bucket="glow")
            # Le serpentin de cuivre autour de la cheminée.
            coil = []
            for i in range(21):
                t = i / 20
                z = 2.3 + 2.25 * t
                a = -2.4 + t * TAU * 1.6
                rr = tower_r(z) + 0.12
                coil.append((math.cos(a) * rr, math.sin(a) * rr, z))
            k.tube(coil, 0.1, COPPER_LIGHT, seg=5)
            # Le haut, encore à l'état de squelette.
            k.cyl(0.6, 0.6, 0.08, DARK, seg=10, z=4.66)
            for i in range(6):
                a = i / 6 * TAU + 0.3
                k.box(0.09, 0.09, 1.5, GUN_LIGHT, x=math.cos(a) * 0.71, y=math.sin(a) * 0.71, z=4.6, rz=a)
            k.torus(0.73, 0.065, STEEL, seg=10, tube_seg=4, z=5.35)
            k.torus(0.73, 0.065, STEEL, seg=10, tube_seg=4, z=6.05)
            k.add(rim_piece(0.7, 0.79, 0.7, -2.7, -0.8, 6), GUN, z=5.35, rx=-math.pi / 2)
            # La roue et son échafaudage, devant la chaudière.
            with k.at(-1.25, -1.62, 2.25):
                gear(k)
                scaffold(k)
    k.reserve(SX, SY, 3.2)
    # La conduite de chaleur : de la chaudière, elle descend vers le village sur ses béquilles.
    z0 = k.height(SX, SY) + TOP
    run = [(SX + 1.5, SY - 0.55, z0 + 0.8), (SX + 1.55, SY - 1.05, z0 + 0.5), (5.85, -1.7, k.height(5.85, -1.7) + 0.3),
           (5.5, -2.6, k.height(5.5, -2.6) + 0.3), (5.0, -3.0, k.height(5.0, -3.0) + 0.3)]
    k.tube(run, 0.15, COPPER, seg=6, top=COPPER_LIGHT)
    for (x0, y0, z0_), (x1, y1, z1) in zip(run[1:3], run[2:4]):
        k.ball(0.22, GUN, x=x1, y=y1, z=z1 - 0.22, ground=False)
    mx, my, mz = (run[1][0] + run[2][0]) / 2, (run[1][1] + run[2][1]) / 2, (run[1][2] + run[2][2]) / 2
    k.box(0.12, 0.12, mz - k.height(mx, my) + 0.6, GUN, x=mx, y=my, z=-0.5)
    k.cyl(0.24, 0.24, 0.2, BRASS, seg=6, x=run[-1][0], y=run[-1][1], z=0.2)
    k.reserve(5.8, -1.8, 0.5)
    k.reserve(5.3, -2.8, 0.5)


# --- Le village ------------------------------------------------------------------------------------------


def cabin(k, x, y, wall, rz=0.0, s=0.9, w=1.3):
    """Maison au toit de neige, tuyau de poêle coiffé de cuivre."""
    house(k, x, y, w=w, rz=rz, s=s, roof="snow", wall=wall, chimney=False, roof_h=0.7)
    with k.at(x, y, rz=rz, s=s):
        k.cyl(0.07, 0.07, 0.8, GUN, seg=5, x=w * 0.28, y=0.2, z=0.95)
        k.cyl(0.12, 0.12, 0.08, COPPER, seg=5, x=w * 0.28, y=0.2, z=1.72)
    k.reserve(x, y, 0.95 * s)


def antenna(k, x, y, h=2.0, s=1.0, z=0.0):
    """Mât d'antenne : trois barres, une lampe au sommet."""
    with k.at(x, y, z=z, s=s):
        k.cyl(0.03, 0.055, h + 0.1, GUN, seg=4, z=-0.1)
        for zz, w in ((h * 0.55, 0.56), (h * 0.72, 0.4), (h * 0.86, 0.24)):
            k.box(w, 0.05, 0.05, STEEL, z=zz)
        k.ball(0.075, WARM, z=h - 0.06, bucket="glow")


def turbine(k, x, y, s=1.0, rz=0.0, turn=0.35):
    """Éolienne : pylône en treillis, trois pales de métal."""
    h = 2.9
    with k.at(x, y, s=s, rz=rz):
        k.cyl(0.56, 0.62, 0.3, CONCRETE, seg=6, z=-0.2)
        for sx in (-1, 1):
            for sy in (-1, 1):
                k.tube([(sx * 0.42, sy * 0.42, 0.0), (sx * 0.1, sy * 0.1, h)], 0.045, GUN, seg=4)
        for z in (0.8, 1.7):
            hw = 0.42 - 0.32 * z / h
            k.box(2 * hw + 0.1, 2 * hw + 0.1, 0.06, GUN_LIGHT, z=z)
        k.box(0.32, 0.7, 0.3, COPPER, y=0.05, z=h - 0.08)
        k.box(0.05, 0.4, 0.42, COPPER_LIGHT, y=0.55, z=h - 0.12)
        with k.at(0, -0.38, h + 0.07):
            k.cyl(0.13, 0.16, 0.18, GUN, seg=6, rx=math.pi / 2)
            for i in range(3):
                with k.at(ry=turn + i * TAU / 3):
                    k.lathe([(0.15, 0.0), (0.2, 0.5), (0.06, 1.5)], "#e4ebf5", seg=4, s=(1, 0.3, 1), y=-0.12, shade=(0.9, 1.05))
    k.reserve(x, y, 0.9 * s)


def cart(k, x, y, rz=0.0, s=1.0):
    """Petit chariot à chenilles : chaudière, cheminée, lame à neige."""
    with k.at(x, y, rz=rz, s=s):
        for sy in (-0.26, 0.26):
            k.box(0.86, 0.15, 0.14, DARK, y=sy, z=0.04)
            for sx in (-0.43, 0.43):
                k.cyl(0.11, 0.11, 0.15, DARK, seg=6, x=sx, y=sy + 0.075, z=0.11, rx=math.pi / 2)
        k.box(0.8, 0.4, 0.2, COPPER, z=0.16, top=COPPER_LIGHT)
        k.cyl(0.17, 0.17, 0.5, GUN_LIGHT, seg=6, x=-0.36, z=0.52, ry=math.pi / 2)
        k.cyl(0.045, 0.055, 0.36, DARK, seg=4, x=0.24, z=0.36)
        k.box(0.08, 0.6, 0.26, STEEL, x=0.52, z=0.02, ry=0.25)
        k.box(0.06, 0.12, 0.1, WARM, x=0.42, z=0.38, bucket="glow")
    k.reserve(x, y, 0.6 * s)


def build(k):
    k.ground(7.4, 0.9, "snow", shore="#bfe0f2", cliff="#7ea6d4", strata="#b9d6f0", coves=[(COVE, 0.7)], patch="#dcebfa",
             amp=(0.06, 0.04, 0.03), phase=(2.2, 0.6, 3.0), rough=0.1)

    mountain(k)
    machine(k)

    # Le gros tuyau qui relie le laboratoire à la machine.
    g = k.height(MX, MY)
    a = FRONT + 1.05
    p0, p1 = surf(a, 5.2, -0.3), surf(a, 5.2, 0.7)
    tx, ty, tz = SX + 0.35, SY + 0.35, k.height(SX, SY) + TOP
    k.tube([(MX + p0.x, MY + p0.y, g + p0.z), (MX + p1.x, MY + p1.y, g + p1.z), (tx - 1.6, ty + 0.3, tz + 3.3),
            (tx - 0.6, ty + 0.1, tz + 3.3)], 0.2, STEEL, seg=6)
    k.ball(0.3, GUN, x=MX + p1.x, y=MY + p1.y, z=g + p1.z - 0.3, ground=False)

    # Le chemin damé, de la porte au ponton.
    door = (MX, MY - 4.75)
    cx, cy = k.point(COVE, 0.8)
    patch(k, door[0], door[1], 1.2, TRAIL, seg=9, squash=0.7)
    path(k, [door, (-1.1, -3.7), (-1.8, -4.9), (cx, cy)], width=0.5, color=TRAIL)
    path(k, [(-1.1, -3.7), (0.9, -3.3), (2.7, -2.6)], width=0.42, color=TRAIL)
    k.reserve(-1.1, -3.7, 0.7)
    k.reserve(-1.8, -4.9, 0.6)
    k.reserve(0.9, -3.3, 0.6)

    # Le village.
    for x, y, rz, wall, s in ((-4.1, -3.2, 0.35, "#c9573f", 0.95), (0.5, -4.9, -0.1, "#3f8f9a", 0.95), (2.4, -3.9, -0.3, "#dfa63f", 0.9),
                              (4.1, -2.3, -0.45, "#c9573f", 0.85), (-0.1, -6.3, 0.1, "wallWarm", 0.8), (4.5, -4.2, -0.5, "#3f8f9a", 0.8),
                              (-5.1, -1.3, 0.5, "#dfa63f", 0.85)):
        cabin(k, x, y, wall, rz=rz, s=s)
    turbine(k, -3.4, -5.1, s=1.05, rz=0.25)
    antenna(k, 1.5, -2.3, h=2.3)
    antenna(k, 2.3, -5.8, h=1.7)
    k.reserve(2.3, -5.8, 0.4)
    k.reserve(1.5, -2.3, 0.4)
    cart(k, 0.3, -3.3, rz=0.15, s=1.25)
    cart(k, -1.4, -2.75, rz=1.35, s=1.0)

    # Le ponton, dans la crique.
    px, py = k.point(COVE, 0.93)
    dock(k, px, py, length=2.3, rz=COVE, width=0.6, color=WOOD)
    crates(k, *k.point(COVE + 0.2, 0.82), s=0.9)
    k.reserve(*k.point(COVE, 0.82), 1.1)

    # Sapins enneigés, rochers, glaces dérivantes.
    for x, y, s in ((-5.9, -2.6, 1.25), (-5.4, -3.7, 1.0), (-2.7, -4.0, 1.1), (3.3, -5.3, 1.2), (4.0, -5.6, 0.9), (1.2, -6.5, 1.0),
                    (5.9, -3.6, 1.1), (6.5, -0.9, 1.2), (2.4, -2.0, 1.15), (3.1, -2.6, 0.9), (-0.6, -5.2, 0.95), (-6.1, 0.2, 1.1),
                    (-2.9, -2.2, 0.9), (1.6, -4.6, 0.85)):
        if k.inside(x, y, 0.03) and k.free(x, y, 0.25):
            pine(k, x, y, s=s, leaf=PINE, snow="snow")
            k.reserve(x, y, 0.45)
    k.scatter(12, 1.5, 6.9, 0.72, lambda x, y, i: pine(k, x, y, s=k.rand(0.8, 1.3), leaf=PINE, snow="snow"), sector=(-2.1, 2.1))
    k.scatter(6, 4.0, 6.9, 0.72, lambda x, y, i: pine(k, x, y, s=k.rand(0.8, 1.3), leaf=PINE, snow="snow"), sector=(2.1, 4.2))
    k.scatter(6, 2.0, 6.5, 0.8, lambda x, y, i: k.blob(k.rand(0.3, 0.5), "snow", detail=1, rough=0.25, squash=(1.2, 1.2, 0.55),
                                                        x=x, y=y, z=0.05, shade=(0.88, 1.04)))
    k.scatter(4, 2.0, 6.5, 0.8, lambda x, y, i: rock(k, x, y, s=k.rand(0.5, 0.8), color=ROCK_LIGHT))
    for a in (0.5, 1.5, 2.4, 3.3, 4.2, 5.0):
        x, y = k.point(a, k.rand(1.06, 1.16))
        k.blob(k.rand(0.45, 0.8), "ice", detail=1, rough=0.3, squash=(1.2, 1, 0.5), x=x, y=y, z=0.02, ground=False, top="snow")
