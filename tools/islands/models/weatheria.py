"""Weatheria : un radeau de nuages portant un petit disque de terre, son village de maisons rondes à chapeaux pointus, la tour au grand globe météo, des ballons-sondes rayés et un arc-en-ciel."""

import math

from lib import TAU, Piece, lathe_piece, loft_piece, mix
from motifs import bush, flowers, tree

CLOUD = "#f6faff"
CLOUD_LOW = "#bcd6f5"
STONE = "#efe8d8"
STONE_DARK = "#cdbfa6"
HULL = "#c99a6b"
WALL = "#fbf4e6"
ROPE = "#ead9b0"
GOLD = "#f6c453"
RAINBOW = ("#ee4f66", "#f8963c", "#f9d94a", "#62cc6c", "#46a6ec", "#9a70e2")

# Le disque de terre : centre, rayon, altitude du dessus.
LX, LY, LR, LZ = 0.0, 0.2, 3.5, 2.0
# Le pied de la tour météo.
TX, TY = 0.0, 0.7

CAMERA = {"zoom": 1.08}


def gloss(color, t=0.3):
    return mix(color, "#ffffff", t)


def puff(k, x, y, z, r, flat=0.55, color=CLOUD, low=CLOUD_LOW, detail=2):
    """Une masse de nuage : boule aplatie, ombrée de bleu par-dessous."""
    k.blob(r, low, detail=detail, rough=0.16, squash=(1.15, 1.15, flat), x=x, y=y, z=z, ground=False, top=color,
           shade=(0.92, 1.04), rz=k.rand(0, TAU))


def plate(points, t):
    """Plaque verticale : polygone (x, z) épaissi de t le long de y."""
    n = len(points)
    verts = [(x, -t / 2, z) for x, z in points] + [(x, t / 2, z) for x, z in points]
    faces = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, n + i, n + j, j))
    return Piece(verts, faces)


def cloud_raft(k):
    """Le radeau : un coussin central, une couronne de gros nuages, une frange plus basse."""
    k.lathe([(3.9, 0.3), (5.0, 0.7), (4.9, 1.2), (4.0, 1.5), (0, 1.55)], CLOUD_LOW, seg=14, top=CLOUD, ground=False,
            shade=(0.92, 1.04))
    n = 10
    for i in range(n):
        a = i / n * TAU + 0.3
        puff(k, math.sin(a) * 4.75, 0.1 - math.cos(a) * 4.5, 1.15 + k.rand(-0.05, 0.1), k.rand(1.2, 1.45))
    n = 8
    for i in range(n):
        a = (i + 0.5) / n * TAU
        puff(k, math.sin(a) * 5.6, -math.cos(a) * 5.3, 0.85, k.rand(0.65, 0.85), detail=1)


def land(k):
    """Le disque de terre, fait de main d'homme : une coque de bois, une margelle de pierre, une pelouse bien plate."""
    with k.at(LX, LY, ground=False):
        k.lathe([(1.8, 0.6), (3.1, 1.2), (LR, 1.65), (LR, LZ - 0.04)], HULL, seg=20, top="#e2bd8c")
        k.lathe([(LR + 0.1, LZ - 0.2), (LR + 0.1, LZ + 0.06), (LR - 0.22, LZ + 0.06), (LR - 0.22, LZ - 0.2)], STONE, seg=20,
                shade=(0.9, 1.05))
        k.lathe([(LR - 0.2, LZ - 0.3), (LR - 0.2, LZ), (0, LZ + 0.02)], "#8fd68a", seg=20, shade=(0.96, 1.04))


