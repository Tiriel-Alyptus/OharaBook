"""Tequila Wolf : un tronçon du pont colossal bâti depuis des siècles sur une mer glacée — arches géantes, ville de pierre sous la neige sur le tablier, et le bout du chantier avec son cintre, ses échafaudages et sa grue."""

import math

from lib import arc, loft_piece
from motifs import chevron_piece, flag

CAMERA = {"zoom": 0.92, "look": 3.4}

STONE = "#8298c6"
STONE_DARK = "#45588c"
STONE_LIGHT = "#d6e2f4"
LEDGE = "#b7c6e2"
COURSE = "#6a7fb2"
ROCK = "#505c7a"
ROCK_TOP = "#76839f"
ICE = "#aee0f5"
ICICLE = "#d4f0fb"
ROAD = "#b4c2da"
WOOD = "#a9713f"
WOOD_LIGHT = "#cf9a5c"
WOOD_DARK = "#6a4229"
ROPE = "#d9c8a0"

ROT = -0.2  # le pont file en biais : le bout du chantier vient vers le lecteur
R = 1.4  # rayon des arches
PIER = 1.1  # largeur d'une pile
X0 = -6.6  # coupe du pont, à gauche (dans la retombée d'une arche)
SPRING = 3.1  # naissance des arches
DECK = 5.1  # dessous de la corniche
TOP = DECK + 0.3  # dessus du tablier enneigé
HW = 1.5  # demi-largeur du pont
PIERS = [X0 + 0.5 + PIER / 2 + i * (2 * R + PIER) for i in range(4)]  # la dernière n'est qu'à moitié montée
BUILT = 1.1  # part de la dernière arche déjà maçonnée (angle depuis sa naissance)
XE = PIERS[2] + PIER / 2 + R - R * math.cos(BUILT)  # fin de la maçonnerie, côté chantier


def taper(w0, d0, w1, d1, h):
    """Bloc à fruit : rectangle w0 × d0 à la base, w1 × d1 au sommet."""
    def rect(w, d, z):
        return [(-w / 2, -d / 2, z), (w / 2, -d / 2, z), (w / 2, d / 2, z), (-w / 2, d / 2, z)]
    return loft_piece([rect(w0, d0, 0), rect(w1, d1, h)])


def beam(k, a, b, r=0.05, color=WOOD):
    k.tube([a, b], r, color, seg=4)


def arch_span(k, xc, t0=0.0, t1=math.pi, steps=10):
    """Voûte et ses écoinçons, de la naissance jusqu'à la corniche ; t = 0 à gauche, π à droite."""
    sections = []
    for i in range(steps + 1):
        t = t0 + (t1 - t0) * i / steps
        x, z = xc - R * math.cos(t), SPRING + R * math.sin(t)
        sections.append([(x, -HW, z), (x, HW, z), (x, HW, DECK), (x, -HW, DECK)])
    k.add(loft_piece(sections), STONE_DARK, top=STONE, shade=(0.8, 1.04))
    # Le bandeau de claveaux, côté lecteur.
    k.tube(arc(xc, -HW - 0.01, SPRING, R + 0.02, math.pi - t0, math.pi - t1, steps=max(3, steps)), 0.11, STONE_LIGHT, seg=4)


