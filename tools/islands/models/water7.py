"""Water Seven : la cité-fontaine en gradins, ses canaux et ses cascades, les chantiers navals et la gare bleue du train des mers."""

import math

from lib import TAU, Piece, lathe_piece, loft_piece
from motifs import boat, crates, hull_piece

CAMERA = {"zoom": 1.06}

STONE = "#efdcb0"
STONE_DARK = "#b9996a"
QUAY = "#dfc99a"
WATER = "#4fb0e8"
WATER_LIGHT = "#7fd0f5"
FOAM = "#f0fbff"
CRANE = "#e3b23a"

# Gradins, du bas vers le haut : (rayon, altitude du dessus).
TIERS = [(4.9, 1.35), (3.75, 2.55), (2.6, 3.75), (1.55, 4.9)]
QUAY_Z = 0.5
ROOFS = ("roofRed", "roofOrange", "#e2693a", "#c9432f", "#ee9a45", "roofOrange")
WALLS = ("wall", "wallWarm", "#f7edd6", "#f0d9b8")

# Canaux qui dévalent la ville : (direction, largeur, gradin d'où part un aqueduc ou None).
CHANNELS = [(0.0, 0.8, None), (-1.2, 0.46, None), (1.5, 0.42, 1), (-1.95, 0.42, 2), (2.6, 0.46, None), (-2.75, 0.46, None)]
SHIPYARD = -0.62
STATION = 0.78


def gap(a, b):
    return abs((a - b + math.pi) % TAU - math.pi)


def ring_piece(r_in, r_out, z0, z1, seg=16):
    """Couronne pleine : volume fermé."""
    return lathe_piece([(r_out, z0), (r_out, z1), (r_in, z1), (r_in, z0), (r_out, z0)], seg, cap_bottom=False, cap_top=False)


def arch(k, y0, y1, z_top, x=0.0, w=0.6, color=STONE, crown=0.1, steps=6):
    """Arche en plein cintre et ses écoinçons, sous un tablier, entre deux piles (le long de y, dans un repère local)."""
    r = abs(y1 - y0) / 2
    yc, zc, hw = (y0 + y1) / 2, z_top - crown - r, w / 2
    sections = []
    for i in range(steps + 1):
        t = math.pi * i / steps
        y, z = yc + r * math.cos(t), zc + r * math.sin(t)
        sections.append([(x - hw, y, z), (x + hw, y, z), (x + hw, y, z_top), (x - hw, y, z_top)])
    k.add(loft_piece(sections), color, top=color, shade=(0.8, 1.02))


