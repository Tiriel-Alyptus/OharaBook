"""Royaume de Torino : une île sauvage de South Blue, son arbre géant à cime plate chargé de nids et d'œufs colossaux, un village de huttes de paille."""

import math

from lib import TAU
from motifs import boat, bush, palm, patch, rock, tree

BARK = "#9c6843"
BARK_LIGHT = "#dcaa74"
BARK_DARK = "#5e3b27"
PLANK = "#b98555"
STRAW = "#e6c35c"
STRAW_LIGHT = "#f5dd8a"
STRAW_DARK = "#b98f3c"
TWIG = "#7a5230"
TERRA = "#c8623f"
TERRA_DARK = "#96492f"
CREAM = "#f6ecd2"
TEAL = "#2f8f8a"
ROPE = "#d9bd84"
SPECK_BLUE = "#3f7fb5"
SPECK_RUST = "#b5532e"
COVE = 0.78

# L'arbre : sa place sur l'île ; la cime (décalée vers le fond pour dégager le tronc) et l'altitude de son dessus.
TX, TY = 0.0, 1.3
CROWN_Y, CROWN_UP = 0.45, 0.3
CROWN_Z = 7.05
CROWN_SX, CROWN_SY = 1.08, 0.88

CAMERA = {"zoom": 1.08, "look": 3.7}

EGG = [(0, 0), (0.38, 0.1), (0.55, 0.42), (0.5, 0.78), (0.3, 1.08), (0, 1.25)]


def egg_radius(z):
    for (r0, z0), (r1, z1) in zip(EGG, EGG[1:]):
        if z0 <= z <= z1:
            return r0 + (r1 - r0) * (z - z0) / (z1 - z0)
    return 0.0


def egg(k, x, y, z, s=1.0, rx=0.0, ry=0.0, speck=SPECK_BLUE):
    """Œuf colossal, crème, moucheté (surtout du côté du lecteur)."""
    with k.at(x, y, z, rx=rx, ry=ry, s=s):
        k.lathe(EGG, CREAM, seg=8, top="#fffdf2", shade=(0.86, 1.06))
        specks = ((-2.5, 0.42), (-1.9, 0.62), (-1.5, 0.3), (-1.1, 0.76), (-0.6, 0.5), (-1.6, 0.88), (-3.0, 0.72), (0.9, 0.5),
                  (2.1, 0.74))
        for a, t in specks:
            a += k.rand(-0.15, 0.15)
            zz = t * 1.25
            r = egg_radius(zz) * 0.96
            # Une tache : une pastille aplatie contre la coquille.
            d = k.rand(0.1, 0.15)
            k.lathe([(0, -d), (d, 0), (0, d)], speck, seg=5, x=math.cos(a) * r, y=math.sin(a) * r, z=zz, rx=math.pi / 2, rz=a + math.pi / 2,
                    s=(1, 1, 0.4), shade=(1, 1))


def nest(k, x, y, z, r, eggs, speck):
    """Nid géant : une couronne de branches tressées, un lit de paille, les œufs."""
    with k.at(x, y, z):
        k.lathe([(r * 0.72, -0.3), (r * 1.1, 0.12), (r * 1.06, 0.5), (r * 0.8, 0.52), (r * 0.72, 0.26), (0, 0.2)], TWIG, seg=10,
                top=STRAW_DARK)
        k.cyl(r * 0.74, r * 0.74, 0.1, STRAW_LIGHT, seg=10, z=0.2, shade=(0.95, 1.05))
        # Les branches tressées : des cordes du cercle qui se croisent et dépassent.
        n = 8
        for i in range(n):
            a0 = i / n * TAU + k.rand(-0.1, 0.1)
            a1 = a0 + k.rand(1.05, 1.35)
            rr = r * k.rand(1.18, 1.28)
            z0, z1 = k.rand(0.1, 0.6), k.rand(0.1, 0.6)
            k.tube([(math.cos(a0) * rr, math.sin(a0) * rr, z0), (math.cos(a1) * rr, math.sin(a1) * rr, z1)], 0.11,
                   (STRAW, TWIG, STRAW_DARK)[i % 3], seg=5)
        for ex, ey, s, rx, ry in eggs:
            egg(k, ex, ey, 0.24, s, rx, ry, speck)