def pier(k, x, full=True, rock=1.0):
    """Pile : écueil, fût à fruit, avant-becs coiffés de neige. `rock` : largeur relative de l'écueil."""
    with k.at(x, 0):
        k.massif([(1.75, -0.5), (1.6, 0.15), (1.3, 0.62), (0.95, 0.95), (0, 1.02)], ROCK, seg=10, rough=0.2, s=(rock, 1.75 / rock ** 0.5, 1.0),
                 top=ROCK_TOP)
        for sx, sy, r in ((-0.95, -1.75, 0.46), (0.95, -2.3, 0.4), (1.0, 1.5, 0.46), (-0.85, 2.3, 0.4)):
            k.blob(r, "snow", detail=1, rough=0.2, squash=(1.2, 1.2, 0.4), x=sx * rock, y=sy, z=0.62, shade=(0.9, 1.04))
        k.add(taper(1.45, 3.9, PIER, 3.5, SPRING + 0.4), STONE_DARK, z=-0.4, top=STONE)
        k.box(PIER + 0.14, 3.64, 0.18, STONE_LIGHT, z=SPRING - 0.09)
        if full:
            k.box(PIER, 3.5, DECK - SPRING, STONE, z=SPRING, shade=(0.9, 1.04))
            k.box(0.16, 0.06, 0.46, "window", y=-1.75, z=SPRING + 0.75, bucket="glow")
            # Quelques pierres en relief sur le parement, pour l'échelle.
            for sx, sy, sz, color in ((-0.28, -1.75, SPRING + 0.3, LEDGE), (0.26, -1.75, SPRING + 1.5, COURSE),
                                      (-PIER / 2 - 0.34, -HW, DECK - 0.78, COURSE), (PIER / 2 + 0.36, -HW, DECK - 0.52, LEDGE),
                                      (PIER / 2 + 0.3, -HW, DECK - 0.95, COURSE)):
                k.box(0.36, 0.07, 0.2, color, x=sx, y=sy, z=sz, shade=(0.95, 1.03))
        for rz in (0.0, math.pi):
            with k.at(0, 0, rz=rz):
                with k.at(0, -1.8):
                    k.prism([(-0.6, 0.1), (0.6, 0.1), (0, -0.8)], 2.3, STONE_DARK, z=-0.4, top=STONE)
                    k.add(loft_piece([[(-0.62, 0.1, 0), (0.62, 0.1, 0), (0, -0.83, 0)], [(-0.48, 0.1, 0.6), (0.48, 0.1, 0.6), (0, 0.02, 0.6)]]),
                          "snow", z=1.9, shade=(0.9, 1.04))


def floe(k, x, y, r):
    """Plaque de glace à la dérive."""
    rz, seg = k.rand(0, math.tau), 5 + int(k.rand(0, 2.99))
    k.cyl(r * 0.9, r, 0.16, ICE, seg=seg, x=x, y=y, z=-0.05, rz=rz, s=(1, 0.78, 1), shade=(0.8, 1.0))
    k.cyl(r * 0.66, r * 0.76, 0.07, "snow", seg=seg, x=x, y=y, z=0.1, rz=rz, s=(1, 0.78, 1), shade=(0.95, 1.05))


def stone_house(k, x, y, w=1.05, d=0.8, h=0.62, trim="roofBlue", wall=STONE_LIGHT, rz=0.0, floors=1):
    """Maison de pierre : rive de toit colorée, neige par-dessus, fenêtres allumées."""
    over, rh, f = 0.1, 0.52, 0.74
    hh = h * floors
    with k.at(x, y, z=TOP, rz=rz):
        k.box(w, d, hh + 0.15, wall, z=-0.15)
        k.gable(w, d, rh * d / (d + 2 * over), wall, z=hh)
        k.add(chevron_piece(w + 2 * over, d + 2 * over, rh, 0.09), trim, z=hh - 0.07, shade=(0.86, 1.1))
        k.add(chevron_piece(w + 2 * over - 0.14, (d + 2 * over) * f, rh * f, 0.12), "snow", z=hh - 0.07 + rh * (1 - f) + 0.06,
              shade=(0.9, 1.05))
        k.box(0.18, 0.05, 0.34, WOOD_DARK, x=-w * 0.2, y=-d / 2)
        for i in range(floors):
            k.box(0.18, 0.05, 0.2, "window", x=w * 0.2, y=-d / 2, z=0.26 + i * h, bucket="glow")
            if i:
                k.box(0.18, 0.05, 0.2, "window", x=-w * 0.2, y=-d / 2, z=0.26 + i * h, bucket="glow")
        k.box(0.05, 0.18, 0.2, "window", x=w / 2, z=0.26 + (floors - 1) * h, bucket="glow")
        k.box(0.15, 0.15, 0.5, STONE_DARK, x=w * 0.28, y=d * 0.16, z=hh + rh * 0.4)
        k.box(0.2, 0.2, 0.07, "snow", x=w * 0.28, y=d * 0.16, z=hh + rh * 0.4 + 0.5)


