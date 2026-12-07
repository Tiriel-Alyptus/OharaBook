"""Jaya — Mock Town : un port pirate de planches au creux d'une baie en croissant, bâtisses de guingois, pontons et navires à l'ancre, la jungle derrière."""

import math

from lib import loft_piece
from motifs import bush, chevron_piece, crates, dock, hull_piece, palm, rock, tree

PLANKS = ("#a8703f", "#8b5a3c", "#c08a52", "#6f4a34", "#b5653a", "#9a7a4e")
ROOFS = ("roofRed", "roofTeal", "#d8a83e", "roofDark", "roofOrange", "#7d5aa6", "roofBlue")
SAIL = "#ecdcae"


def shack(k, x, y, w=1.3, d=1.1, h=0.9, wall=0, roof=0, rz=0.0, lean=0.0, s=1.0, kind="gable", stilts=0.0, sign=None,
          pipe=True):
    """Bâtisse de planches, penchée (`lean`) ; `kind` : gable, shed (un seul pan) ou flat."""
    wall_i = wall
    wall = PLANKS[wall % len(PLANKS)]
    roof = ROOFS[roof % len(ROOFS)]
    with k.at(x, y, rz=rz, s=s):
        if stilts:
            for sx in (-1, 1):
                for sy in (-1, 1):
                    k.cyl(0.06, 0.06, stilts + 0.5, "woodDark", seg=5, x=sx * (w / 2 - 0.1), y=sy * (d / 2 - 0.1), z=-0.5)
            k.box(w + 0.3, d + 0.3, 0.08, "wood", z=stilts - 0.04)
        with k.at(0, 0, stilts, ry=lean):
            k.box(w, d, h + (0.0 if stilts else 0.4), wall, z=0.0 if stilts else -0.4)
            # Planches de renfort, porte, fenêtre.
            k.box(w + 0.05, d + 0.05, 0.07, "woodDark", z=h * 0.52)
            k.box(0.24, 0.05, 0.42, "woodDark", x=-w * 0.2, y=-d / 2)
            k.box(0.2, 0.05, 0.2, "window", x=w * 0.22, y=-d / 2, z=h * 0.55, bucket="glow")
            if kind == "gable":
                k.gable(w, d, 0.5, wall, z=h)
                k.add(chevron_piece(w + 0.3, d + 0.34, 0.62), roof, z=h - 0.08, shade=(0.84, 1.1))
                # Une planche de fortune clouée sur le pan de devant.
                slope = math.atan2(0.62, (d + 0.34) / 2)
                k.box(0.34, 0.3, 0.05, PLANKS[(wall_i + 2) % len(PLANKS)], x=w * 0.22, y=-(d + 0.34) / 4, z=h + 0.3, rx=slope)
            elif kind == "shed":
                run = d + 0.3
                k.add(loft_piece([[(-w / 2 - 0.12, -run / 2, h), (-w / 2 - 0.12, run / 2, h), (-w / 2 - 0.12, run / 2, h + 0.55)],
                                  [(w / 2 + 0.12, -run / 2, h), (w / 2 + 0.12, run / 2, h), (w / 2 + 0.12, run / 2, h + 0.55)]]),
                      roof, shade=(0.84, 1.1))
            else:
                k.box(w + 0.16, d + 0.16, 0.1, roof, z=h)
                k.box(0.3, 0.3, 0.3, "wood", x=w * 0.2, y=d * 0.1, z=h + 0.1, rz=0.4)
            if pipe:
                k.cyl(0.06, 0.06, 0.7, "steel", seg=5, x=-w * 0.28, y=d * 0.2, z=h + 0.15, ry=-0.15)
            if sign:
                # Enseigne nue, suspendue à une potence.
                k.box(0.07, 0.5, 0.07, "woodDark", x=w * 0.3, y=-d / 2 - 0.2, z=h * 0.95)
                k.box(0.05, 0.36, 0.26, sign, x=w * 0.3, y=-d / 2 - 0.26, z=h * 0.62)
    k.reserve(x, y, max(w, d) * s * 0.7)