def weather_tower(k, x, y):
    """La tour météo : fût blanc, galerie, grand globe de verre cerclé d'or, coupelles à vent et girouette."""
    h = 4.0
    with k.at(x, y, LZ, ground=False):
        k.cyl(1.75, 1.8, 0.1, STONE, seg=14)
        k.cyl(1.22, 1.3, 0.34, STONE_DARK, seg=10)
        k.lathe([(1.02, 0.3), (0.8, 1.7), (0.62, h - 0.3), (0.74, h)], WALL, seg=10, shade=(0.84, 1.06))
        # Auvent à mi-hauteur, bandeaux, porte et fenêtres.
        k.lathe([(1.3, 1.55), (1.32, 1.62), (0.78, 2.15)], "#5f86de", seg=10, top="#8fb2f2")
        k.cyl(0.67, 0.69, 0.14, "#f08fb4", seg=10, z=3.2)
        k.box(0.42, 0.1, 0.62, "#7a5234", y=-0.97, z=0.3)
        k.box(0.26, 0.1, 0.34, "window", y=-0.72, z=2.55, bucket="glow")
        k.box(0.22, 0.1, 0.28, "window", y=-0.64, z=3.55, bucket="glow")
        # Galerie.
        k.lathe([(0.7, h - 0.12), (1.12, h), (1.12, h + 0.12), (0.7, h + 0.12)], "#b98556", seg=10)
        k.torus(1.06, 0.045, GOLD, seg=10, tube_seg=4, z=h + 0.46)
        for i in range(10):
            a = i / 10 * TAU
            k.box(0.06, 0.06, 0.36, GOLD, x=math.cos(a) * 1.06, y=math.sin(a) * 1.06, z=h + 0.1)
        # Berceau et globe : un petit nuage et un soleil sous verre.
        gz, gr = h + 1.55, 1.18
        k.lathe([(0.5, h + 0.1), (0.3, h + 0.3), (0.42, h + 0.5), (0.0, h + 0.56)], GOLD, seg=8)
        az = gz + gr + 0.6
        vz = az + 0.7
        k.cyl(0.05, 0.06, vz - h - 0.2, "#8a6a3a", seg=5, z=h + 0.3)
        k.blob(0.5, CLOUD_LOW, detail=1, rough=0.2, squash=(1.25, 1.1, 0.7), x=-0.2, z=gz - 0.25, top=CLOUD)
        k.ball(0.3, "#ffd34a", detail=1, x=0.42, y=-0.1, z=gz + 0.3, bucket="glow")
        k.ball(gr, "#bfe9ff", detail=2, z=gz, bucket="glass")
        k.torus(gr + 0.16, 0.085, GOLD, seg=18, tube_seg=4, z=gz, rx=0.12, shade=(0.9, 1.08))
        k.torus(gr + 0.34, 0.085, "#f29a3a", seg=18, tube_seg=4, z=gz, rx=math.pi / 2 - 0.25, rz=0.55, shade=(0.9, 1.08))
        # Coupelles à vent.
        k.cyl(0.12, 0.12, 0.16, GOLD, seg=6, z=az - 0.08)
        for i in range(3):
            with k.at(0, 0, az, rz=i / 3 * TAU + math.pi / 2 + 0.3):
                k.tube([(0, 0, 0), (1.15, 0, 0)], 0.055, "#8a6a3a", seg=4)
                k.dome(0.33, "#e8394f", seg=7, rings=2, x=1.15, y=0.12, rx=math.pi / 2, shade=(0.9, 1.1))
        # Girouette : flèche, empennage, boule dorée.
        with k.at(0, 0, vz, rz=0.35):
            k.box(2.5, 0.09, 0.09, "#6b7385", x=-0.05, z=-0.045)
            k.cone(0.3, 0.7, "#ee4f66", seg=6, x=1.15, ry=math.pi / 2)
            k.add(plate([(-1.75, 0.5), (-0.95, 0.12), (-0.95, -0.12), (-1.75, -0.5), (-1.45, 0.0)], 0.09), "#46a6ec")
        k.ball(0.15, GOLD, z=vz + 0.18)
    k.reserve(x, y, 1.9)


