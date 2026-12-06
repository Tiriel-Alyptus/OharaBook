"""Loguetown : la grande ville d'East Blue — des toits serrés le long des rues, le haut échafaud de bois sur la grand-place, un clocher, une arche et le port."""

import math

from lib import loft_piece
from motifs import boat, bush, crates, dock, hall, house, lighthouse, patch, rock, tree

CAMERA = {"zoom": 1.1, "look": 1.3}

PAVE = "#d6c7a2"
STREET = "#ecdfc2"
QUAY = "#b7b0a3"
STONE = "#e4d8be"
TIMBER = "#a06c3e"
TIMBER_DARK = "#6b4529"
PLANK = "#dcb77e"
SPIRE = "#3f66b0"

ROOFS = ("roofRed", "roofOrange", "roofBlue", "roofTeal", "#b9523d", "#e9a23b", "#7d5aa6")
WALLS = ("wall", "wallWarm", "wallPink", "#e2e8ee")
SQUARE = (0.0, 0.5)


def street(k, p0, p1, width, color=STREET, step=0.7):
    """Rue pavée : un ruban qui suit le relief."""
    (x0, y0), (x1, y1) = p0, p1
    length = math.hypot(x1 - x0, y1 - y0)
    n = max(1, round(length / step))
    nx, ny = -(y1 - y0) / length * width / 2, (x1 - x0) / length * width / 2
    sections = []
    for i in range(n + 1):
        t = i / n
        x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        zl, zr = k.height(x + nx, y + ny) + 0.06, k.height(x - nx, y - ny) + 0.06
        sections.append([(x + nx, y + ny, zl), (x - nx, y - ny, zr), (x - nx, y - ny, zr - 0.4), (x + nx, y + ny, zl - 0.4)])
    k.add(loft_piece(sections), color, ground=False, shade=(1, 1), jitter=0.02)


def scaffold(k, x, y, s=1.0):
    """L'échafaud : une haute charpente, une plate-forme tout en haut, un escalier raide sur le devant."""
    top = 4.6
    feet = [(-1, -1), (1, -1), (1, 1), (-1, 1)]

    def post(sx, sy, z):
        r = 1.0 - 0.22 * z / top
        return (sx * r, sy * r, z)

    with k.at(x, y, s=s):
        for sx, sy in feet:
            k.tube([post(sx, sy, -0.25), post(sx, sy, top)], 0.13, TIMBER, seg=5)
        levels = [0.0, 1.55, 3.1, top]
        for i in range(4):
            a, b = feet[i], feet[(i + 1) % 4]
            for z in levels[1:3]:
                k.tube([post(*a, z), post(*b, z)], 0.085, TIMBER, seg=4)
            for li in range(3):
                z0, z1 = levels[li] + 0.05, levels[li + 1] - 0.05
                lo, hi = (a, b) if (li + i) % 2 == 0 else (b, a)
                k.tube([post(*lo, z0), post(*hi, z1)], 0.065, TIMBER_DARK, seg=4)
                if i in (0, 3):
                    k.tube([post(*hi, z0), post(*lo, z1)], 0.065, TIMBER_DARK, seg=4)
        # Plate-forme et garde-corps.
        k.box(2.5, 2.5, 0.1, TIMBER_DARK, z=top - 0.06)
        k.box(2.36, 2.36, 0.14, PLANK, z=top, shade=(0.95, 1.06))
        e, rail = 1.12, top + 0.7
        corners = [(-e, -e), (e, -e), (e, e), (-e, e)]
        for cx, cy in corners + [(0.25, -e), (e, 0), (0, e), (-e, 0)]:
            k.box(0.09, 0.09, 0.62, TIMBER, x=cx, y=cy, z=top + 0.1)
        for (ax, ay), (bx, by) in (((0.25, -e), corners[1]), (corners[1], corners[2]), (corners[2], corners[3]), (corners[3], corners[0])):
            k.tube([(ax, ay, rail), (bx, by, rail)], 0.045, TIMBER, seg=4)
            k.tube([(ax, ay, rail - 0.3), (bx, by, rail - 0.3)], 0.03, TIMBER, seg=4)
        # Le billot, au milieu.
        k.box(0.7, 0.45, 0.22, TIMBER_DARK, y=0.1, z=top + 0.14)
        # L'escalier : du pavé, à droite, jusqu'au coin gauche de la plate-forme.
        x_low, x_high, sy0, n = 2.95, -0.25, -1.5, 12
        for i in range(n):
            t = (i + 0.6) / n
            k.box(0.34, 0.6, 0.08, PLANK, x=x_low + (x_high - x_low) * t, y=sy0, z=top * t, shade=(0.95, 1.05))
        for dy in (-0.3, 0.3):
            k.tube([(x_low, sy0 + dy, -0.1), (x_high, sy0 + dy, top + 0.02)], 0.055, TIMBER, seg=4)
        k.tube([(x_low, sy0 - 0.3, 0.62), (x_high, sy0 - 0.3, top + 0.7)], 0.04, TIMBER, seg=4)
        for t in (0.0, 0.33, 0.66, 1.0):
            px, pz = x_low + (x_high - x_low) * t, top * t
            k.box(0.07, 0.07, 0.7, TIMBER, x=px, y=sy0 - 0.3, z=pz)
        # Béquilles de l'escalier.
        for t in (0.36, 0.7):
            px, pz = x_low + (x_high - x_low) * t, top * t
            for dy in (-0.3, 0.3):
                k.box(0.09, 0.09, pz + 0.2, TIMBER_DARK, x=px, y=sy0 + dy, z=-0.2)