def ladder(k, top, bottom, width=0.5):
    """Échelle de corde, de face (les montants s'écartent le long de x)."""
    (x0, y0, z0), (x1, y1, z1) = top, bottom
    for sx in (-1, 1):
        k.tube([(x0 + sx * width / 2, y0, z0), (x1 + sx * width / 2, y1, z1)], 0.045, ROPE, seg=4)
    n = max(2, round(math.dist(top, bottom) / 0.56))
    for i in range(1, n):
        t = i / n
        x, y, z = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t
        k.tube([(x - width / 2 - 0.06, y, z), (x + width / 2 + 0.06, y, z)], 0.04, "wood", seg=4)


def great_tree(k):
    """L'arbre géant : un tronc ventru, des branches en éventail, une cime plate comme une table, les nids dessus."""
    z0 = k.height(TX, TY)

    def gz(lx, ly):
        return k.height(TX + lx, TY + ly) - z0

    with k.at(TX, TY):
        trunk = [(2.4, -0.5), (1.75, 0.25), (1.45, 1.1), (1.3, 2.6), (1.32, 3.8), (1.5, 4.7), (1.9, 5.6), (0, 6.1)]
        k.massif(trunk, BARK, seg=10, rough=0.06, twist=0.35, top=BARK_LIGHT)
        # Racines en contreforts.
        for i in range(5):
            a = i / 5 * TAU + 0.35
            c, s = math.cos(a), math.sin(a)
            k.tube([(c * 1.0, s * 1.0, 1.5), (c * 2.1, s * 2.1, 0.45), (c * 3.3, s * 3.3, -0.4)], [0.42, 0.36, 0.14], BARK, seg=5,
                   top=BARK_LIGHT)
        # Les branches maîtresses, en éventail sous la cime.
        for i in range(7):
            a = i / 7 * TAU + 0.2
            c, s = math.cos(a), math.sin(a)
            k.tube([(c * 0.9, s * 0.9, 4.0), (c * 2.3 * CROWN_SX, s * 2.3 * CROWN_SY + CROWN_Y * 0.6, 5.3),
                    (c * 3.6 * CROWN_SX, s * 3.6 * CROWN_SY + CROWN_Y, 6.0 + CROWN_UP)], [0.44, 0.33, 0.2], BARK, seg=5, top=BARK_LIGHT)

        with k.at(0, CROWN_Y, CROWN_UP):
            # La cime : une table de feuillage, plate dessus.
            crown = [(1.2, 5.25), (3.2, 5.75), (4.3, 6.2), (4.5, 6.65), (4.2, CROWN_Z - 0.05), (0, CROWN_Z + 0.05)]
            k.massif(crown, "#2c7847", seg=14, rough=0.05, twist=0.1, s=(CROWN_SX, CROWN_SY, 1), top="#8ecb5a", shade=(0.8, 1.08))
            greens = (("#3a8c4c", "#7cc35a"), ("#2f7a4d", "#63b85c"), ("#4c9f4a", "#9bd266"))
            n = 11
            for i in range(n):
                a = i / n * TAU + 0.15
                leaf, light = greens[i % 3]
                k.blob(k.rand(1.0, 1.25), leaf, detail=2, rough=0.28, squash=(1.3, 1.3, 0.52),
                       x=math.cos(a) * 4.35 * CROWN_SX, y=math.sin(a) * 4.35 * CROWN_SY, z=6.5 + k.rand(-0.08, 0.08), rz=a, top=light,
                       shade=(0.76, 1.08))
            for lx, ly, r in ((-0.9, 2.2, 0.8), (1.2, 2.6, 0.7), (-3.4, -1.5, 0.6), (3.5, -1.3, 0.65)):
                k.blob(r, "#6fbd58", detail=1, rough=0.3, squash=(1.3, 1.3, 0.4), x=lx, y=ly, z=CROWN_Z + 0.05, top="#a8dc7e")

            # Les nids et leurs œufs.
            nest(k, 0.2, -1.4, CROWN_Z, 1.5,
                 ((-0.58, -0.25, 1.0, 0.0, -0.22), (0.56, -0.3, 0.92, -0.12, 0.26), (0.02, 0.5, 1.1, 0.1, 0.0)), SPECK_BLUE)
            nest(k, -2.75, 0.4, CROWN_Z, 1.15, ((-0.35, -0.1, 0.9, 0.0, -0.2), (0.4, 0.1, 0.82, 0.1, 0.3)), SPECK_RUST)
            nest(k, 2.75, 0.8, CROWN_Z, 1.12, ((0.36, -0.1, 0.88, -0.1, 0.24), (-0.36, 0.12, 0.8, 0.0, -0.3)), SPECK_RUST)

        # La tribu : une plateforme de planches, une porte dans le tronc, un auvent de paille.
        pz = 2.0
        with k.at(0.0, -1.25, pz):
            k.box(2.3, 1.4, 0.13, PLANK, y=-0.5, shade=(0.92, 1.08))
            for px in (-0.4, 0.4):
                k.box(0.04, 1.42, 0.14, BARK_DARK, x=px, y=-0.5, shade=(1, 1))
            for sx in (-1, 1):
                k.tube([(sx * 0.9, -1.0, 0.0), (sx * 0.65, 0.1, -1.2)], 0.08, BARK_DARK, seg=4)
                k.box(0.08, 0.08, 0.55, BARK_DARK, x=sx * 1.08, y=-1.13, z=0.1)
            k.box(0.08, 0.08, 0.55, BARK_DARK, x=-0.1, y=-1.13, z=0.1)
            k.tube([(-1.08, -1.13, 0.6), (-0.1, -1.13, 0.6)], 0.045, ROPE, seg=4)
            k.tube([(-1.08, -1.13, 0.6), (-1.08, 0.0, 0.6)], 0.045, ROPE, seg=4)
            k.tube([(1.08, -1.13, 0.6), (1.08, 0.0, 0.6)], 0.045, ROPE, seg=4)
            # Le porche et la porte.
            k.box(1.0, 0.66, 1.3, BARK_LIGHT, y=-0.12, z=0.1)
            k.box(0.56, 0.08, 0.98, BARK_DARK, y=-0.47, z=0.12)
            k.ball(0.055, STRAW, x=0.16, y=-0.52, z=0.56, shade=(1, 1))
            k.cone(0.92, 0.6, STRAW, seg=7, y=-0.22, z=1.38, s=(1, 0.85, 1), top=STRAW_LIGHT)
            # Une lanterne sur le poteau du coin.
            k.ball(0.12, "window", x=1.08, y=-1.13, z=0.76, bucket="glow")
        # Les échelles de corde : de la plateforme au sol, et de la cime au sol.
        ladder(k, (0.72, -2.42, pz + 0.1), (0.8, -2.9, gz(0.8, -2.9) - 0.1))
        ladder(k, (-3.4, -1.9, 6.4), (-3.4, -1.9, gz(-3.4, -1.9) - 0.1), width=0.55)
    k.reserve(TX, TY, 3.0)