def tavern(k, x, y, s=1.0, rz=0.0):
    """La grande taverne : trois étages empilés de travers, toits dépareillés, une vigie et son pavillon."""
    with k.at(x, y, rz=rz, s=s):
        # Rez-de-chaussée, sa galerie couverte.
        k.box(2.5, 1.9, 1.5, PLANKS[0], z=-0.4)
        k.box(2.56, 1.96, 0.08, "woodDark", z=0.55)
        k.add(loft_piece([[(-1.5, -1.75, 1.0), (-1.5, -0.9, 1.0), (-1.5, -0.9, 1.34)],
                          [(1.5, -1.75, 1.0), (1.5, -0.9, 1.0), (1.5, -0.9, 1.34)]]), "roofRed", shade=(0.88, 1.08))
        for px in (-1.35, -0.45, 0.45, 1.35):
            k.cyl(0.05, 0.05, 1.05, "woodDark", seg=5, x=px, y=-1.62)
        k.box(0.46, 0.06, 0.62, "woodDark", y=-0.95)
        for wx in (-0.85, 0.85):
            k.box(0.3, 0.06, 0.3, "window", x=wx, y=-0.95, z=0.42, bucket="glow")
        # Premier étage, décalé et penché.
        with k.at(-0.12, 0.05, 1.1, rz=0.1, ry=0.05):
            k.box(2.0, 1.55, 1.15, PLANKS[2])
            k.box(2.3, 1.85, 0.1, "#d8a83e", z=1.15)
            k.box(2.06, 1.6, 0.07, "woodDark", z=0.55)
            for wx in (-0.6, 0, 0.6):
                k.box(0.24, 0.06, 0.3, "window", x=wx, y=-0.78, z=0.5, bucket="glow")
            # Balcon.
            k.box(1.7, 0.4, 0.07, "wood", y=-0.95, z=0.08)
            k.box(1.7, 0.05, 0.05, "woodDark", y=-1.13, z=0.34)
            for bx in (-0.8, 0, 0.8):
                k.box(0.05, 0.05, 0.3, "woodDark", x=bx, y=-1.13, z=0.1)
            # Second étage, dans l'autre sens.
            with k.at(0.18, 0.05, 1.25, rz=-0.16, ry=-0.09):
                k.box(1.4, 1.2, 0.95, PLANKS[4])
                k.gable(1.4, 1.2, 0.72, PLANKS[4], z=0.95)
                k.add(chevron_piece(1.75, 1.6, 0.92), "roofTeal", z=0.86, shade=(0.84, 1.1))
                k.box(0.26, 0.06, 0.3, "window", y=-0.61, z=0.4, bucket="glow")
                k.cyl(0.07, 0.07, 0.9, "steel", seg=5, x=-0.45, y=0.3, z=1.1, ry=-0.2)
                # Vigie et pavillon sombre, sans emblème.
                k.cyl(0.05, 0.07, 2.0, "woodDark", seg=5, x=0.3, z=1.5)
                k.cyl(0.26, 0.2, 0.22, "wood", seg=7, x=0.3, z=2.7)
                k.box(0.6, 0.04, 0.38, "#2b2b36", x=0.62, z=3.08, shade=(0.95, 1.05))
        # Appentis, tonneaux.
        k.box(0.9, 1.2, 1.0, PLANKS[3], x=1.65, y=0.2, z=-0.4)
        k.add(loft_piece([[(1.2, -0.5, 0.6), (1.2, 0.9, 0.6), (1.2, 0.9, 1.0)], [(2.2, -0.5, 0.6), (2.2, 0.9, 0.6), (2.2, 0.9, 0.62)]]),
              "#7d5aa6", shade=(0.86, 1.08))
        for bx, by in ((-1.55, -1.2), (-1.8, -0.8), (1.75, -0.9)):
            k.cyl(0.17, 0.17, 0.4, "woodDark", seg=7, x=bx, y=by)