def hat_house(k, x, y, r=0.58, wall_h=0.75, hat_h=1.7, roof="#f08fb4", band="#fff3c4", rz=0.0, lean=1.0):
    """Maison ronde à chapeau de sorcier : large bord, cône haut, pointe qui retombe."""
    with k.at(x, y, LZ, rz=rz, ground=False):
        k.cyl(r * 0.92, r, wall_h + 0.2, WALL, seg=8, z=-0.2, rz=math.pi / 8)
        k.lathe([(r * 1.5, wall_h - 0.12), (r * 1.55, wall_h - 0.04), (r * 0.92, wall_h + 0.22), (r * 0.5, wall_h + hat_h * 0.55),
                 (r * 0.24, wall_h + hat_h * 0.86)], roof, seg=8, top=gloss(roof), shade=(0.82, 1.08))
        k.tube([(0, 0, wall_h + hat_h * 0.8), (0.04 * lean, 0, wall_h + hat_h * 0.95), (0.22 * lean, 0, wall_h + hat_h * 1.06),
                (0.44 * lean, 0, wall_h + hat_h * 1.0)], [r * 0.26, r * 0.19, r * 0.12, 0.0], gloss(roof), seg=5)
        k.torus(r * 0.98, 0.07, band, seg=8, tube_seg=4, z=wall_h + 0.2)
        k.box(0.24, 0.08, 0.42, "#7a5234", y=-r * 0.9)
        k.ball(0.11, "window", x=r * 0.62, y=-r * 0.66, z=wall_h * 0.5, bucket="glow")
    k.reserve(x, y, r * 1.5 + 0.1)


def balloon(k, x, y, z, r, c1, c2, anchor, bands=6):
    """Ballon-sonde rayé, en goutte, sa nacelle d'instruments, et le filin qui le retient à son piquet."""
    with k.at(x, y, z, ground=False):
        for i in range(bands):
            ring = []
            for t in (i / bands, (i + 1) / bands):
                th = t * math.pi
                zz = -math.cos(th) * r
                ring.append((r * math.sin(th), zz * (1.3 if zz < 0 else 1.0)))
            dark = 0.22 * (1 - i / (bands - 1))
            k.add(lathe_piece(ring, 8), mix(c1 if i % 2 == 0 else c2, "#1d3a52", dark), shade=(1, 1), jitter=0.0)
        k.cone(0.16, 0.26, c1, seg=6, z=-1.3 * r - 0.22)
        k.box(0.26, 0.26, 0.22, "#8a6a3a", z=-1.3 * r - 0.75)
        k.tube([(0, 0, -1.3 * r - 0.1), (0, 0, -1.3 * r - 0.6)], 0.03, ROPE, seg=4)
    ax, ay, az = anchor
    bz = z - 1.3 * r - 0.72
    mid = ((x + ax) / 2 + (ax - x) * 0.12, (y + ay) / 2 + (ay - y) * 0.12, (bz + az) / 2 - 0.35)
    k.tube([(x, y, bz), mid, (ax, ay, az + 0.5)], 0.035, ROPE, seg=4)
    k.cyl(0.07, 0.09, 0.9, "#8a6a3a", seg=5, x=ax, y=ay, z=az - 0.3, ground=False)
    k.ball(0.11, GOLD, x=ax, y=ay, z=az + 0.52, ground=False)


def rainbow(k, cx, cy, cz, r_out, width=0.2, depth=0.36, steps=16):
    """Arc-en-ciel : six bandes pleines, de nuage à nuage."""
    for i, c in enumerate(RAINBOW):
        r1 = r_out - i * width
        r0 = r1 - width
        sections = []
        for s in range(steps + 1):
            a = -0.14 + (math.pi + 0.28) * s / steps
            ca, sa = math.cos(a), math.sin(a)
            sections.append([(cx + ca * r0, cy - depth / 2, cz + sa * r0), (cx + ca * r1, cy - depth / 2, cz + sa * r1),
                             (cx + ca * r1, cy + depth / 2, cz + sa * r1), (cx + ca * r0, cy + depth / 2, cz + sa * r0)])
        k.add(loft_piece(sections), c, ground=False, shade=(0.9, 1.06), jitter=0.0)


