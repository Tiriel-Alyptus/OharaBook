"""Long Ring Long Land : une prairie rase en anneau autour d'un lagon, où tout s'étire — arbres-perches, longue hutte, tentes de fête."""

import math

from lib import TAU, Piece, lathe_piece, loft_piece
from motifs import boat, bush, cloud, flowers, rock

CAMERA = {"zoom": 1.13}
LAGOON = (0.3, -0.5)
TRUNK = "#d9b98a"
TRUNK_DARK = "#a9835a"


def ring_piece(r_in, r_out, z0, z1, seg=18):
    """Anneau plein (couronne) : volume fermé."""
    return lathe_piece([(r_out, z0), (r_out, z1), (r_in, z1), (r_in, z0), (r_out, z0)], seg, cap_bottom=False, cap_top=False)


def ribbon(k, points, width, color, lift=0.05, floor=0.0, step=0.4):
    """Ruban d'eau qui épouse le relief le long d'une ligne brisée."""
    pts = []
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        n = max(1, round(math.hypot(x1 - x0, y1 - y0) / step))
        for i in range(n):
            pts.append((x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n))
    pts.append(points[-1])
    sections = []
    for i, (x, y) in enumerate(pts):
        ax, ay = pts[max(i - 1, 0)]
        bx, by = pts[min(i + 1, len(pts) - 1)]
        d = math.hypot(bx - ax, by - ay) or 1.0
        nx, ny = -(by - ay) / d * width / 2, (bx - ax) / d * width / 2
        left, right = (x + nx, y + ny), (x - nx, y - ny)
        zl = max(k.height(*left), floor) + lift
        zr = max(k.height(*right), floor) + lift
        sections.append([(*left, zl), (*right, zr), (*right, zr - 0.5), (*left, zl - 0.5)])
    k.add(loft_piece(sections), color, ground=False, shade=(1, 1), jitter=0.02)


def long_tree(k, x, y, h, lean=0.5, rz=0.0, s=1.0):
    """Arbre-perche : un tronc nu, interminable, et un petit toupet tout en haut."""
    with k.at(x, y, rz=rz, s=s):
        path = [(0, 0, -0.3), (lean * 0.2, 0, h * 0.35), (lean * 0.65, 0, h * 0.7), (lean, 0, h)]
        k.tube(path, [0.24, 0.19, 0.155, 0.12], TRUNK_DARK, seg=6, top=TRUNK, shade=(0.9, 1.08))
        # Quelques nœuds le long du tronc.
        for t in (0.3, 0.55, 0.8):
            k.cyl(0.21 - 0.07 * t, 0.21 - 0.07 * t, 0.1, TRUNK_DARK, seg=6, x=lean * t * t, z=h * t)
        with k.at(lean, 0, h):
            k.blob(0.78, "leaf", detail=2, rough=0.28, squash=(1.1, 1.1, 0.8), z=0.3, top="grassLight")
            k.blob(0.5, "leafDark", detail=1, rough=0.25, squash=(1.1, 1.1, 0.7), x=0.5, y=0.25, z=0.05, top="leaf")
            k.blob(0.42, "leaf", detail=1, rough=0.25, squash=(1.1, 1.1, 0.7), x=-0.45, y=-0.3, z=0.02, top="grassLight")


def striped_tent(k, x, y, r=0.8, h=0.6, colors=("roofRed", "snow"), s=1.0, rz=0.0, pennant="gold"):
    """Tente de fête ronde, à rayures."""
    n = 10
    with k.at(x, y, s=s, rz=rz):
        for i in range(n):
            a0, a1 = i / n * TAU, (i + 1) / n * TAU
            c0, s0, c1, s1 = math.cos(a0), math.sin(a0), math.cos(a1), math.sin(a1)
            color = colors[i % 2]
            # Pan de mur.
            wall = Piece([(0, 0, -0.2), (c0 * r * 0.88, s0 * r * 0.88, -0.2), (c1 * r * 0.88, s1 * r * 0.88, -0.2),
                          (0, 0, h), (c0 * r * 0.92, s0 * r * 0.92, h), (c1 * r * 0.92, s1 * r * 0.92, h)],
                         [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)])
            k.add(wall, color, shade=(0.86, 1.02), jitter=0.0)
            # Pan de toit.
            roof = Piece([(0, 0, h), (c0 * r * 1.12, s0 * r * 1.12, h), (c1 * r * 1.12, s1 * r * 1.12, h), (0, 0, h + r * 1.05),
                          (c0 * r * 1.12, s0 * r * 1.12, h - 0.1), (c1 * r * 1.12, s1 * r * 1.12, h - 0.1)],
                         [(0, 5, 4), (1, 2, 3), (4, 5, 2, 1), (0, 4, 1, 3), (0, 3, 2, 5)])
            k.add(roof, color, shade=(0.92, 1.08), jitter=0.0)
        k.box(0.26, 0.06, 0.4, "woodDark", y=-r * 0.9)
        top = h + r * 1.05
        k.cyl(0.025, 0.03, 0.6, "woodDark", seg=4, z=top - 0.05)
        k.add(Piece([(0, -0.02, 0.5), (0.42, -0.02, 0.4), (0, -0.02, 0.3), (0, 0.02, 0.5), (0.42, 0.02, 0.4), (0, 0.02, 0.3)],
                    [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]), pennant, z=top, shade=(0.95, 1.05))


