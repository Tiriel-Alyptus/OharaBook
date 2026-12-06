"""Royaume de Sorbet : une église blanche seule sur sa colline, le sentier qui y monte, un village pauvre et ses potagers, le petit château du roi et un port de pêche."""

import math

from lib import TAU, Piece, loft_piece, smoothstep
from motifs import boat, chevron_piece, crates, dock, fence, flag, flowers, house, rampart, rock, tower, tree, well

COVE = 1.0  # le port, devant à droite
CAMERA = {"zoom": 1.06}

WHITE = "#fbf6e8"
TRIM = "#d8cfba"
SLATE = "#4d6c96"
SLATE_DARK = "#39527a"
TERRA = "#cc643c"
TERRA_PALE = "#dd8a55"
CREAM = "#f2e3bf"
STONE = "#bcb29d"
STONE_DARK = "#8f8776"
OCHRE = "#dcb048"
EARTH = "#8e6645"
SHADOW = "#3a3f4d"
ROYAL = "#b24a32"
CYPRESS = "#2b6b49"

HILL = (0.9, 2.6)  # centre de la colline de l'église
HILL_H = 2.3


def world(x, y, rz, lx, ly):
    """Point d'un repère tourné de rz, ramené dans le repère de l'île."""
    c, s = math.cos(rz), math.sin(rz)
    return x + lx * c - ly * s, y + lx * s + ly * c


# --- La colline --------------------------------------------------------------------------


def hill_radii(phi):
    """Rayons du replat et du pied de la colline dans la direction phi : pente douce devant, raide ailleurs."""
    c, s = math.cos(phi), math.sin(phi)
    p = 1.0 / math.hypot(c / 2.9, s / 1.65)
    return p, p + 1.4 + 1.3 * max(0.0, -s) ** 1.5 - 0.3 * max(0.0, s) + 0.12 * math.sin(3 * phi + 0.8)


def hill_u(x, y):
    """0 sur le replat, 1 au pied de la colline et au-delà."""
    dx, dy = x - HILL[0], y - HILL[1]
    p, q = hill_radii(math.atan2(dy, dx))
    return min(1.0, max(0.0, (math.hypot(dx, dy) - p) / (q - p)))


def relief(k, x, y):
    """Altitude du sol, colline comprise (`k.height` ne connaît que le socle)."""
    u = hill_u(x, y)
    z0 = k.height(*HILL)
    return z0 + (k.height(x, y) - z0) * u + HILL_H * (1 - smoothstep(0, 1, u))


def hill(k, n=30):
    """La colline : une butte d'herbe au sommet aplani, posée sur le plateau."""
    us = (0.0, 0.14, 0.3, 0.5, 0.7, 0.86, 1.0)
    m = len(us) + 1
    verts, faces = [], []
    for i in range(n):
        phi = i / n * TAU
        p, q = hill_radii(phi)
        for u in us:
            rho = p + (q - p) * u
            x, y = HILL[0] + math.cos(phi) * rho, HILL[1] + math.sin(phi) * rho
            verts.append((x, y, relief(k, x, y) - 0.06 * u))
        verts.append((x, y, k.height(x, y) - 0.6))
    for i in range(n):
        j = (i + 1) % n
        for a in range(m - 1):
            faces.append((i * m + a, i * m + a + 1, j * m + a + 1, j * m + a))
    faces.append(tuple(i * m for i in range(n)))
    faces.append(tuple(reversed([i * m + m - 1 for i in range(n)])))
    k.add(Piece(verts, faces), "grass", ground=False, top="#a0db80", shade=(0.92, 1.06), jitter=0.0)


# --- Sol : sentiers, planches, potagers ---------------------------------------------------


def trail(k, points, width=0.44, color="sandDeep", step=0.3, lift=0.06):
    """Sentier en ruban, lissé, qui épouse le relief (bien plus léger que les plaques de `path`)."""
    pts = [points[0]] + list(points) + [points[-1]]
    dense = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[i + 1], pts[i + 2]
        n = max(2, round(math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step))
        for j in range(n):
            t = j / n
            dense.append(tuple(0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t
                                      + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3) for a in (0, 1)))
    dense.append(points[-1])
    sections = []
    for i, (x, y) in enumerate(dense):
        ax, ay = dense[max(i - 1, 0)]
        bx, by = dense[min(i + 1, len(dense) - 1)]
        d = math.hypot(bx - ax, by - ay) or 1.0
        nx, ny = -(by - ay) / d * width / 2, (bx - ax) / d * width / 2
        zl, zc, zr = relief(k, x + nx, y + ny) + lift, relief(k, x, y) + lift + 0.01, relief(k, x - nx, y - ny) + lift
        sections.append([(x + nx, y + ny, zl), (x, y, zc), (x - nx, y - ny, zr), (x - nx, y - ny, zr - 0.4), (x + nx, y + ny, zl - 0.4)])
        if i % 2 == 0:
            k.reserve(x, y, width * 0.8)
    k.add(loft_piece(sections), color, ground=False, shade=(1, 1), jitter=0.03)


