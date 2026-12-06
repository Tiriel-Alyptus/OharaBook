"""Whole Cake Island : un château-gâteau à étages nappé de crème, au milieu d'un pays de biscuit, de sucettes et de meringues."""

import math

from lib import TAU, Piece, lathe_piece, loft_piece, tube_piece
from motifs import house, rock

CREAM = "#fff4e2"
PINK = "#f48fb1"
PINK_LIGHT = "#fbc4d6"
ROSE = "#e8527a"
RED = "#e0364a"
CHOCO = "#6b3d24"
CHOCO_LIGHT = "#8f5633"
SPONGE = "#f7d38e"
BISCUIT = "#dba45f"
JUICE = "#ffa23a"
MINT = "#7ad6c0"
LILAC = "#c59bf0"
LEMON = "#ffd766"

COVE = 0.5


def icing_piece(r, depth, n=12, t=0.14):
    """Nappage : une calotte posée sur un étage, d'où pendent des coulures inégales."""
    seg = n * 2
    piece = lathe_piece([(r * 1.05, -depth), (r * 1.07, 0.0), (r * 0.97, t), (0, t + 0.04)], seg)
    lengths = (0.22, 1.0, 0.38, 0.8, 0.2, 0.62)
    for i in range(seg):
        piece.verts[i].z = -depth * lengths[(i // 2) % len(lengths)]
    return piece


def swirl(k, r, h, color, seg=8, **at):
    """Crème fouettée ou meringue : un cône à bourrelets."""
    profile = [(r, 0), (r * 1.04, h * 0.14), (r * 0.72, h * 0.3), (r * 0.78, h * 0.42), (r * 0.48, h * 0.58), (r * 0.52, h * 0.68),
               (r * 0.2, h * 0.88), (0, h)]
    k.lathe(profile, color, seg=seg, **at)


def striped_tube(k, path, r, colors, seg=5):
    """Tube rayé : un tronçon par couleur, raccordés en onglet."""
    piece = tube_piece(path, r, seg, cap=False)
    for i in range(len(path) - 1):
        verts = piece.verts[i * seg:(i + 2) * seg]
        faces = [(j, seg + j, seg + (j + 1) % seg, (j + 1) % seg) for j in range(seg)]
        faces += [tuple(range(seg)), tuple(reversed(range(seg, 2 * seg)))]
        k.add(Piece(verts, faces), colors[i % len(colors)], ground=False, shade=(0.95, 1.05))


def candle(k, x, y, z, h=0.8, color=PINK_LIGHT, r=0.085):
    k.cyl(r, r, h, color, seg=6, x=x, y=y, z=z)
    k.cone(r * 0.8, 0.22, "#ffd98a", seg=5, x=x, y=y, z=z + h + 0.03, bucket="glow")


def strawberry(k, r, x=0.0, y=0.0, z=0.0, rx=0.0, ry=0.0):
    with k.at(x, y, z, rx=rx, ry=ry):
        k.lathe([(0, 0), (r * 0.5, r * 0.3), (r * 0.88, r * 0.9), (r, r * 1.45), (r * 0.78, r * 1.85), (0, r * 2.0)], RED, seg=8,
                top="#f25a6c")
        k.cone(r * 0.8, r * 0.3, "leaf", seg=5, z=r * 1.84)
        k.cyl(0.04, 0.05, r * 0.4, "leafDark", seg=4, z=r * 2.0)


def chateau(k, x, y, s=1.0):
    """Le château-gâteau : quatre étages ronds, nappés, piqués de rosettes et de bougies, une fraise au sommet."""
    tiers = [(2.5, 1.6, PINK, CREAM, 0.85), (1.85, 1.35, SPONGE, CHOCO, 0.75), (1.28, 1.2, ROSE, CREAM, 0.7), (0.8, 0.95, CREAM, PINK, 0.55)]
    with k.at(x, y, s=s):
        k.cyl(2.75, 2.85, 0.5, BISCUIT, seg=24, z=-0.3)
        z = 0.15
        for i, (r, h, color, icing, depth) in enumerate(tiers):
            k.cyl(r, r, h, color, seg=24, z=z, shade=(0.86, 1.04))
            k.add(icing_piece(r, depth, n=12 - 2 * i), icing, z=z + h, shade=(0.9, 1.06))
            z += h
            if i + 1 < len(tiers):
                # Sur le rebord : rosettes de crème et bougies, en alternance.
                ledge = (r + tiers[i + 1][0]) / 2 + 0.05
                n = 14 - 3 * i
                for j in range(n):
                    a = (j + 0.5) / n * TAU
                    px, py = math.sin(a) * ledge, -math.cos(a) * ledge
                    if j % 3 == 1:
                        candle(k, px, py, z + 0.1, h=0.75 - 0.08 * i, color=(PINK_LIGHT, MINT, LEMON, LILAC)[(j // 3 + i) % 4])
                    else:
                        swirl(k, 0.2, 0.3, PINK_LIGHT if icing == CREAM else CREAM, seg=6, x=px, y=py, z=z + 0.12)
        # Au sommet : la fraise, entourée de bougies.
        strawberry(k, 0.46, z=z + 0.1, rx=-0.12)
        for a in (0.9, 2.6, 3.7, 5.4):
            candle(k, math.sin(a) * 0.58, -math.cos(a) * 0.58, z + 0.1, h=0.6, color=(LEMON, MINT)[int(a) % 2])
        # Porte en chocolat et fenêtres.
        k.box(0.78, 0.2, 1.0, BISCUIT, y=-2.47, z=0.1)
        k.box(0.54, 0.24, 0.8, CHOCO, y=-2.48, z=0.1)
        for a in (-0.75, -0.4, 0.4, 0.75):
            k.box(0.24, 0.1, 0.34, "window", x=math.sin(a) * 2.5, y=-math.cos(a) * 2.5, z=0.42, rz=a, bucket="glow")
        for a in (-0.5, 0.0, 0.5):
            k.box(0.2, 0.1, 0.3, "window", x=math.sin(a) * 1.85, y=-math.cos(a) * 1.85, z=1.95, rz=a, bucket="glow")
        # Deux tourelles en gâteau roulé, coiffées de crème et d'une cerise.
        for sx, hh in ((-1, 2.3), (1, 1.9)):
            with k.at(sx * 2.95, -0.75):
                k.cyl(0.58, 0.62, hh + 0.3, SPONGE, seg=10, z=-0.3)
                k.cyl(0.64, 0.64, 0.2, ROSE, seg=10, z=hh * 0.45)
                k.add(icing_piece(0.6, 0.4, n=5), CHOCO if sx < 0 else PINK, z=hh, shade=(0.9, 1.06))
                swirl(k, 0.55, 0.8, CREAM, z=hh + 0.1)
                k.ball(0.17, RED, detail=1, z=hh + 0.92)
                k.box(0.2, 0.08, 0.28, "window", y=-0.6, z=hh * 0.68, bucket="glow")


def lollipop(k, x, y, s=1.0, c1=PINK, c2=CREAM, rz=0.0):
    """Sucette géante : un disque en spirale tourné vers le lecteur."""
    with k.at(x, y, s=s, rz=rz):
        k.cyl(0.05, 0.06, 1.35, CREAM, seg=5, z=-0.15)
        k.cyl(0.52, 0.52, 0.16, c1, seg=10, y=0.08, z=1.6, rx=math.pi / 2, shade=(0.92, 1.06))
        k.cyl(0.32, 0.32, 0.22, c2, seg=8, y=0.11, z=1.6, rx=math.pi / 2, shade=(0.96, 1.04))
        k.cyl(0.13, 0.13, 0.28, c1, seg=6, y=0.14, z=1.6, rx=math.pi / 2, shade=(1, 1))


def cane(k, x, y, s=1.0, rz=0.0, color=RED):
    """Sucre d'orge : une canne rayée."""
    with k.at(x, y, s=s, rz=rz):
        pts = [(0, 0, -0.15), (0, 0, 0.3), (0, 0, 0.65), (0, 0, 1.0), (0, 0, 1.3)]
        pts += [(0.32 - 0.32 * math.cos(a), 0, 1.3 + 0.32 * math.sin(a)) for a in (0.7, 1.4, 2.1, 2.8)]
        pts.append((0.64, 0, 1.12))
        striped_tube(k, pts, 0.1, (CREAM, color))


def cookie_house(k, x, y, rz=0.0, s=1.0, roof=CHOCO, dot=RED):
    """Maison en biscuit : toit de chocolat, faîtage de sucre glace, bonbon au pignon."""
    house(k, x, y, rz=rz, s=s, roof=roof, wall="#eabf82", chimney=False, base=BISCUIT)
    with k.at(x, y, rz=rz, s=s):
        k.box(1.6, 0.2, 0.1, CREAM, z=1.36, shade=(1, 1.05))
        for sy in (-1, 1):
            k.box(1.6, 0.14, 0.08, CREAM, y=sy * 0.62, z=0.72, shade=(1, 1.05))
        k.ball(0.11, dot, detail=1, x=-0.66, y=0.0, z=1.42)
        k.ball(0.11, dot, detail=1, x=0.66, y=0.0, z=1.42)


def donut(k, x, y, s=1.0, glaze=PINK, rz=0.0, tilt=0.0):
    with k.at(x, y, s=s, rz=rz, rx=tilt):
        k.torus(0.5, 0.22, BISCUIT, seg=10, tube_seg=5, z=0.2)
        k.torus(0.5, 0.2, glaze, seg=10, tube_seg=5, z=0.29, shade=(0.95, 1.05))


def macaron(k, x, y, s=1.0, color=MINT):
    with k.at(x, y, s=s):
        k.lathe([(0.42, 0), (0.55, 0.06), (0.55, 0.2), (0.4, 0.26)], color, seg=9, z=-0.02)
        k.cyl(0.5, 0.5, 0.12, CREAM, seg=9, z=0.24)
        k.lathe([(0.5, 0), (0.55, 0.06), (0.5, 0.22), (0.3, 0.3), (0, 0.32)], color, seg=9, z=0.36)


def stream(k, points, width, color, lift=0.07, step=0.4):
    """Ruisseau : un ruban qui suit le relief, du château jusqu'à la mer (plage comprise)."""
    samples = []
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        n = max(1, round(math.hypot(x1 - x0, y1 - y0) / step))
        samples += [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) for i in range(n)]
    samples.append(points[-1])
    sections = []
    for i, (x, y) in enumerate(samples):
        ax, ay = samples[max(i - 1, 0)]
        bx, by = samples[min(i + 1, len(samples) - 1)]
        d = math.hypot(bx - ax, by - ay)
        nx, ny = -(by - ay) / d * width / 2, (bx - ax) / d * width / 2
        left, right = (x + nx, y + ny), (x - nx, y - ny)
        zl, zr = k.height(*left) + lift, k.height(*right) + lift
        z = max(zl, zr, k.height(x, y) + lift)
        sections.append([(*left, z), (*right, z), (*right, z - 0.45), (*left, z - 0.45)])
    k.add(loft_piece(sections), color, ground=False, shade=(1, 1), jitter=0.02)


def build(k):
    k.ground(6.8, 1.0, "#fbe7c9", shore="#fff2da", cliff=BISCUIT, strata="#b9773d", coves=[(COVE, 0.42)], patch="#f9bfd2",
             hills=[(0.0, 1.2, 0.35, 3.6), (-4.2, 2.8, 0.5, 1.6)], rough=0.06, amp=(0.06, 0.04, 0.03), phase=(0.9, 2.6, 4.0))

    # Le château-gâteau, au centre.
    chateau(k, 0.0, 1.3, s=1.12)
    k.reserve(0.0, 1.3, 3.5)
    k.reserve(-3.3, 0.45, 1.0)
    k.reserve(3.3, 0.45, 1.0)

    # Le ruisseau de jus, de la porte du château à la crique, et son pont en gaufrette.
    cx, cy = k.point(COVE, 1.03)
    bed = [(0.1, -1.6), (0.5, -2.6), (1.35, -3.5), (2.1, -4.4), k.point(COVE, 0.8), (cx, cy)]
    stream(k, bed, 0.62, JUICE)
    for (x0, y0), (x1, y1) in zip(bed, bed[1:]):
        for i in range(3):
            k.reserve(x0 + (x1 - x0) * i / 3, y0 + (y1 - y0) * i / 3, 0.3)
    with k.at(1.0, -3.1, rz=-0.75):
        k.box(0.6, 1.15, 0.12, CHOCO_LIGHT, z=0.16)
        for sx in (-1, 1):
            k.box(0.08, 1.15, 0.16, CREAM, x=sx * 0.3, z=0.24)

    # Meringues géantes, au fond.
    for x, y, r, h in ((-4.1, 2.7, 1.35, 2.0), (4.4, 2.6, 1.15, 1.6), (-2.6, 4.6, 0.95, 1.3), (2.6, 4.8, 0.8, 1.0)):
        swirl(k, r, h, "#f3e3d3", seg=9, x=x, y=y, z=-0.1, top="#ffffff")
        k.reserve(x, y, r + 0.2)

    # Le village de biscuit.
    for x, y, rz, s, roof, dot in ((-2.3, -2.3, 0.25, 1.0, CHOCO, RED), (-4.0, -0.7, 0.5, 0.9, CHOCO_LIGHT, MINT),
                                   (-0.8, -4.3, 0.1, 0.9, CHOCO, LEMON), (3.4, -2.0, -0.35, 1.0, CHOCO, PINK),
                                   (4.9, 0.3, -0.5, 0.88, CHOCO_LIGHT, RED)):
        cookie_house(k, x, y, rz=rz, s=s, roof=roof, dot=dot)
        k.reserve(x, y, 0.8)

    # Gourmandises posées dans le paysage.
    donut(k, -3.8, -3.1, s=1.25, glaze=PINK, rz=0.4)
    macaron(k, 3.1, -4.0, s=1.15, color=MINT)
    macaron(k, -5.4, 1.1, s=0.9, color=LILAC)
    strawberry(k, 0.5, x=-2.2, y=-4.9, z=0.38, rx=1.15, ry=0.5)
    for x, y, r in ((-3.8, -3.1, 0.8), (3.1, -4.0, 0.6), (-5.4, 1.1, 0.5), (-2.2, -4.9, 0.8)):
        k.reserve(x, y, r)

    # Sucettes et sucres d'orge : les arbres du pays, plantés là où ils ne cachent ni le château ni le village.
    for x, y, s, c1, c2 in ((-3.3, -4.6, 1.3, PINK, CREAM), (0.7, -4.9, 1.25, MINT, CREAM), (4.5, -1.5, 1.2, RED, CREAM),
                            (-5.0, -0.1, 1.1, LEMON, ROSE), (5.4, 1.7, 1.1, LILAC, CREAM), (-3.4, -1.5, 1.2, RED, CREAM),
                            (-1.6, -3.4, 1.0, LILAC, CREAM)):
        lollipop(k, x, y, s=s, c1=c1, c2=c2, rz=k.rand(-0.35, 0.35))
        k.reserve(x, y, 0.45)
    for x, y, s, rz, color in ((-3.1, 0.2, 1.5, 0.2, RED), (2.1, -2.3, 1.3, 2.9, RED), (4.7, -3.1, 1.3, 0.3, "#3fb7a5"),
                               (-4.7, -1.9, 1.25, -0.2, RED), (-1.3, -5.5, 1.15, 0.4, "#3fb7a5"), (3.6, 1.2, 1.4, 2.8, RED)):
        cane(k, x, y, s=s, rz=rz, color=color)
        k.reserve(x, y, 0.4)
    swatches = ((PINK, CREAM), (MINT, CREAM), (LEMON, ROSE))
    k.scatter(3, 3.6, 6.3, 1.2, lambda x, y, i: lollipop(k, x, y, s=k.rand(1.0, 1.3), c1=swatches[i][0], c2=swatches[i][1],
                                                        rz=k.rand(-0.4, 0.4)), sector=(1.4, 4.9))

    # Boules de gomme, jusque sur la plage.
    drops = (RED, MINT, LEMON, LILAC, PINK)
    k.scatter(10, 2.6, 6.3, 0.7, lambda x, y, i: k.dome(k.rand(0.2, 0.34), drops[i % 5], seg=7, rings=2, squash=1.15, x=x, y=y, z=-0.02))
    for i, (a, part) in enumerate(((COVE - 0.2, 0.82), (COVE + 0.24, 0.8), (COVE + 0.12, 0.9), (COVE - 0.3, 0.92))):
        x, y = k.point(a, part)
        k.dome(0.24 + 0.05 * i, drops[(i + 2) % 5], seg=7, rings=2, squash=1.15, x=x, y=y, z=-0.03)

    # Éclats de biscuit au pied de la falaise.
    for a in (1.6, 2.4, 3.3, 4.2, 5.1, 5.8):
        x, y = k.point(a, 1.06)
        rock(k, x, y, s=k.rand(0.9, 1.4), color=BISCUIT, ground=False, z=-0.1)