def sail(k, x, z0, w, h, color=SAIL, t=0.05, belly=0.22):
    """Voile carrée gonflée vers la proue (+x), tendue de z0 à z0 + h."""
    rows = [(0.0, 0.0), (0.5, belly), (1.0, 0.0)]
    k.add(loft_piece([[(x + b, -w / 2, z0 + h * (1 - u)), (x + b, w / 2, z0 + h * (1 - u)), (x + b + t, w / 2, z0 + h * (1 - u)),
                       (x + b + t, -w / 2, z0 + h * (1 - u))] for u, b in rows]), color, shade=(0.9, 1.06))


def ship(k, x, y, rz=0.0, s=1.0, hull="wood", trim="woodDark", flag="#2b2b36", stripe=None):
    """Navire à deux mâts, voiles nues et pavillon sombre sans emblème. Proue vers +x."""
    with k.at(x, y, z=0.04, rz=rz, s=s, ground=False):
        k.add(hull_piece(3.4, 1.25, depth=0.4, free=0.5, bow=0.42, stern=0.3), hull, top=trim)
        if stripe:
            k.box(2.2, 1.27, 0.09, stripe, x=-0.2, z=0.36)
        # Château arrière et gaillard d'avant.
        k.box(0.95, 0.95, 0.5, hull, x=-1.2, z=0.45)
        k.box(1.05, 1.05, 0.07, trim, x=-1.2, z=0.95)
        k.box(0.16, 0.05, 0.16, "window", x=-1.2, y=-0.48, z=0.6, bucket="glow")
        k.tube([(1.5, 0, 0.85), (2.3, 0, 1.15)], [0.05, 0.03], trim, seg=4)
        for mx, mh, sw in ((0.45, 3.3, 1.5), (-0.55, 2.6, 1.2)):
            k.cyl(0.05, 0.07, mh, trim, seg=5, x=mx, z=0.4)
            k.tube([(mx, -sw / 2 - 0.1, mh + 0.05), (mx, sw / 2 + 0.1, mh + 0.05)], 0.035, trim, seg=4)
            sail(k, mx + 0.04, mh - 1.4, sw, 1.4)
            k.cyl(0.14, 0.11, 0.12, trim, seg=6, x=mx, z=mh + 0.12)
        k.box(0.5, 0.04, 0.3, flag, x=0.45 - 0.27, z=3.72, shade=(0.95, 1.05))


def boardwalk(k, a0, a1, t=0.9, step=0.17, z=0.42, width=0.8):
    """Promenade de planches sur pilotis, le long de la baie."""
    n = max(1, round((a1 - a0) / step))
    pts = [k.point(a0 + (a1 - a0) * i / n, t) for i in range(n + 1)]
    for i, ((x0, y0), (x1, y1)) in enumerate(zip(pts, pts[1:])):
        length = math.hypot(x1 - x0, y1 - y0)
        with k.at((x0 + x1) / 2, (y0 + y1) / 2, z=z, rz=math.atan2(y1 - y0, x1 - x0), ground=False):
            k.box(length + 0.3, width, 0.09, "wood" if i % 2 else "#a8703f", shade=(0.95, 1.05))
            for px in (-length / 2, length / 2):
                k.cyl(0.055, 0.055, z + 0.7, "woodDark", seg=5, x=px, y=-width / 2 + 0.06, z=-z - 0.5)
            if i % 3 == 1:
                k.cyl(0.05, 0.05, 0.42, "woodDark", seg=5, x=0, y=-width / 2 + 0.06, z=0.05)


CAMERA = {"look": 1.5}