def watchtower(k, x, y, r=0.5, h=2.4, trim="roofBlue", banner=None):
    """Tour de guet ronde : encorbellement, toit pointu coiffé de neige."""
    with k.at(x, y, z=TOP):
        k.cyl(r * 0.88, r, h + 0.15, STONE, seg=8, z=-0.15, top=STONE_LIGHT)
        k.cyl(r * 1.1, r * 0.95, 0.22, STONE_LIGHT, seg=8, z=h)
        k.cyl(r * 0.62, r * 1.16, r, trim, seg=8, z=h + 0.22, shade=(0.86, 1.1))
        k.cone(r * 0.74, r * 1.35, "snow", seg=8, z=h + 0.22 + r * 0.82, shade=(0.9, 1.05))
        for zz in (h * 0.42, h * 0.76):
            k.box(0.15, 0.06, 0.3, "window", y=-r * 0.93, z=zz, bucket="glow")
        k.box(0.06, 0.15, 0.3, "window", x=r * 0.9, z=h * 0.76, bucket="glow")
        if banner:
            flag(k, 0, 0, h=0.85, color=banner, z=h + 0.22 + r * 2.05, ground=False)


def blocks(k, x, y, z, n=4, s=1.0):
    """Tas de pierres de taille."""
    spots = [(0, 0, 0), (0.46, 0.05, 0), (0.22, 0.42, 0), (0.2, 0.08, 0.3), (-0.3, 0.4, 0), (0.6, 0.5, 0)]
    with k.at(x, y, z=z, s=s, rz=k.rand(-0.3, 0.3)):
        for i, (bx, by, bz) in enumerate(spots[:n]):
            k.box(0.4, 0.34, 0.3, STONE_LIGHT, x=bx, y=by, z=bz, rz=k.rand(-0.2, 0.2), shade=(0.84, 1.04))
            if bz or i % 2:
                k.box(0.34, 0.28, 0.05, "snow", x=bx, y=by, z=bz + 0.3)


def crane(k, x, y):
    """Grue de chantier à roue : mât, flèche, haubans, et un bloc au bout du câble."""
    with k.at(x, y, z=TOP):
        k.box(1.5, 0.95, 0.12, WOOD_DARK, x=-0.15)
        k.box(0.2, 0.2, 3.3, WOOD, z=0.1)
        # La roue à écureuil et son treuil.
        k.cyl(0.62, 0.62, 0.34, WOOD_LIGHT, seg=10, x=-0.6, y=0.17, z=0.78, rx=math.pi / 2, shade=(0.85, 1.05))
        k.cyl(0.14, 0.14, 0.46, WOOD_DARK, seg=6, x=-0.6, y=0.23, z=0.78, rx=math.pi / 2)
        for sy in (-0.3, 0.3):
            k.box(0.1, 0.08, 0.82, WOOD_DARK, x=-0.6, y=sy, z=0.1)
        tip = (2.1, 0, 3.75)
        k.tube([(0.1, 0, 0.5), tip], 0.1, WOOD, seg=5)
        beam(k, (0, 0, 2.2), (1.05, 0, 2.1), 0.06, WOOD_DARK)
        beam(k, (0, 0, 3.35), tip, 0.03, ROPE)
        beam(k, (0, 0, 3.35), (-0.85, 0, 0.12), 0.03, ROPE)
        beam(k, tip, (2.1, 0, 1.55), 0.028, ROPE)
        k.box(0.14, 0.14, 0.14, WOOD_DARK, x=2.1, z=1.45)
        k.box(0.58, 0.5, 0.4, STONE_LIGHT, x=2.1, z=1.06, shade=(0.84, 1.04))


def centering(k, xc):
    """Le cintre de bois de l'arche en construction, et la voûte commencée dessus."""
    arch_span(k, xc, 0.0, BUILT, steps=4)
    # Pierres d'attente au bout de la maçonnerie.
    for by, bz, bl in ((-1.05, DECK - 0.65, 0.5), (0.1, DECK - 0.45, 0.34), (0.95, DECK - 0.68, 0.6), (-0.4, DECK - 0.78, 0.26)):
        k.box(bl, 0.7, 0.22, STONE_LIGHT, x=XE + bl / 2 - 0.08, y=by, z=bz, shade=(0.84, 1.04))
    rr = R - 0.1
    for y in (-1.3, 1.3):
        k.tube(arc(xc, y, SPRING, rr, 0, math.pi, steps=8), 0.075, WOOD, seg=4)
        beam(k, (xc - R + 0.03, y, SPRING + 0.02), (xc + R - 0.03, y, SPRING + 0.02), 0.07, WOOD_DARK)
        for a in (math.pi / 4, math.pi / 2, 3 * math.pi / 4):
            beam(k, (xc, y, SPRING), (xc + rr * math.cos(a), y, SPRING + rr * math.sin(a)), 0.05, WOOD_DARK)
    # Les couchis, là où la pierre n'est pas encore posée.
    for deg in (12, 34, 56, 78, 100):
        a = math.radians(deg)
        k.box(0.4, 2.9, 0.06, WOOD_LIGHT, x=xc + (rr + 0.06) * math.cos(a), z=SPRING + (rr + 0.06) * math.sin(a), ry=math.pi / 2 - a,
              shade=(0.9, 1.05))