def hut(k, x, y, s=1.0, rz=0.0, wall=TERRA, band=CREAM):
    """Hutte ronde, toit conique de paille."""
    with k.at(x, y, s=s, rz=rz):
        k.cyl(0.55, 0.6, 1.3, wall, seg=8, z=-0.3)
        k.cyl(0.6, 0.61, 0.12, band, seg=8, z=0.36, shade=(1, 1))
        k.lathe([(0.84, 0.85), (0.78, 0.98), (0.42, 1.5), (0.13, 1.9), (0, 2.05)], STRAW, seg=8, top=STRAW_LIGHT, shade=(0.8, 1.08))
        k.box(0.3, 0.1, 0.56, BARK_DARK, y=-0.57)
    k.reserve(x, y, 0.95 * s)


def totem(k, x, y, s=1.0, rz=0.0, wing=TEAL, body=TERRA):
    """Totem de bois sculpté : des formes empilées, deux ailes de planche."""
    with k.at(x, y, s=s, rz=rz):
        k.cyl(0.2, 0.25, 0.55, BARK_DARK, seg=6, z=-0.2)
        k.box(0.44, 0.38, 0.4, body, z=0.35)
        k.cyl(0.17, 0.17, 0.28, CREAM, seg=6, z=0.75)
        k.box(0.4, 0.34, 0.4, "wood", z=1.03)
        for sx in (-1, 1):
            k.box(0.62, 0.1, 0.24, wing, x=sx * 0.45, z=1.12, ry=-sx * 0.35, top=STRAW)
        k.cyl(0.14, 0.2, 0.26, STRAW, seg=6, z=1.43)
        k.box(0.3, 0.3, 0.26, wing, z=1.69, rz=math.pi / 4)
        k.cone(0.2, 0.42, body, seg=4, z=1.95)
    k.reserve(x, y, 0.5 * s)