def rain_garden(k, x, y):
    """Le potager et son petit nuage de pluie apprivoisé, tenu en laisse."""
    with k.at(x, y, LZ, ground=False):
        k.cyl(0.86, 0.9, 0.12, STONE_DARK, seg=10)
        k.cyl(0.74, 0.74, 0.06, "#a06f45", seg=10, z=0.1)
        for i in range(3):
            for j in range(3):
                gx, gy = (i - 1) * 0.42, (j - 1) * 0.42
                c = ("#4fa863", "#7ccf5a", "#f08fb4")[(i + j) % 3]
                k.ball(0.13, c, x=gx, y=gy, z=0.24, shade=(0.9, 1.1))
        # Le nuage, gris-bleu, et ses gouttes.
        cz = 1.95
        for dx, dy, r in ((0.0, 0.0, 0.62), (-0.5, 0.05, 0.42), (0.48, -0.05, 0.45), (0.1, 0.25, 0.4)):
            k.blob(r, "#6f86b3", detail=2 if r > 0.5 else 1, rough=0.16, squash=(1.15, 1.0, 0.68), x=dx, y=dy, z=cz, top="#b9c8e6",
                   shade=(0.9, 1.04))
        for i, (dx, dy, dz) in enumerate(((-0.45, -0.1, 1.1), (-0.15, 0.2, 0.75), (0.1, -0.25, 1.2), (0.35, 0.1, 0.9),
                                          (0.55, -0.15, 0.6), (-0.3, -0.3, 0.55), (0.0, 0.05, 0.5))):
            k.lathe([(0.0, 0.0), (0.07, 0.09), (0.0, 0.36)], "#49b4f5", seg=4, x=dx, y=dy, z=dz, shade=(1, 1.1))
        # La laisse et son piquet.
        k.cyl(0.05, 0.06, 0.7, "#8a6a3a", seg=5, x=-1.0, y=-0.25, z=-0.1)
        k.tube([(-1.0, -0.25, 0.58), (-0.85, -0.1, 1.2), (-0.5, 0.0, 1.75)], 0.03, ROPE, seg=4)
    k.reserve(x, y, 1.1)


def knot_line(k, posts):
    """Les cordes à nœuds de vent : une corde tendue de piquet en piquet, trois nœuds par travée."""
    for x, y in posts:
        k.cyl(0.06, 0.08, 1.0, "#8a6a3a", seg=5, x=x, y=y, z=LZ - 0.15, ground=False)
        k.ball(0.1, "#f08fb4", x=x, y=y, z=LZ + 0.86, ground=False)
        k.reserve(x, y, 0.3)
    for (x0, y0), (x1, y1) in zip(posts, posts[1:]):
        pts = []
        for i in range(5):
            t = i / 4
            sag = 0.3 * (1 - (2 * t - 1) ** 2)
            pts.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, LZ + 0.72 - sag))
        k.tube(pts, 0.04, ROPE, seg=4)
        for px, py, pz in pts[1:4]:
            k.ball(0.1, "#d99a4e", x=px, y=py, z=pz, ground=False)


def windsock(k, x, y, rz=0.0):
    """Manche à air rayée, en haut de son mât."""
    with k.at(x, y, LZ, rz=rz, ground=False):
        k.cyl(0.05, 0.07, 2.3, "#8a6a3a", seg=5, z=-0.15)
        k.torus(0.2, 0.035, "#6b7385", seg=8, tube_seg=4, x=0.08, z=2.05, ry=math.pi / 2)
        for i in range(4):
            x0, x1 = 0.08 + i * 0.3, 0.08 + (i + 1) * 0.3
            z0, z1 = 2.05 - 0.02 * i * i, 2.05 - 0.02 * (i + 1) ** 2
            k.tube([(x0, 0, z0), (x1, 0, z1)], [0.2 - 0.035 * i, 0.2 - 0.035 * (i + 1)], "#f8963c" if i % 2 == 0 else WALL, seg=6,
                   shade=(0.95, 1.05))
    k.reserve(x, y, 0.3)