def bed(k, x, y, w, d, rz, color, n=3, lift=0.06):
    """Planche de terre rectangulaire posée sur le relief : potager, champ."""
    sections = []
    for i in range(n + 1):
        top = []
        for j in range(n + 1):
            px, py = world(x, y, rz, (i / n - 0.5) * w, (j / n - 0.5) * d)
            top.append((px, py, relief(k, px, py) + lift))
        sections.append(top + [(top[-1][0], top[-1][1], top[-1][2] - 0.45), (top[0][0], top[0][1], top[0][2] - 0.45)])
    k.add(loft_piece(sections), color, ground=False, shade=(1, 1), jitter=0.03)


def garden(k, x, y, w, d, rz, crops=("#4f9a4a", "#7cc05a", "#e8843a")):
    """Potager clos : terre brune, rangs de légumes, barrière."""
    bed(k, x, y, w, d, rz, EARTH)
    rows = max(2, round(d / 0.42))
    cols = max(3, round(w / 0.4))
    for j in range(rows):
        for i in range(cols):
            px, py = world(x, y, rz, ((i + 0.5) / cols - 0.5) * (w - 0.2), ((j + 0.5) / rows - 0.5) * (d - 0.2))
            k.ball(0.1, crops[j % len(crops)], x=px, y=py, z=0.04, shade=(0.9, 1.12))
    hw, hd = w / 2 + 0.18, d / 2 + 0.18
    fence(k, [world(x, y, rz, sx * hw, sy * hd) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))], closed=True, step=0.62, h=0.28)
    k.reserve(x, y, max(w, d) / 2 + 0.3)


# --- Végétation, maisons -----------------------------------------------------------------


def cypress(k, x, y, s=1.0):
    """Cyprès : fuseau sombre, haut et étroit (posé sur la colline s'il y a lieu)."""
    with k.at(x, y, z=relief(k, x, y), s=s, rz=k.rand(0, TAU), ground=False):
        k.cyl(0.06, 0.08, 0.4, "woodDark", seg=5, z=-0.15)
        k.lathe([(0.1, 0.2), (0.3, 0.62), (0.25, 1.35), (0, 2.15)], CYPRESS, seg=6, top="#45925a")


def oak(k, x, y, s=1.0, leaf="leaf"):
    """Arbre rond, posé sur la colline s'il y a lieu."""
    with k.at(0, 0, z=relief(k, x, y), ground=False):
        tree(k, x, y, s=s, leaf=leaf)


def shrub(k, x, y, s=1.0, leaf="leafDark"):
    """Buisson, posé sur la colline s'il y a lieu."""
    k.blob(0.34 * s, leaf, detail=1, rough=0.3, squash=(1.15, 1.15, 0.7), x=x, y=y, z=relief(k, x, y) + 0.1 * s, ground=False)


def cottage(k, x, y, rz=0.0, s=1.0, roof=TERRA, wall=CREAM, mend=TERRA_PALE, side=1, beams=None):
    """Petite maison au toit rapiécé."""
    house(k, x, y, rz=rz, s=s, roof=roof, wall=wall, beams=beams)
    slope = math.atan2(0.6, 0.655)
    with k.at(x, y, rz=rz, s=s):
        k.box(0.38, 0.3, 0.04, mend, x=side * 0.3, y=-0.36, z=0.8 - 0.07 + 0.09 + 0.6 * 0.45, rx=slope, shade=(1, 1.06))
        k.box(0.24, 0.2, 0.04, mend, x=-side * 0.38, y=-0.2, z=0.8 - 0.07 + 0.09 + 0.6 * 0.69, rx=slope, shade=(1, 1.06))
    k.reserve(x, y, 0.85 * s)


# --- L'église et le château --------------------------------------------------------------