def church(k, x, y, s=1.0, rz=0.0):
    """Église : la nef, pignon vers le lecteur, et un clocher à flèche."""
    with k.at(x, y, s=s, rz=rz):
        k.box(1.8, 2.1, 1.8, "wall", y=0.6, z=-0.4, shade=(0.84, 1.04))
        k.gable(2.3, 2.1, 1.0, "#b9523d", y=0.6, z=1.4, rz=math.pi / 2, shade=(0.84, 1.1))
        for wy in (0.3, 1.1):
            k.box(0.06, 0.24, 0.5, "window", x=-0.9, y=wy, z=0.5, bucket="glow")
        # Clocher.
        k.box(1.1, 1.1, 3.9, STONE, y=-0.5, z=-0.4, shade=(0.82, 1.05))
        k.box(1.26, 1.26, 0.12, QUAY, y=-0.5, z=2.3)
        k.box(1.3, 1.3, 0.14, QUAY, y=-0.5, z=3.5)
        k.cone(0.86, 2.5, SPIRE, seg=4, y=-0.5, z=3.64, rz=math.pi / 4, shade=(0.8, 1.15))
        k.ball(0.11, "gold", y=-0.5, z=6.14)
        k.box(0.36, 0.06, 0.62, "woodDark", y=-1.05)
        k.cyl(0.22, 0.22, 0.08, "window", seg=8, y=-1.02, z=1.6, rx=math.pi / 2, bucket="glow")
        for sx, sy, rot in ((0, -1.06, 0), (-0.56, -0.5, math.pi / 2)):
            k.box(0.3, 0.06, 0.6, "roofDark", x=sx, y=sy, z=2.6, rz=rot)


def arch(k, x, y, s=1.0, rz=0.0):
    """La grande arche, à l'entrée de la ville : deux piles, un cintre, un entablement."""
    with k.at(x, y, s=s, rz=rz):
        for sx in (-1, 1):
            k.box(0.46, 0.6, 3.0, STONE, x=sx * 1.02, z=-0.4, shade=(0.82, 1.04))
            k.box(0.58, 0.72, 0.3, QUAY, x=sx * 1.02, z=-0.1)
            k.box(0.56, 0.7, 0.1, QUAY, x=sx * 1.02, z=1.78)
            k.cone(0.16, 0.4, SPIRE, seg=4, x=sx * 1.02, z=3.24, rz=math.pi / 4)
        k.torus(0.8, 0.14, STONE, seg=14, tube_seg=4, a0=0.0, a1=math.pi, z=1.88, rx=math.pi / 2, s=(1, 1, 2.6))
        k.box(2.5, 0.6, 0.42, STONE, z=2.62)
        k.box(0.24, 0.66, 0.42, QUAY, z=2.5)
        k.box(2.76, 0.78, 0.1, QUAY, z=3.04)
        k.box(1.5, 0.5, 0.2, STONE, z=3.14)


def quay(k, a0, a1, h, n=12):
    """Le quai de pierre, le long du port."""
    sections = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        (ox, oy), (ix, iy) = k.point(a, 1.0), k.point(a, 0.83)
        sections.append([(ox, oy, -0.7), (ox, oy, h), (ix, iy, h), (ix, iy, -0.7)])
    k.add(loft_piece(sections), QUAY, ground=False, shade=(0.74, 1.04), jitter=0.0)
    for i in range(1, n, 2):
        bx, by = k.point(a0 + (a1 - a0) * i / n, 0.975)
        k.cyl(0.08, 0.1, 0.22, "roofDark", seg=6, x=bx, y=by, z=h, ground=False)


def stall(k, x, y, color, rz=0.0):
    """Étal de marché sous son auvent."""
    with k.at(x, y, rz=rz):
        k.box(0.7, 0.4, 0.3, "wood")
        for sx in (-0.33, 0.33):
            k.box(0.05, 0.05, 0.75, "woodDark", x=sx, y=0.18)
        k.box(0.86, 0.62, 0.06, color, y=-0.02, z=0.7, rx=0.3, shade=(1, 1))