def scaffold(k, x):
    """Échafaudage autour de la pile en cours de montage."""
    xs, ys, top = (x - 0.8, x + 0.8), (-2.1, 2.1), DECK + 0.2
    lo, mid, hi = 1.6, SPRING + 0.15, DECK - 0.15
    for px in xs:
        for py in ys:
            k.box(0.11, 0.11, top + 0.3, WOOD, x=px, y=py, z=-0.3)
    for z in (lo, mid, hi):
        for py in ys:
            beam(k, (xs[0] - 0.15, py, z), (xs[1] + 0.15, py, z), 0.05)
        for px in xs:
            beam(k, (px, ys[0] - 0.15, z), (px, ys[1] + 0.15, z), 0.05)
    # Croix de contreventement, côté lecteur et côté droit.
    for z0, z1 in ((lo, mid), (mid, hi)):
        beam(k, (xs[0], ys[0], z0), (xs[1], ys[0], z1), 0.04, WOOD_DARK)
        beam(k, (xs[1], ys[0], z0), (xs[0], ys[0], z1), 0.04, WOOD_DARK)
    beam(k, (xs[1], ys[0], lo), (xs[1], ys[1], mid), 0.04, WOOD_DARK)
    beam(k, (xs[1], ys[1], mid), (xs[1], ys[0], hi), 0.04, WOOD_DARK)
    # Passerelles de planches.
    k.box(1.9, 0.5, 0.07, WOOD_LIGHT, x=x, y=-2.08, z=mid + 0.03, shade=(0.9, 1.05))
    k.box(1.9, 0.5, 0.07, WOOD_LIGHT, x=x, y=2.08, z=mid + 0.03, shade=(0.9, 1.05))
    k.box(1.9, 0.7, 0.07, WOOD_LIGHT, x=x, y=1.75, z=hi + 0.03, shade=(0.9, 1.05))
    k.box(1.6, 0.56, 0.06, "snow", x=x, y=1.75, z=hi + 0.1)
    # Échelle.
    for sx in (-0.14, 0.14):
        beam(k, (x + 0.3 + sx, -2.42, lo), (x + 0.3 + sx, -2.32, mid + 0.1), 0.025, WOOD_DARK)