def arch(k, x, y, z, w, h, color="window", bucket="glow", t=0.07):
    """Baie cintrée dans un mur tourné vers -y."""
    k.box(w, t, h, color, x=x, y=y, z=z, bucket=bucket)
    k.cyl(w / 2, w / 2, t, color, seg=8, x=x, y=y + t / 2, z=z + h, rx=math.pi / 2, bucket=bucket)


def church(k, x, y, rz):
    """L'église : nef haute au toit raide, abside, clocher élancé à flèche. Renvoie le seuil de son portail."""
    ox = -0.235  # centre l'ensemble clocher-nef-abside sur le replat
    ty = -0.15  # le clocher avance d'un pas sur la nef
    with k.at(x, y, z=relief(k, x, y), rz=rz, ground=False):
        k.box(5.4, 2.3, 1.3, STONE, y=-0.08, z=-1.19, shade=(0.8, 1.02))
        with k.at(ox, 0, z=0.1):
            # La nef.
            with k.at(0.5, 0):
                k.box(3.05, 1.9, 0.26, TRIM)
                k.box(2.9, 1.75, 2.15, WHITE, shade=(0.93, 1.06))
                k.box(2.98, 1.83, 0.09, TRIM, z=2.08)
                k.gable(2.9, 1.75, 1.75 * 0.875 / 1.07, WHITE, z=2.15, shade=(0.92, 1.05))
                k.add(chevron_piece(3.05, 2.14, 1.75, 0.11), SLATE, z=2.1, shade=(0.82, 1.12))
                for side in (0, math.pi):
                    with k.at(rz=side):
                        for wx in (-0.85, 0.0, 0.85):
                            arch(k, wx, -0.875, 0.62, 0.3, 0.95)
                        for bx in (-0.425, 0.425, 1.3):
                            k.box(0.17, 0.24, 1.6, TRIM, x=bx, y=-0.95)
                            k.box(0.17, 0.14, 0.3, TRIM, x=bx, y=-0.9, z=1.6)
            # L'abside.
            k.cyl(0.8, 0.8, 1.85, WHITE, seg=8, x=1.95, shade=(0.93, 1.06))
            k.cyl(0.86, 0.86, 0.09, TRIM, seg=8, x=1.95, z=1.8)
            k.cone(0.92, 1.05, SLATE, seg=8, x=1.95, z=1.89, shade=(0.82, 1.12))
            with k.at(1.95, 0, rz=math.pi / 2):
                arch(k, 0, -0.76, 0.6, 0.24, 0.7)
            # Le clocher.
            with k.at(-1.6, ty):
                k.box(1.52, 1.52, 0.3, TRIM)
                k.box(1.36, 1.36, 3.75, WHITE, shade=(0.92, 1.06))
                k.box(1.46, 1.46, 0.1, TRIM, z=2.55)
                k.box(1.6, 1.6, 0.15, TRIM, z=3.72)
                for i in range(4):
                    with k.at(rz=i * math.pi / 2):
                        arch(k, 0, -0.67, 2.82, 0.4, 0.5, SHADOW, "lit")
                        k.box(0.52, 0.08, 0.06, TRIM, y=-0.69, z=2.76)
                        k.cone(0.13, 0.55, SLATE, seg=4, x=0.68, y=-0.68, z=3.87, rz=math.pi / 4)
                # La flèche, et son épi doré.
                k.cone(0.76, 2.6, SLATE, seg=8, z=3.87, rz=TAU / 16, shade=(0.8, 1.14))
                k.cyl(0.025, 0.035, 0.36, SLATE_DARK, seg=4, z=6.41)
                k.ball(0.1, "gold", z=6.69, shade=(1, 1.1))
                # Le portail, son perron et l'oculus.
                arch(k, 0, -0.68, 0.0, 0.5, 0.72, "woodDark", "lit")
                k.box(0.9, 0.3, 0.3, STONE, y=-0.9, z=-0.22)
                k.cyl(0.21, 0.21, 0.07, "window", seg=8, y=-0.645, z=1.75, rx=math.pi / 2, bucket="glow")
                with k.at(rz=-math.pi / 2):
                    arch(k, 0, -0.68, 1.1, 0.26, 0.6)
    return world(x, y, rz, ox - 1.6, ty - 1.0)