def feather(k, x, y, h=3.0, color="#e04a35", tip=CREAM, rz=0.0, lean=0.2):
    """Plume géante plantée dans le sol : une hampe claire, des barbes de couleur, la pointe d'une autre teinte."""
    with k.at(x, y, rz=rz, ry=lean):
        sections, spine = [], [(0, 0, -0.3)]
        steps = 5
        for i in range(steps + 1):
            t = i / steps
            z = h * (0.3 + 0.7 * t)
            w = 0.03 + 0.5 * math.sin(math.pi * t ** 0.8) ** 0.75
            cx = 0.3 * t * t
            th = 0.06
            if i in (0, 3, steps):
                spine.append((cx, 0, z))
            sections.append([(cx - w, 0, z - w * 0.7), (cx - w * 0.4, -th, z - w * 0.28), (cx + w * 0.4, -th, z - w * 0.28),
                             (cx + w, 0, z - w * 0.7), (cx + w * 0.4, th, z - w * 0.28), (cx - w * 0.4, th, z - w * 0.28)])
        k.loft(sections, color, cap=(tip, 0.74), shade=(0.92, 1.06))
        k.tube(spine, [0.07] * (len(spine) - 1) + [0.03], CREAM, seg=4, shade=(1, 1))
    k.reserve(x, y, 0.5)


def parasol(k, x, y, s=1.0, leaf="#4c9f4a", light="#a9d667"):
    """Petit arbre de savane, à la cime en ombrelle."""
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        k.tube([(0, 0, -0.15), (0.1, 0, 0.55), (0.02, 0, 1.15)], [0.12, 0.09, 0.07], BARK, seg=5)
        k.blob(0.8, leaf, detail=1, rough=0.25, squash=(1.25, 1.25, 0.32), z=1.3, top=light)


def tuft(k, x, y, s=1.0):
    """Touffe d'herbe sèche."""
    for i in range(3):
        a = i / 3 * TAU + k.rand(0, 1.0)
        k.cone(0.09 * s, k.rand(0.4, 0.6) * s, STRAW, seg=4, x=x + math.cos(a) * 0.1 * s, y=y + math.sin(a) * 0.1 * s, z=-0.04,
               rx=k.rand(-0.25, 0.25), ry=k.rand(-0.25, 0.25), top=STRAW_LIGHT)