def build(k):
    k.footprint(7.5)

    with k.at(0, 0, rz=ROT):
        # Les piles sur leurs écueils ; la dernière s'arrête à la naissance de l'arche.
        for i, x in enumerate(PIERS):
            pier(k, x, full=i < 3, rock=1.0 if i < 3 else 0.72)

        # Les arches : une retombée à la coupe, deux arches entières, une commencée sur son cintre.
        spans = [PIERS[i] + PIER / 2 + R for i in range(3)]
        xc = PIERS[0] - PIER / 2 - R
        arch_span(k, xc, math.acos((xc - X0) / R), math.pi, steps=3)
        for x in spans[:2]:
            arch_span(k, x)
        centering(k, spans[2])

        # Le tablier : corniche sur modillons, neige, chaussée, parapets.
        length, xm = XE - X0, (X0 + XE) / 2
        k.box(length, 2 * HW + 0.64, 0.22, LEDGE, x=xm, z=DECK, shade=(0.86, 1.02))
        n = 24
        for i in range(n):
            k.box(0.16, 0.2, 0.2, STONE, x=X0 + (i + 0.5) * length / n, y=-HW - 0.18, z=DECK - 0.2)
        k.box(length - 0.02, 2 * HW + 0.5, 0.08, "snow", x=xm, z=DECK + 0.22, shade=(0.96, 1.04))
        k.box(length - 0.02, 0.56, 0.1, ROAD, x=xm, y=0.05, z=DECK + 0.22, shade=(1, 1))
        for sy in (-1, 1):
            k.box(length, 0.16, 0.34, STONE, x=xm, y=sy * (HW + 0.22), z=DECK + 0.2)
            k.box(length, 0.22, 0.07, "snow", x=xm, y=sy * (HW + 0.22), z=DECK + 0.54)
        # Glaçons sous la corniche et sous les voûtes.
        for i in range(n):
            if i % 3 != 1:
                k.cone(0.06, k.rand(0.3, 0.6), ICICLE, seg=4, x=X0 + (i + 0.1) * length / n, y=-HW - 0.3, z=DECK, rx=math.pi,
                       shade=(1, 1))
        for xc in spans[:2]:
            for dx in (-0.3, 0.05, 0.35):
                k.cone(0.07, k.rand(0.35, 0.7), ICICLE, seg=4, x=xc + dx, y=-HW + 0.12, z=SPRING + R * math.cos(dx / R) + 0.02,
                       rx=math.pi, shade=(1, 1))
        # Lanternes sur le parapet, au droit des piles.
        for x in PIERS[:3]:
            k.box(0.26, 0.26, 0.5, STONE_LIGHT, x=x, y=-HW - 0.22, z=DECK + 0.2)
            k.box(0.17, 0.17, 0.2, "window", x=x, y=-HW - 0.22, z=DECK + 0.7, bucket="glow")
            k.cone(0.2, 0.22, "snow", seg=4, x=x, y=-HW - 0.22, z=DECK + 0.9, rz=math.pi / 4)

        # La ville sur le pont : un rang de maisons devant, un rang plus haut derrière, la rue entre les deux.
        front = ((-5.9, "roofBlue", "#dfe6f2"), (-4.45, "#b5473f", "#cfd9ea"), (-3.05, "roofTeal", "#e6dccb"),
                 (-1.6, "roofBlue", "#d6dfee"), (-0.15, "#b5473f", "#e3e8f2"))
        for x, trim, wall in front:
            stone_house(k, x, -0.86, w=k.rand(0.98, 1.12), trim=trim, wall=wall, rz=k.rand(-0.06, 0.06))
        back = ((-5.75, "roofTeal", "#d3dcec", 2), (-4.2, "roofBlue", "#e6dccb", 1), (-1.2, "#b5473f", "#dfe6f2", 2),
                (0.35, "roofBlue", "#cfd9ea", 1))
        for x, trim, wall, floors in back:
            stone_house(k, x, 0.92, w=1.15, d=0.85, trim=trim, wall=wall, floors=floors, rz=k.rand(-0.05, 0.05))
        watchtower(k, -2.7, 0.95, r=0.52, h=2.5, trim="roofBlue", banner="roofRed")
        watchtower(k, 1.5, 1.05, r=0.4, h=1.7, trim="#b5473f")

        # Le chantier : grue, pierres de taille, pile inachevée sous son échafaudage.
        crane(k, PIERS[2], 0.2)
        blocks(k, 0.95, -1.15, TOP, n=6)
        blocks(k, 2.8, -1.1, TOP, n=3)
        scaffold(k, PIERS[3])
        k.box(PIER - 0.1, 2.2, 0.3, STONE, x=PIERS[3], y=0.3, z=SPRING + 0.08, shade=(0.88, 1.04))
        blocks(k, PIERS[3] - 0.3, -1.1, SPRING + 0.08, n=4)
        k.box(0.9, 1.0, 0.06, "snow", x=PIERS[3], y=0.6, z=SPRING + 0.38)

        # La mer gelée : plaques de glace à la dérive, deux petits icebergs.
        for x, y, r in ((-6.0, -3.3, 0.6), (-3.3, -3.0, 0.75), (-2.3, -4.4, 0.45), (0.3, -3.2, 0.62), (1.5, -4.5, 0.42),
                        (3.9, -3.1, 0.7), (5.0, -4.2, 0.4), (-4.4, 3.4, 0.6), (-0.3, 3.7, 0.7), (3.6, 3.3, 0.55),
                        (-3.6, 0.2, 0.6), (0.3, -0.5, 0.5), (4.2, 0.2, 0.55), (-5.3, -4.3, 0.38)):
            floe(k, x, y, r)
        k.blob(0.75, ICE, detail=1, rough=0.32, squash=(1.15, 1.0, 0.95), x=-1.2, y=-4.9, z=0.2, top="snow", shade=(0.8, 1.05))
        k.blob(0.5, ICE, detail=1, rough=0.32, squash=(1.1, 1.0, 0.8), x=2.9, y=-5.0, z=0.1, top="snow", shade=(0.8, 1.05))