def build(k):
    # Un croissant : la rive se creuse face au lecteur et avance en deux cornes de sable.
    k.ground(5.9, 0.7, "grass", shore="sand", cliff="rockWarm", strata="dirt", coves=[(0.0, 1.25)], amp=(0.2, 0.2, 0.06),
             phase=(-math.pi / 2, -math.pi / 2, -math.pi / 2), beach=0.3, patch="grassDeep", hill_color="grassDeep", rough=0.14,
             hills=[(0.0, 3.4, 1.7, 2.7), (-3.2, 1.6, 0.8, 1.8), (3.3, 1.4, 0.7, 1.8)])

    # La grande taverne, au fond de la baie.
    tavern(k, 0.0, -0.45, s=1.28)
    k.reserve(0.0, -0.8, 2.7)

    # Les bâtisses, sur les deux cornes, tournées vers la baie.
    for x, y, rz, wall, roof, kind, lean, stilts, sign, s in (
            (-2.5, -2.7, 0.45, 1, 1, "gable", 0.07, 0.0, None, 1.15), (-3.8, -3.6, 0.3, 3, 2, "shed", -0.06, 0.4, "#d8a83e", 1.1),
            (-5.1, -3.2, 0.2, 5, 4, "gable", 0.09, 0.0, None, 1.2), (-4.1, -1.8, 0.5, 2, 0, "flat", -0.05, 0.0, "roofRed", 1.1),
            (-5.8, -1.4, 0.7, 4, 6, "gable", 0.06, 0.0, None, 1.0),
            (2.5, -2.8, -0.45, 2, 5, "flat", -0.06, 0.0, "roofTeal", 1.15), (3.9, -3.7, -0.3, 4, 0, "gable", 0.08, 0.0, None, 1.2),
            (5.2, -3.1, -0.15, 0, 3, "shed", -0.08, 0.4, None, 1.1), (4.1, -1.7, -0.5, 3, 2, "gable", 0.07, 0.0, "roofRed", 1.1),
            (5.8, -1.2, -0.7, 1, 4, "gable", -0.07, 0.0, None, 1.0)):
        shack(k, x, y, wall=wall, roof=roof, kind=kind, lean=lean, stilts=stilts, sign=sign, rz=rz, s=s, h=k.rand(0.85, 1.15))

    # La promenade, les pontons, les navires.
    boardwalk(k, -0.62, 0.62, t=0.93)
    dock(k, 0.0, -3.0, length=2.9, width=0.66, z=0.42)
    for sx in (-1, 1):
        x, y = k.point(sx * 0.56, 0.94)
        dock(k, x, y, length=1.5, rz=sx * 0.1, width=0.56, z=0.42)
    ship(k, -1.2, -5.8, rz=math.pi / 2 + 0.1, s=1.0, stripe="roofRed")
    ship(k, 1.15, -5.5, rz=math.pi / 2 - 0.12, s=0.82, hull="#6f4a34", stripe="#d8a83e")
    for x, y in ((-3.1, -4.2), (3.0, -4.3), (-1.7, -3.6), (4.7, -4.3)):
        crates(k, x, y, s=0.9)
        k.reserve(x, y, 0.4)
    for x, y, a in ((-5.9, -3.9, 2.2), (-4.6, -4.5, 3.6), (4.4, -4.6, 5.6), (6.0, -3.6, 0.9), (-6.6, -2.4, 2.6), (6.6, -2.2, 0.4),
                    (-2.9, -1.6, 2.0), (2.9, -1.6, 1.0)):
        palm(k, x, y, s=k.rand(0.95, 1.2), rz=a)

    # La jungle, serrée sur les hauteurs.
    leaves = ("leafDark", "leaf", "grassDeep", "#3f9a4c")
    k.scatter(36, 0.0, 6.6, 0.95, lambda x, y, i: tree(k, x, y, s=k.rand(1.2, 1.9), leaf=leaves[i % 4],
                                                       top="grassLight" if i % 3 == 0 else None))
    k.scatter(7, 2.0, 6.6, 0.9, lambda x, y, i: palm(k, x, y, s=k.rand(1.2, 1.6)))
    k.scatter(9, 1.0, 6.6, 0.7, lambda x, y, i: bush(k, x, y, s=k.rand(0.9, 1.4), leaf="leaf"))
    for a in (1.6, 2.2, 2.9, 3.6, 4.2, 4.7):
        x, y = k.point(a, 1.04)
        rock(k, x, y, s=k.rand(0.9, 1.5), color="rockWarm", ground=False, z=-0.1)

    # Les cornes de la baie et les navires débordent du rayon nominal : emprise réelle sur la carte.
    k.radius = 6.9