def castle(k, x, y, rz):
    """Le château du roi : un donjon de pierre, une haute tour, une enceinte et deux tourelles."""
    with k.at(x, y, rz=rz):
        k.box(3.3, 2.7, 1.0, STONE_DARK, z=-0.75, shade=(0.8, 1.02))
        with k.at(0, 0, z=0.25):
            rampart(k, [(-1.4, -1.1), (1.4, -1.1), (1.4, 1.1), (-1.4, 1.1)], h=0.85, t=0.24, color=STONE, closed=True)
            k.box(0.5, 0.3, 1.2, STONE, y=-1.1)
            k.box(0.34, 0.06, 0.62, "woodDark", y=-1.24)
            for sx in (-1, 1):
                tower(k, sx * 1.4, -1.1, r=0.4, h=1.45, wall=STONE, roof=ROYAL, seg=8, band=STONE_DARK)
            # Le donjon.
            k.box(1.5, 1.25, 2.1, STONE, x=0.25, y=0.35, shade=(0.82, 1.05))
            k.box(1.64, 1.39, 0.16, STONE, x=0.25, y=0.35, z=2.1)
            for cx in (-0.72, -0.24, 0.24, 0.72):
                for cy in (-0.6, 0.6):
                    k.box(0.22, 0.2, 0.18, STONE, x=0.25 + cx, y=0.35 + cy, z=2.26)
            for cy in (-0.2, 0.2):
                for cx in (-0.72, 0.72):
                    k.box(0.2, 0.22, 0.18, STONE, x=0.25 + cx, y=0.35 + cy, z=2.26)
            k.hip(1.2, 0.95, 0.6, ROYAL, ridge=0.35, x=0.25, y=0.35, z=2.26, shade=(0.84, 1.12))
            for wx in (-0.1, 0.6):
                k.box(0.16, 0.06, 0.3, "window", x=wx, y=-0.28, z=1.3, bucket="glow")
            # La haute tour et la bannière.
            tower(k, -0.85, 0.6, r=0.52, h=2.9, wall=STONE, roof=ROYAL, seg=8, band=STONE_DARK, roof_h=1.15)
            flag(k, -0.85, 0.6, h=0.95, color="#e3b53e", z=3.95, s=1.3)
            flag(k, 0.25, 0.35, h=0.7, color="#e3b53e", z=2.8)