def sow(k, n, gap, fn, r_min=0.0, r_max=0.86):
    """Semis sur le disque de terre (le semis de l'atelier ne connaît que l'emprise)."""
    placed = 0
    for _ in range(n * 40):
        if placed >= n:
            break
        a, t = k.rand(0, TAU), math.sqrt(k.rand(r_min * r_min, r_max * r_max))
        x, y = LX + math.cos(a) * LR * t, LY + math.sin(a) * LR * t
        if not k.free(x, y, gap / 2):
            continue
        k.reserve(x, y, gap / 2)
        with k.at(x, y, LZ, ground=False):
            fn(placed)
        placed += 1


def build(k):
    k.footprint(6.5)
    cloud_raft(k)
    land(k)

    # L'arc-en-ciel, au fond, de nuage à nuage.
    ry = 2.5
    rainbow(k, 0.0, ry, 0.8, 4.7)
    for sx in (-1, 1):
        puff(k, sx * 4.1, ry - 0.1, 1.2, 1.05, flat=0.6)
        puff(k, sx * 4.5, ry + 0.5, 1.0, 0.8, flat=0.6, detail=1)

    # La tour météo, repère de l'île.
    weather_tower(k, TX, TY)

    # Le village : maisons rondes à chapeaux pointus, en couronne autour de la tour.
    hat_house(k, -2.25, 0.9, r=0.66, wall_h=0.9, hat_h=2.0, roof="#a98be8", band="#f9d94a", rz=0.3, lean=-1.0)
    hat_house(k, 2.3, 1.0, r=0.62, wall_h=0.85, hat_h=1.9, roof="#f08fb4", rz=-0.3)
    hat_house(k, -2.3, -1.0, r=0.56, wall_h=0.72, hat_h=1.6, roof="#6fd3bd", band="#f08fb4", rz=0.5)
    hat_house(k, -0.75, -2.0, r=0.5, wall_h=0.62, hat_h=1.35, roof="#f9cf5a", band="#ee4f66", rz=0.15, lean=-1.0)
    hat_house(k, 2.85, -0.55, r=0.46, wall_h=0.6, hat_h=1.3, roof="#7fb8f2", band="#fff3c4", rz=-0.5)

    # Le potager sous son nuage de pluie, la manche à air, les cordes à nœuds.
    rain_garden(k, 1.35, -1.75)
    windsock(k, 2.45, -2.0, rz=0.3)
    knot_line(k, [(-2.2, -2.3), (-1.2, -2.95), (0.0, -3.15)])

    # Les ballons-sondes, retenus par leurs filins.
    balloon(k, -4.5, -1.0, 6.3, 0.85, "#ee4f66", "#fbf4e6", (-3.9, -2.2, 1.75))
    balloon(k, 4.5, -0.3, 7.4, 0.9, "#f8963c", "#fff3c4", (3.2, -0.2, LZ))
    balloon(k, -3.4, 3.4, 8.4, 0.8, "#46a6ec", "#fbf4e6", (-2.8, 3.8, 1.6))
    balloon(k, 3.0, 4.1, 6.5, 0.75, "#2fb8a8", "#f9d94a", (2.5, 4.2, 1.5))
    balloon(k, 4.6, -3.2, 4.4, 0.6, "#f08fb4", "#fbf4e6", (4.0, -2.9, 1.7))

    # Arbres ronds, buissons et fleurs.
    sow(k, 7, 1.0, lambda i: tree(k, 0, 0, s=k.rand(0.7, 0.95), leaf=("#5fbf6f", "#7ccf5a", "#4fa863")[i % 3], top="#b9e88a"))
    sow(k, 8, 0.6, lambda i: bush(k, 0, 0, s=k.rand(0.7, 1.0), leaf="#5fbf6f"))
    sow(k, 5, 0.7, lambda i: flowers(k, 0, 0, r=0.35, n=5))