def bunting(k, p0, p1, n=7, colors=("roofRed", "gold", "roofBlue", "snow", "roofOrange"), sag=0.35):
    """Guirlande de fanions tendue entre deux points (x, y, z) absolus."""
    pts = []
    for i in range(n + 1):
        t = i / n
        pts.append((p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t - sag * 4 * t * (1 - t)))
    k.tube(pts, 0.02, "woodDark", seg=4)
    d = math.hypot(p1[0] - p0[0], p1[1] - p0[1]) or 1.0
    ux, uy = (p1[0] - p0[0]) / d, (p1[1] - p0[1]) / d
    nx, ny = -uy * 0.02, ux * 0.02
    for i in range(n):
        (ax, ay, az), (bx, by, bz) = pts[i], pts[i + 1]
        mx, my, mz = (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2
        w = 0.16
        tri = [(mx - ux * w, my - uy * w, mz), (mx + ux * w, my + uy * w, mz), (mx, my, mz - 0.36)]
        verts = [(x + nx, y + ny, z) for x, y, z in tri] + [(x - nx, y - ny, z) for x, y, z in tri]
        k.add(Piece(verts, [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]), colors[i % len(colors)], ground=False,
              shade=(0.95, 1.05), jitter=0.0)


def pole(k, x, y, h):
    k.cyl(0.035, 0.05, h + 0.2, "woodDark", seg=5, x=x, y=y, z=-0.2)
    return (x, y, k.height(x, y) + h)


def long_hut(k, x, y, length=4.4, rz=0.0):
    """La hutte, comme tout ici : basse et très longue."""
    with k.at(x, y, rz=rz):
        k.box(length, 0.95, 0.95, "wall", z=-0.25)
        section = [(-0.66, 0.62), (-0.42, 0.98), (0, 1.16), (0.42, 0.98), (0.66, 0.62)]
        k.add(loft_piece([[(-length / 2 - 0.15, sy, sz) for sy, sz in section], [(length / 2 + 0.15, sy, sz) for sy, sz in section]]),
              "#d9a441", top="#f2cf6a", shade=(0.9, 1.08))
        for i in range(7):
            bx = (i - 3) * length / 7.2
            if i == 3:
                k.box(0.28, 0.06, 0.5, "woodDark", x=bx, y=-0.48)
            else:
                k.box(0.2, 0.06, 0.22, "window", x=bx, y=-0.48, z=0.26, bucket="glow")
        for bx in (-length / 2 - 0.15, -length / 4, 0, length / 4, length / 2 + 0.15):
            k.torus(0.66, 0.04, "woodDark", seg=10, tube_seg=4, a0=0, a1=math.pi, x=bx, z=0.6, rx=math.pi / 2, s=(1, 0.86, 1))
        k.cyl(0.07, 0.07, 0.7, "rockDark", seg=5, x=length * 0.3, z=0.9)


def build(k):
    lx, ly = LAGOON
    k.ground(6.9, 0.45, "#7cc96a", shore="sand", beach=0.09, amp=(0.08, 0.05, 0.03), phase=(1.9, 0.7, 3.6), patch="#a4dc78",
             hills=[(lx, ly, -0.95, 3.0)], rough=0.05)

    # Le lagon : sable, eau claire puis eau plus profonde, posés dans la cuvette.
    k.add(ring_piece(2.5, 3.55, -0.4, 0.19, seg=20), "sand", x=lx, y=ly, ground=False, shade=(1, 1))
    k.cyl(2.9, 2.9, 0.5, "#7fd9e4", seg=20, x=lx, y=ly, z=-0.38, ground=False, shade=(1, 1))
    k.cyl(1.7, 1.7, 0.5, "#4fb4e2", seg=14, x=lx - 0.1, y=ly + 0.1, z=-0.36, ground=False, shade=(1, 1))
    # Le chenal vers la mer, devant à droite.
    mouth = k.point(0.74, 0.985)
    course = [(1.9, -2.3), (2.7, -3.1), (3.5, -3.9), mouth]
    ribbon(k, course, 1.5, "sand", lift=0.1, floor=0.0, step=0.3)
    ribbon(k, course, 0.9, "#7fd9e4", lift=0.14, floor=0.0, step=0.3)
    k.reserve(lx, ly, 3.5)
    k.reserve(3.6, -4.0, 1.2)

    # Les arbres-perches, repère de l'île : les plus hauts au fond.
    for x, y, h, lean, rz in ((-1.6, 4.6, 9.4, 0.7, 0.4), (1.5, 4.6, 8.2, 0.6, 2.4), (-4.6, 1.9, 7.4, 0.8, 3.5), (4.3, 2.4, 8.8, 0.7, 5.6),
                              (-5.3, 0.0, 5.8, 0.6, 2.8), (5.2, -0.9, 6.3, 0.5, 0.3), (-5.4, -2.3, 4.5, 0.5, 3.3), (0.1, 5.6, 6.4, 0.4, 1.3)):
        long_tree(k, x, y, h, lean=lean, rz=rz)
        k.reserve(x, y, 0.7)

    # La longue hutte, au fond à gauche.
    long_hut(k, -2.4, 3.1, length=5.0, rz=0.42)
    for t in (-2, -1, 0, 1, 2):
        k.reserve(-2.4 + t * 1.1, 3.1 + t * 0.5, 0.9)

    # Les tentes de la fête et leurs guirlandes, devant.
    striped_tent(k, -3.7, -2.4, r=0.85, colors=("roofRed", "snow"))
    striped_tent(k, -1.3, -4.5, r=0.7, colors=("roofBlue", "snow"), pennant="roofRed")
    striped_tent(k, 1.3, -4.9, r=0.62, colors=("roofOrange", "snow"), pennant="roofBlue")
    striped_tent(k, 4.2, 0.9, r=0.75, colors=("#b05fc0", "gold"), pennant="snow")
    for x, y, r in ((-3.7, -2.4, 1.2), (-1.3, -4.5, 1.0), (1.3, -4.9, 0.9), (4.2, 0.9, 1.1)):
        k.reserve(x, y, r)
    a = pole(k, -5.0, -2.9, 1.7)
    b = pole(k, -2.4, -3.3, 1.9)
    c = pole(k, -0.2, -5.3, 1.7)
    d = pole(k, 2.3, -5.2, 1.6)
    bunting(k, a, b, n=6)
    bunting(k, b, c, n=7)
    bunting(k, c, d, n=6)
    e = pole(k, 3.4, -0.2, 1.7)
    f = pole(k, 5.4, 1.5, 1.7)
    bunting(k, e, f, n=6)

    # Prairie : buissons, fleurs, quelques pierres.
    k.scatter(12, 3.6, 6.3, 0.8, lambda x, y, i: bush(k, x, y, s=k.rand(0.7, 1.1), leaf="leaf" if i % 2 else "grassDeep"))
    k.scatter(9, 3.4, 6.2, 0.8, lambda x, y, i: flowers(k, x, y, r=0.45))
    k.scatter(4, 3.6, 6.0, 0.8, lambda x, y, i: rock(k, x, y, s=k.rand(0.4, 0.7)))

    # Une barque devant la grève, des galets.
    bx, by = k.point(5.75, 1.1)
    boat(k, bx, by, rz=0.5, s=0.95, sail="snow")
    for ang in (0.2, 5.3, 1.2):
        x, y = k.point(ang, 0.93)
        rock(k, x, y, s=k.rand(0.5, 0.8), color="rockWarm")

    # Brume basse : des bancs de nuages au ras de l'eau et accrochés aux troncs.
    for ang, t, z, s in ((2.5, 1.12, 0.5, 1.2), (3.6, 1.1, 0.6, 1.4), (4.6, 1.12, 0.45, 1.0), (1.5, 1.14, 0.5, 1.1)):
        x, y = k.point(ang, t)
        cloud(k, x, y, z, s=s, n=5)
    cloud(k, -1.0, 4.6, 4.6, s=0.9, n=4)
    cloud(k, 4.0, 2.9, 3.6, s=0.75, n=3)