def build(k):
    k.ground(7.0, 0.8, "grass", shore="sand", cliff="rockWarm", strata="#c9a06e", coves=[(COVE, 0.55)],
             patch="grassLight", amp=(0.08, 0.05, 0.035), phase=(4.71, 0.6, 2.2))

    # La colline et son église.
    hill(k)
    cx, cy, crz = HILL[0], HILL[1], 0.1
    door = church(k, cx, cy, crz)
    for lx, r in ((0, 1.7), (-1.7, 1.5), (1.7, 1.5)):
        k.reserve(cx + lx, cy, r)
    k.reserve(cx, cy - 2.6, 1.5)  # le versant du sentier reste dégagé

    # Le sentier qui serpente de l'église à la place du village.
    sq = (0.3, -3.3)
    trail(k, [door, (-1.2, 0.9), (0.2, 0.35), (1.9, 0.1), (2.5, -0.6), (1.5, -1.1), (0.0, -1.3), (-0.5, -2.2), sq])
    well(k, sq[0] - 0.1, sq[1] - 0.3, s=0.9)
    k.reserve(*sq, 0.9)

    # Le château, à gauche, plus bas que l'église.
    kx, ky, krz = -4.5, 0.3, 0.42
    castle(k, kx, ky, krz)
    k.reserve(kx, ky, 2.3)
    trail(k, [sq, (-1.4, -3.0), (-2.6, -2.0), world(kx, ky, krz, 0, -1.6)], width=0.4)

    # Le port : ponton, barques, caisses.
    px, py = k.point(COVE, 0.93)
    dock(k, px, py, length=2.6, rz=COVE, width=0.64)
    with k.at(px, py, rz=COVE, ground=False):
        boat(k, 1.0, -1.8, rz=-2.3, sail="#f2e3bf")
        boat(k, -0.8, -0.9, rz=-math.pi / 2 - 0.2, s=0.8, mast=False, hull="#7a5a3c")
    crates(k, *k.point(COVE + 0.2, 0.8), s=0.9)
    crates(k, *k.point(COVE - 0.17, 0.82), s=0.8, n=2)
    hx, hy = k.point(COVE, 0.8)
    trail(k, [sq, (1.9, -3.7), (3.3, -3.6), (hx, hy)], width=0.4)
    k.reserve(hx, hy, 1.2)

    # Le village : petites maisons aux toits rapiécés.
    homes = [(-1.9, -1.4, 0.25, 0.95, TERRA, CREAM, TERRA_PALE), (2.0, -2.6, -0.3, 0.9, SLATE, "wall", "#7f9cc0"),
             (-1.2, -4.4, 0.15, 0.95, TERRA, "wallWarm", "#b98a4e"), (1.2, -4.9, -0.15, 0.9, "#b9573a", CREAM, TERRA_PALE),
             (3.7, -2.1, -0.45, 0.9, TERRA, CREAM, SLATE), (-2.9, -3.6, 0.4, 0.85, SLATE, "wallWarm", "#b98a4e"),
             (4.3, -4.2, COVE - 1.57, 0.8, SLATE, CREAM, "#7f9cc0")]
    for i, (x, y, rz, s, roof, wall, mend) in enumerate(homes):
        cottage(k, x, y, rz=rz, s=s, roof=roof, wall=wall, mend=mend, side=1 if i % 2 else -1)

    # Potagers clos, devant.
    garden(k, -4.6, -2.6, 1.7, 1.3, 0.3)
    garden(k, -0.2, -5.6, 1.5, 0.9, 0.05, crops=("#7cc05a", "#4f9a4a"))
    garden(k, 2.9, -5.0, 1.2, 0.9, -0.3, crops=("#4f9a4a", "#e8843a"))

    # Champs en lanières, à droite, qui montent sur le flanc de la colline ; meules de foin.
    fx, fy, frz = 4.6, 0.0, -0.45
    for i, color in enumerate((OCHRE, "#b7cf62", "#c9993a")):
        bed(k, *world(fx, fy, frz, (i - 1) * 0.9, 0), 0.84, 2.0, frz, color)
    for lx, ly in ((-0.9, -0.5), (-0.9, 0.4), (0.9, 0.1), (0.9, -0.7)):
        mx, my = world(fx, fy, frz, lx, ly)
        k.cone(0.27, 0.5, "#ecd070", seg=7, x=mx, y=my, z=relief(k, mx, my) + 0.04, ground=False, shade=(0.86, 1.08))
    fence(k, [world(fx, fy, frz, -1.5, -1.2), world(fx, fy, frz, 1.5, -1.2)], step=0.6, h=0.28)
    for lx in (-0.9, 0, 0.9):
        for ly in (-0.6, 0.6):
            k.reserve(*world(fx, fy, frz, lx, ly), 0.75)

    # Cyprès au flanc de la colline, arbres, buissons, fleurs.
    for x, y, s in ((-2.5, 2.4, 1.1), (-2.2, 3.7, 0.95), (4.4, 2.5, 1.05), (4.0, 3.9, 0.9), (-1.7, 0.4, 0.9), (3.3, 1.2, 0.85)):
        cypress(k, x, y, s=s)
        k.reserve(x, y, 0.45)
    for x, y in ((-0.4, -0.4), (1.0, -0.5), (2.9, 0.4), (0.7, 0.9)):
        shrub(k, x, y, s=k.rand(0.7, 1.0))
    k.scatter(5, 2.6, 6.5, 1.0, lambda x, y, i: oak(k, x, y, s=k.rand(0.8, 1.05), leaf="leaf" if i % 2 else "#6bbf5a"), sector=(-1.5, 1.5))
    k.scatter(7, 2.4, 6.6, 1.05, lambda x, y, i: oak(k, x, y, s=k.rand(0.85, 1.15), leaf="leaf" if i % 3 else "#6bbf5a"), sector=(1.6, 4.7))
    k.scatter(9, 1.0, 6.4, 0.7, lambda x, y, i: shrub(k, x, y, s=k.rand(0.7, 1.1)))
    k.scatter(5, 0.5, 6.0, 0.9, lambda x, y, i: hill_u(x, y) >= 1 and flowers(k, x, y, r=0.4, n=5, colors=("#f2f7ff", "#ffd98a", "#f08a6a")))

    # Rochers au pied de la falaise.
    for a in (2.2, 3.1, 4.0, 4.9, 5.8, 0.2):
        x, y = k.point(a, 1.05)
        rock(k, x, y, s=k.rand(0.9, 1.5), color="rockWarm", ground=False, z=-0.1)