def home(k, x, y, i, s=0.92):
    """Une maison de ville : haute ou basse, de face ou de profil, toit et crépi tirés au sort."""
    tall = k.rand() < 0.38
    turn = k.rand() < 0.3
    roof = ROOFS[int(k.rand(0, len(ROOFS)))]
    wall = WALLS[int(k.rand(0, len(WALLS)))]
    if i % 8 == 5:
        hall(k, x, y, w=1.25, d=1.0, h=1.5, roof=roof, wall=wall, roof_h=0.7, rz=k.rand(-0.05, 0.05), windows=2, door=False, s=s)
    else:
        house(k, x, y, w=k.rand(1.08, 1.26), d=k.rand(0.92, 1.04), h=k.rand(1.25, 1.6) if tall else k.rand(0.75, 0.95), roof=roof, wall=wall,
              rz=(math.pi / 2 if turn else 0.0) + k.rand(-0.05, 0.05), roof_h=k.rand(0.5, 0.7), chimney=i % 2 == 0, s=s)
    k.reserve(x, y, 0.6)


def build(k):
    h = 0.9
    k.ground(7.5, h, "grass", shore="sand", cliff="rockWarm", strata="dirt", patch="grassLight", rough=0.0,
             amp=(0.06, 0.04, 0.03), phase=(1.2, 0.5, 2.0))
    # Le pavé de la ville : il laisse un liseré d'herbe au bord de la falaise.
    patch(k, 0, 0.1, 5.9, PAVE, seg=22, lift=0.03)
    patch(k, 0, -3.9, 3.0, PAVE, seg=12, lift=0.03)

    # Le port : le quai, les pontons, le phare.
    quay(k, -0.62, 0.62, h + 0.07)
    for i, a in enumerate((-0.4, 0.0, 0.4)):
        px, py = k.point(a, 0.99)
        dock(k, px, py, length=1.6, rz=a, width=0.62, z=0.45)
        with k.at(px, py, rz=a, ground=False):
            k.box(0.62, 0.4, 0.75, QUAY, y=-0.12)
            if i != 1:
                boat(k, 0.85 * (1 if i else -1), -0.9, rz=-math.pi / 2, s=0.95, hull=("wood", "", "#c9773a")[i],
                     cabin="wall" if i == 2 else None)
    lx, ly = k.point(0.8, 0.83)
    lighthouse(k, lx, ly, s=1.15)
    k.reserve(lx, ly, 0.9)
    crates(k, *k.point(-0.52, 0.9), s=1.0)
    crates(k, *k.point(0.3, 0.9), s=0.9, n=2)

    # L'arche, la grand-rue et la place.
    sx, sy = SQUARE
    ax, ay = k.point(0.0, 0.72)
    street(k, (0, ay - 0.6), (0, sy + 0.5), 1.25)
    street(k, (-6.2, sy), (6.2, sy), 1.0)
    street(k, (0, sy), (0, 6.5), 1.0)
    patch(k, sx, sy - 0.2, 2.55, STREET, seg=12, lift=0.09)
    arch(k, ax, ay, s=1.05)
    k.reserve(ax, ay, 1.3)
    scaffold(k, sx, sy, s=1.15)
    k.reserve(sx, sy - 0.2, 2.25)
    k.reserve(2.9, -1.2, 0.7)
    stall(k, -1.9, -0.9, "roofRed", rz=-0.5)
    stall(k, -2.2, 1.6, "roofTeal", rz=-1.9)
    stall(k, 2.3, 1.7, "roofOrange", rz=2.0)
    for i in range(14):
        k.reserve(0, -5.5 + i * 0.95, 0.72)
        k.reserve(-6.2 + i * 0.95, sy, 0.3)

    # L'église, au fond à gauche.
    church(k, -3.62, 3.9, s=1.05)
    k.reserve(-3.62, 4.4, 1.2)
    k.reserve(-3.62, 3.3, 0.8)

    # Les maisons : des rangs serrés de part et d'autre des rues, puis quelques-unes dans les vides.
    count = 0
    for y in (-3.85, -2.55, -1.25, 2.15, 3.45, 4.75, 6.05):
        for x in (-5.69, -4.31, -2.93, -1.55, 1.55, 2.93, 4.31, 5.69):
            hx, hy = x + k.rand(-0.06, 0.06), y + k.rand(-0.04, 0.04)
            if k.inside(hx, hy, 0.085) and k.free(hx, hy, 0.6):
                home(k, hx, hy, count)
                count += 1

    def fill(x, y, i):
        home(k, x, y, 2 * i, s=0.85)

    k.scatter(8, 2.8, 6.6, 1.2, fill, margin=0.09)

    # Un peu de verdure sur les bords, des rochers au pied de la falaise.
    k.scatter(8, 3.5, 7.2, 0.8, lambda x, y, i: tree(k, x, y, s=k.rand(0.75, 1.05), leaf="leaf" if i % 3 else "leafDark"), margin=0.04)
    k.scatter(8, 3.0, 7.2, 0.6, lambda x, y, i: bush(k, x, y, s=k.rand(0.7, 1.0)), margin=0.04)
    for a in (1.5, 2.3, 3.2, 4.0, 4.9):
        x, y = k.point(a, 1.05)
        rock(k, x, y, s=k.rand(0.9, 1.5), color="rockWarm", ground=False, z=-0.1)