def build(k):
    k.ground(7.2, 1.25, "#bcc45e", shore="sand", cliff="#c06a44", strata=TERRA_DARK, coves=[(COVE, 0.62)], patch="#62a852",
             hills=[(TX, TY, 0.55, 3.0)], amp=(0.05, 0.07, 0.045), phase=(1.3, 3.3, 5.2))

    great_tree(k)

    # Le village : des huttes rondes autour d'une place et de son foyer.
    cx, cy = -0.9, -3.3
    patch(k, cx, cy, 1.15, "sandDeep", seg=9)
    for i in range(6):
        a = i / 6 * TAU
        k.blob(0.13, "rock", detail=1, rough=0.3, x=cx + math.cos(a) * 0.3, y=cy + math.sin(a) * 0.3, z=0.07)
    k.cone(0.16, 0.34, "roofOrange", seg=5, x=cx, y=cy, z=0.05, bucket="glow")
    k.reserve(cx, cy, 1.2)
    bx, by = k.point(COVE, 0.8)
    hut(k, -3.0, -2.6, s=1.1, rz=0.5)
    hut(k, -2.4, -4.8, s=0.95, rz=0.3, wall="#d98a4f", band=TEAL)
    hut(k, 0.2, -5.3, s=0.9, rz=-0.1)
    hut(k, 1.6, -3.0, s=1.05, rz=-0.5, wall="#d98a4f")
    hut(k, -4.7, -0.5, s=0.95, rz=0.9, band=TEAL)
    hut(k, 3.8, -0.3, s=1.0, rz=-0.8)

    # Totems, plumes géantes plantées en bornes.
    totem(k, -2.0, -0.9, s=1.15, rz=0.15)
    totem(k, 2.3, -1.1, s=1.15, rz=-0.2, wing="#e8843a", body=TEAL)
    totem(k, bx - 1.2, by + 1.3, s=1.0, rz=-COVE * 0.5, wing=TEAL)
    feather(k, -4.6, -3.3, h=3.1, color="#e04a35", rz=0.25, lean=0.22)
    feather(k, 5.0, -1.9, h=2.9, color="#27a39a", rz=-0.3, lean=-0.2)
    feather(k, 2.0, -5.1, h=2.6, color="#3f7fd0", rz=0.15, lean=0.18)
    feather(k, -5.6, -1.2, h=2.8, color="#f08a2c", tip="#3b3b4a", rz=0.4, lean=0.25)
    k.reserve(-5.6, -1.2, 1.0)

    # La plage : une pirogue tirée sur le sable.
    px, py = k.point(COVE, 1.0)
    boat(k, px - 0.2, py + 0.1, rz=COVE + 0.9, s=1.0, hull=BARK_DARK, mast=False, trim="wood")
    k.reserve(bx, by, 1.2)

    # Savane et jungle.
    leaves = (("leafDark", "leaf"), ("#2f7a4d", "#63b85c"), ("#3f9a5e", "#9bd266"), ("grassDeep", "grassLight"))
    seen = (-2.7, 2.7)
    k.scatter(9, 3.2, 6.6, 1.0,
              lambda x, y, i: tree(k, x, y, s=k.rand(0.9, 1.4), leaf=leaves[i % 4][0], top=leaves[i % 4][1], trunk=BARK), sector=seen)
    k.scatter(5, 4.0, 6.7, 0.9, lambda x, y, i: palm(k, x, y, s=k.rand(1.0, 1.3), lean=k.rand(0.2, 0.5), leaf="#3f9a5e"), margin=0.04,
              sector=seen)
    k.scatter(5, 3.2, 6.4, 1.2, lambda x, y, i: parasol(k, x, y, s=k.rand(0.9, 1.25)), sector=seen)
    k.scatter(7, 1.5, 6.5, 0.6, lambda x, y, i: bush(k, x, y, s=k.rand(0.7, 1.2), leaf="leafDark" if i % 2 else "#4c9f4a"), sector=seen)
    k.scatter(9, 1.5, 6.5, 0.5, lambda x, y, i: tuft(k, x, y, s=k.rand(0.9, 1.4)), sector=seen)
    # Le fond de l'île, sous la cime : quelques ombrelles et buissons.
    behind = (2.7, TAU - 2.7)
    k.scatter(4, 3.4, 6.5, 1.3, lambda x, y, i: parasol(k, x, y, s=k.rand(1.0, 1.3), leaf="#3a8c4c", light="#7cc35a"), sector=behind)
    k.scatter(5, 3.2, 6.5, 0.8, lambda x, y, i: bush(k, x, y, s=k.rand(0.8, 1.3), leaf="leafDark" if i % 2 else "#4c9f4a"), sector=behind)
    k.scatter(3, 2.5, 6.2, 0.8, lambda x, y, i: rock(k, x, y, s=k.rand(0.5, 0.9), color="rockWarm"), sector=seen)
    palm(k, bx + 1.0, by + 1.3, s=1.25, lean=0.45, rz=-0.4, leaf="#3f9a5e")
    palm(k, bx - 1.5, by - 0.2, s=1.1, lean=0.4, rz=3.6, leaf="#3f9a5e")

    # Rochers au pied de la falaise.
    for a in (2.1, 3.0, 3.8, 4.7, 5.6):
        x, y = k.point(a, 1.05)
        rock(k, x, y, s=k.rand(0.9, 1.5), color="#b9744e", ground=False, z=-0.1)