def cascade(k, a, w=0.46, bridge=None):
    """Canal qui dévale les gradins dans la direction a, du bassin de la fontaine jusqu'à la mer."""
    with k.at(0, 0, rz=a, ground=False):
        r_prev = 1.1
        for i in range(len(TIERS) - 1, -1, -1):
            r, z = TIERS[i]
            below = TIERS[i - 1][1] if i else QUAY_Z
            k.box(w, r - r_prev + 0.1, 0.09, WATER, y=-(r + r_prev) / 2, z=z - 0.02, shade=(1, 1))
            if bridge == i:
                aqueduct(k, i, w)
                return
            k.box(w, 0.16, z - below + 0.04, FOAM, top=WATER, y=-r - 0.02, z=below, shade=(1, 1))
            k.box(w + 0.16, 0.26, 0.1, FOAM, y=-r - 0.1, z=below, shade=(1, 1))
            r_prev = r
        # Sur le quai, puis dans la mer.
        edge = k.shore(a) * 0.9
        out = k.shore(a) * 1.03
        k.box(w, edge - r_prev + 0.1, 0.2, WATER, y=-(edge + r_prev) / 2, z=QUAY_Z - 0.12, shade=(1, 1))
        h = w / 2
        k.add(Piece([(-h, -edge, QUAY_Z + 0.08), (h, -edge, QUAY_Z + 0.08), (h, -out, 0.03), (-h, -out, 0.03),
                     (-h, -edge, -0.3), (h, -edge, -0.3), (h, -out, -0.3), (-h, -out, -0.3)],
                    [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), WATER, top=WATER,
              shade=(1.15, 1.0))
        k.blob(w * 0.7, FOAM, detail=1, rough=0.2, squash=(1.3, 1, 0.35), y=-out - 0.1, z=0.0)


def aqueduct(k, i, w):
    """Aqueduc sur arches : l'eau quitte le gradin i à l'horizontale et tombe droit dans la mer."""
    r, z = TIERS[i]
    end = 6.9
    k.box(w + 0.3, end - r + 0.1, 0.22, STONE, y=-(end + r) / 2, z=z - 0.18)
    k.box(w, end - r + 0.2, 0.08, WATER, y=-(end + r) / 2 - 0.03, z=z + 0.03, shade=(1, 1))
    for sx in (-1, 1):
        k.box(0.08, end - r, 0.12, STONE_DARK, x=sx * (w / 2 + 0.1), y=-(end + r) / 2, z=z + 0.03)
    # Piles : une sur chaque gradin inférieur, une sur le quai, une dans la mer.
    feet = [(TIERS[j][0] - 0.28, TIERS[j][1]) for j in range(i - 1, -1, -1)] + [(5.9, 0.2), (end - 0.12, -0.3)]
    stops = [r - 0.12]
    for pr, pz in feet:
        k.box(w + 0.22, 0.24, z - 0.1 - pz, STONE_DARK, y=-pr, z=pz, top=STONE)
        stops.append(pr)
    for y0, y1 in zip(stops, stops[1:]):
        arch(k, -y0 - 0.12, -y1 + 0.12, z - 0.16, w=w + 0.16)
    # La chute, d'un seul jet.
    k.box(w, 0.16, z + 0.1, FOAM, top=WATER, y=-end - 0.05, z=0.0, shade=(1, 1))
    k.blob(w * 0.9, FOAM, detail=1, rough=0.2, squash=(1.4, 1.2, 0.4), y=-end - 0.15, z=0.0)


def town_house(k, a, r, z, w, d, h, roof, wall, glow=False, ground=False):
    """Maison étroite, façade tournée vers le large."""
    x, y = math.sin(a) * r, -math.cos(a) * r
    with k.at(x, y, z=z, rz=a, ground=ground):
        k.box(w, d, h + 0.2, wall, z=-0.2)
        k.gable(w + 0.12, d + 0.14, 0.2 + w * 0.3, roof, z=h, shade=(0.86, 1.12))
        if glow:
            k.box(0.14, 0.05, 0.17, "window", x=w * 0.14, y=-d / 2, z=h * 0.42, bucket="glow")


def dome_tower(k, a, r, z, ground=False, roof="roofTeal"):
    """Tourelle à dôme : ponctue les rangées de toits."""
    x, y = math.sin(a) * r, -math.cos(a) * r
    with k.at(x, y, z=z, rz=a, ground=ground):
        k.cyl(0.27, 0.3, 1.25, STONE, seg=7, z=-0.2)
        k.dome(0.33, roof, seg=7, rings=3, squash=1.2, z=1.05)
        k.cone(0.05, 0.25, "gold", seg=4, z=1.4)
        k.box(0.12, 0.05, 0.2, "window", y=-0.29, z=0.6, bucket="glow")


def row(k, r, z, count, avoid, ground=False, depth=0.6, start=0.0):
    """Rangée de maisons en couronne, interrompue par les canaux."""
    for i in range(count):
        a = start + (i + 0.5) / count * TAU
        if any(gap(a, c) < m for c, m in avoid):
            continue
        zz = 0.0 if ground else z
        if i % 9 == 4:
            dome_tower(k, a, r, zz, ground=ground, roof="roofTeal" if i % 2 else "roofBlue")
            continue
        w = k.rand(0.6, 0.82) * min(1.0, TAU * r / count / 0.86)
        h = k.rand(0.42, 0.95)
        town_house(k, a, r + k.rand(-0.06, 0.06), zz, w, depth, h, ROOFS[int(k.rand(0, len(ROOFS) - 0.01))],
                   WALLS[int(k.rand(0, len(WALLS) - 0.01))], glow=i % 2 == 0, ground=ground)


def fountain(k, z):
    """La fontaine colossale : trois vasques, des voiles d'eau, un jet."""
    with k.at(0, 0, z=z, ground=False):
        k.lathe([(1.26, -0.2), (1.38, 0.34), (1.22, 0.34), (1.16, 0.14), (0, 0.14)], STONE, seg=12)
        k.cyl(1.18, 1.18, 0.12, WATER, seg=12, z=0.14, shade=(1, 1))
        k.lathe([(1.2, 0.2), (1.14, 0.9), (0.98, 1.45), (0.86, 1.72)], FOAM, seg=12, top=WATER, shade=(0.95, 1.05))
        k.lathe([(0.5, 1.42), (1.06, 1.7), (1.06, 1.86), (0, 1.86)], STONE_DARK, seg=12, top=STONE)
        k.lathe([(0.8, 1.84), (0.74, 2.4), (0.6, 2.9), (0.5, 3.1)], FOAM, seg=10, top=WATER, shade=(0.95, 1.05))
        k.lathe([(0.3, 2.9), (0.68, 3.1), (0.68, 3.24), (0, 3.24)], STONE_DARK, seg=10, top=STONE)
        # Le jet et son panache.
        k.lathe([(0.3, 3.2), (0.2, 3.8), (0.17, 4.5)], WATER_LIGHT, seg=8, top=FOAM, shade=(0.95, 1.05))
        k.lathe([(0.66, 4.02), (0.6, 4.3), (0.38, 4.62), (0, 4.78)], WATER_LIGHT, seg=10, top=FOAM, shade=(0.95, 1.08))
        for i in range(6):
            a = i / 6 * TAU + 0.4
            k.ball(0.12, FOAM, x=math.cos(a) * 0.72, y=math.sin(a) * 0.72, z=3.6 + 0.2 * (i % 2), shade=(0.95, 1.05))


def crane(k, x, y, z=0.0, rz=0.0, s=1.0, jib=2.2):
    """Grue de chantier : pylône, cabine, flèche et son câble."""
    with k.at(x, y, z=z, rz=rz, s=s):
        k.box(0.62, 0.62, 0.2, "rockDark")
        k.lathe([(0.36, 0.2), (0.2, 2.2)], "steel", seg=4, rz=math.pi / 4, top=CRANE)
        k.box(0.5, 0.6, 0.36, CRANE, z=2.2)
        k.box(0.34, 0.34, 0.34, "rockDark", y=0.46, z=2.18)
        tip = (0, -jib * 0.9, 2.45 + jib * 0.45)
        k.tube([(0, 0.3, 2.42), tip], [0.14, 0.07], CRANE, seg=4)
        k.tube([(0, 0, 2.5), (0, 0.05, 3.2)], 0.04, "steel", seg=4)
        k.tube([(0, 0.05, 3.2), tip], 0.018, "roofDark", seg=3)
        k.tube([tip, (tip[0], tip[1], tip[2] - 1.25)], 0.018, "roofDark", seg=3)
        k.box(0.13, 0.13, 0.15, "roofDark", y=tip[1], z=tip[2] - 1.38)


def shipyard(k, a):
    """Le chantier naval : une cale avancée dans la mer, une coque en construction, deux grues."""
    px, py = k.point(a, 0.9)
    with k.at(px, py, rz=a, ground=False):
        k.box(3.3, 2.3, 0.75, STONE_DARK, y=-0.75, z=-0.2, top=QUAY)
        k.box(3.0, 1.9, 0.06, "#b9905e", y=-0.8, z=0.55, shade=(1, 1))
        for bx in (-1.45, -0.5, 0.5, 1.45):
            k.cyl(0.07, 0.07, 0.9, "woodDark", seg=5, x=bx, y=-1.95, z=-0.2)
        # La coque sur ses tins, membrures à nu.
        with k.at(0.1, -0.95, 1.08, s=1.12):
            k.add(hull_piece(2.5, 0.86, depth=0.4, free=0.32, bow=0.42, stern=0.2), "#c08a50", top="#f0cc90")
            for bx in (-0.8, 0.0, 0.8):
                k.box(0.14, 0.95, 0.42, "wood", x=bx, z=-0.42)
            for bx, wide in ((-1.0, 0.8), (-0.6, 0.97), (-0.2, 1.0), (0.2, 0.98), (0.6, 0.86), (0.95, 0.6)):
                k.torus(0.43, 0.035, "#e0c08a", seg=12, tube_seg=4, a0=math.pi, a1=TAU, x=bx, z=0.78, rx=math.pi / 2,
                        rz=math.pi / 2, s=(wide, 1, 1.15))
            # Échafaudage.
            for bx in (-1.25, 1.3):
                for by in (-0.62, 0.62):
                    k.box(0.05, 0.05, 1.3, "woodDark", x=bx, y=by, z=-0.42)
            for by in (-0.62, 0.62):
                k.box(2.65, 0.05, 0.05, "woodDark", x=0.02, y=by, z=0.86)
        crane(k, -1.35, 0.1, z=0.55, rz=-0.9, s=1.1, jib=2.0)
        crane(k, 1.5, 0.25, z=0.55, rz=0.75, s=1.3, jib=2.2)
        # L'atelier, adossé au premier gradin.
        k.box(1.5, 0.7, 0.7, "#c9d3de", y=0.75, z=0.3)
        k.gable(1.6, 0.8, 0.4, "steel", y=0.75, z=1.0, shade=(0.86, 1.1))
        k.box(0.5, 0.05, 0.42, "woodDark", y=0.39, z=0.5)


def station(k, a):
    """La gare bleue et la voie du train des mers, qui part sur ses arches."""
    px, py = k.point(a, 0.88)
    with k.at(px, py, rz=a, ground=False):
        z = QUAY_Z
        k.box(1.5, 0.85, 0.75, "#eaf1fb", x=-0.5, y=0.25, z=z - 0.1)
        k.hip(1.75, 1.1, 0.55, "roofBlue", ridge=0.8, x=-0.5, y=0.25, z=z + 0.65, shade=(0.86, 1.12))
        k.box(0.4, 0.4, 1.35, "#eaf1fb", x=-1.05, y=0.2, z=z)
        k.cone(0.36, 0.55, "roofBlue", seg=4, x=-1.05, y=0.2, z=z + 1.35, rz=math.pi / 4)
        k.box(0.16, 0.05, 0.16, "window", x=-1.05, y=-0.01, z=z + 0.95, bucket="glow")
        for bx in (-0.8, -0.2):
            k.box(0.18, 0.05, 0.22, "window", x=bx, y=-0.18, z=z + 0.25, bucket="glow")
        # Marquise du quai.
        k.box(1.2, 0.5, 0.06, "roofBlue", x=0.05, y=-0.45, z=z + 0.5)
        for bx in (-0.45, 0.55):
            k.box(0.05, 0.05, 0.5, "steel", x=bx, y=-0.65, z=z)
        # La voie : sur le quai, puis sur la mer.
        tx, y0, y1 = 0.75, 0.9, -3.0
        k.box(0.6, y0 - y1, 0.14, STONE_DARK, x=tx, y=(y0 + y1) / 2, z=z - 0.08, top=QUAY)
        for sx in (-0.17, 0.17):
            k.tube([(tx + sx, y0, z + 0.08), (tx + sx, y1, z + 0.08)], 0.03, "roofDark", seg=4)
        for i in range(13):
            k.box(0.52, 0.09, 0.05, "woodDark", x=tx, y=y0 - 0.15 - i * (y0 - y1 - 0.3) / 12, z=z + 0.05, shade=(1, 1))
        n = 4
        piers =[-0.6 - i * (-0.6 - y1 - 0.12) / (n - 1) for i in range(n)]
        for py_ in piers:
            k.box(0.6, 0.22, z + 0.3, STONE_DARK, x=tx, y=py_, z=-0.4, top=STONE)
        for p0, p1 in zip(piers, piers[1:]):
            arch(k, p0 - 0.1, p1 + 0.1, z - 0.06, x=tx, w=0.56, crown=0.08)
        # Le train à quai.
        k.box(0.36, 0.62, 0.3, "roofBlue", x=tx, y=0.25, z=z + 0.1)
        k.box(0.3, 0.28, 0.2, "#27407a", x=tx, y=0.38, z=z + 0.4)
        k.cyl(0.07, 0.06, 0.26, "roofDark", seg=5, x=tx, y=0.08, z=z + 0.4)
        k.box(0.34, 0.62, 0.3, "wall", x=tx, y=0.95, z=z + 0.1, top="roofBlue")


def small_tree(k, a, r, z, s=0.55):
    x, y = math.sin(a) * r, -math.cos(a) * r
    with k.at(x, y, z=z, s=s, ground=False):
        k.cyl(0.08, 0.1, 0.5, "wood", seg=5)
        k.blob(0.5, "leaf", detail=1, rough=0.3, squash=(1, 1, 0.85), z=0.8, top="grassLight")


def build(k):
    k.ground(6.7, 0.5, QUAY, shore="#d9c79c", cliff="#b89c72", strata="#8f7654", amp=(0.03, 0.02, 0.012), phase=(0.5, 1.7, 3.0),
             rough=0.02, patch="#e9d8ae")

    # Les gradins.
    for i, (r, z) in enumerate(TIERS):
        base = TIERS[i - 1][1] if i else 0.1
        k.lathe([(r * 1.03, base - 0.2), (r, z)], STONE_DARK, seg=16, top=STONE, ground=False, shade=(0.9, 1.06),
                rz=TAU / 32)
    fountain(k, TIERS[-1][1])

    # Canaux en couronne, au pied de chaque gradin.
    k.add(ring_piece(4.6, 5.22, 0.1, QUAY_Z + 0.07), WATER, ground=False, shade=(1, 1), rz=TAU / 32)
    for (r, z), (r_low, z_low) in zip(TIERS[1:3], TIERS[0:2]):
        k.add(ring_piece(r - 0.3, r + 0.3, z_low - 0.3, z_low + 0.04), WATER, ground=False, shade=(1, 1), rz=TAU / 32)

    # Cascades et aqueducs.
    for a, w, bridge in CHANNELS:
        cascade(k, a, w, bridge)

    # Les maisons, par rangées, entre les canaux.
    row(k, 5.66, 0, 38, [(a, (w / 2 + 0.5) / 5.66) for a, w, b in CHANNELS] + [(SHIPYARD, 0.42), (STATION + 0.03, 0.3)],
        ground=True, depth=0.55)
    row(k, 4.5, TIERS[0][1], 32, [(a, (w / 2 + 0.48) / 4.5) for a, w, b in CHANNELS], start=0.1)
    row(k, 3.38, TIERS[1][1], 24, [(a, (w / 2 + 0.46) / 3.38) for a, w, b in CHANNELS], start=0.05, depth=0.55)
    row(k, 2.26, TIERS[2][1], 15, [(a, (w / 2 + 0.44) / 2.26) for a, w, b in CHANNELS], start=0.2, depth=0.5)

    # Le front de mer : chantier naval à gauche, gare à droite.
    shipyard(k, SHIPYARD)
    station(k, STATION)
    crates(k, *k.point(-0.2, 0.86), s=0.8)

    # Un peu de verdure sur les terrasses, des barques sur l'eau.
    for a, i in ((0.42, 0), (-0.45, 0), (0.9, 1), (-0.8, 1), (2.0, 0), (-1.6, 0), (0.55, 2), (-0.6, 2), (2.2, 1), (-2.4, 0)):
        r = TIERS[i][0] - 0.2
        small_tree(k, a, r, TIERS[i][1])
    bx, by = k.point(0.28, 1.2)
    boat(k, bx, by, rz=0.4, s=0.8, sail="wall", hull="#c9432f")
    bx, by = k.point(-1.6, 1.22)
    boat(k, bx, by, rz=2.2, s=0.75, sail="snow")
