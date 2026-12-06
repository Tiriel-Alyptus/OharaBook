"""
Motifs communs aux îles : maisons, arbres, quais, bateaux, tours…

Chaque motif prend l'atelier `k` puis sa position (x, y) sur l'île ; il se pose sur le relief. Par défaut une
façade regarde le lecteur (vers -y) ; `rz` la fait tourner.
"""

import math

from lib import TAU, Piece, loft_piece, mix

# --- Végétation --------------------------------------------------------------------------


def tree(k, x, y, s=1.0, leaf="leaf", trunk="wood", top=None):
    """Arbre rond."""
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        k.cyl(0.09, 0.13, 0.75, trunk, seg=5, z=-0.15)
        k.blob(0.55, leaf, detail=2, rough=0.3, squash=(1, 1, 0.82), z=0.95, top=top)
        k.blob(0.36, leaf, detail=1, rough=0.25, x=0.3, y=0.1, z=0.72, top=top)


def bush(k, x, y, s=1.0, leaf="leafDark"):
    k.blob(0.34 * s, leaf, detail=1, rough=0.3, squash=(1.15, 1.15, 0.7), x=x, y=y, z=0.12 * s)


def pine(k, x, y, s=1.0, leaf="pine", snow=None, trunk="woodDark"):
    """Sapin ; `snow` : couleur des pointes."""
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        k.cyl(0.07, 0.09, 0.4, trunk, seg=5, z=-0.1)
        for i, (r, z, h) in enumerate(((0.5, 0.25, 0.7), (0.4, 0.62, 0.62), (0.28, 0.98, 0.58))):
            k.cone(r, h, leaf, seg=6, z=z, top=snow if snow else None, rz=i * 0.5)


def palm(k, x, y, s=1.0, lean=0.35, rz=None, leaf="leaf", trunk="rockWarm"):
    """Palmier penché."""
    rz = k.rand(0, TAU) if rz is None else rz
    with k.at(x, y, s=s, rz=rz):
        h = 1.7
        path = [(0, 0, -0.15), (lean * 0.25, 0, h * 0.4), (lean * 0.7, 0, h * 0.78), (lean * 1.15, 0, h)]
        k.tube(path, [0.1, 0.085, 0.07, 0.06], trunk, seg=5)
        with k.at(lean * 1.15, 0, h):
            for i in range(6):
                with k.at(rz=i / 6 * TAU + 0.3):
                    k.cone(0.2, 0.95, leaf, seg=4, s=(1, 0.3, 1), ry=1.95, z=0.02, shade=(0.8, 1.1))
            k.ball(0.1, "woodDark", z=-0.05)


def rock(k, x, y, s=1.0, color="rock", squash=(1, 1, 0.75), ground=True, z=0.0):
    k.blob(0.5 * s, color, detail=1, rough=0.35, squash=squash, x=x, y=y, z=z + 0.12 * s, rz=k.rand(0, TAU), ground=ground)


def crag(k, x, y, r=0.8, h=2.0, color="rock", top=None, lean=0.0, rz=0.0, seg=6, ground=True, z=0.0):
    """Aiguille ou piton rocheux."""
    profile = [(r, -0.3), (r * 0.82, h * 0.3), (r * 0.5, h * 0.72), (r * 0.16, h * 0.95), (0, h)]
    k.lathe(profile, color, seg=seg, x=x, y=y, z=z, ry=lean, rz=rz, top=top, ground=ground)


def flowers(k, x, y, r=0.6, colors=("#f4a6c0", "#ffd98a", "#f2f7ff"), n=6):
    """Parterre de fleurs."""
    for _ in range(n):
        a, d = k.rand(0, TAU), r * math.sqrt(k.rand())
        k.ball(0.07, colors[int(k.rand() * len(colors)) % len(colors)], x=x + math.cos(a) * d, y=y + math.sin(a) * d, z=0.06,
               shade=(1, 1.1))


# --- Sol ---------------------------------------------------------------------------------


def patch(k, x, y, r, color, squash=1.0, rz=0.0, seg=8, lift=0.04):
    """Plaque épousant le relief : place, champ, mare. Elle s'arrête au bord du plateau."""
    rim = []
    for i in range(seg):
        a = i / seg * TAU
        lx, ly = math.cos(a) * r, math.sin(a) * r * squash
        dx, dy = lx * math.cos(rz) - ly * math.sin(rz), lx * math.sin(rz) + ly * math.cos(rz)
        f = 1.0
        while f > 0.2 and not k.inside(x + dx * f, y + dy * f, 0.015):
            f -= 0.1
        rim.append((x + dx * f, y + dy * f))
    top = [(px, py, k.height(px, py) + lift) for px, py in rim]
    verts = top + [(px, py, pz - 0.4) for px, py, pz in top] + [(x, y, k.height(x, y) + lift), (x, y, k.height(x, y) - 0.4)]
    faces = []
    for i in range(seg):
        j = (i + 1) % seg
        faces += [(i, j, 2 * seg), (seg + j, seg + i, 2 * seg + 1), (i, seg + i, seg + j, j)]
    k.add(Piece(verts, faces), color, ground=False, shade=(1, 1), jitter=0.03)


def path(k, points, width=0.36, color="sandDeep", step=0.35):
    """Chemin de terre le long d'une ligne brisée."""
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        n = max(1, int(math.hypot(x1 - x0, y1 - y0) / step))
        for i in range(n + 1):
            t = i / n
            patch(k, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, width / 2, color, seg=6, lift=0.03)


def fence(k, points, color="wood", step=0.55, h=0.32, closed=False):
    """Barrière à lisses qui suit le relief."""
    pts = list(points) + ([points[0]] if closed else [])
    tops = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(1, round(math.hypot(x1 - x0, y1 - y0) / step))
        for i in range(n):
            t = i / n
            tops.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t))
    if not closed:
        tops.append(pts[-1])
    posts = []
    for x, y in tops:
        z = k.height(x, y)
        k.box(0.07, 0.07, h + 0.15, color, x=x, y=y, z=-0.1)
        posts.append((x, y, z))
    if closed:
        posts.append(posts[0])
    for (x0, y0, z0), (x1, y1, z1) in zip(posts, posts[1:]):
        for lift in (h * 0.5, h * 0.9):
            k.tube([(x0, y0, z0 + lift), (x1, y1, z1 + lift)], 0.025, color, seg=4)


# --- Bâtiments ---------------------------------------------------------------------------


def chevron_piece(w, d, h, t=0.09):
    """Toit à deux pans en plaques : laisse voir le pignon du mur dessous. Faîtage le long de x."""
    x, y = w / 2, d / 2
    section = [(-y, 0), (0, h), (y, 0), (y, t), (0, h + t), (-y, t)]
    return loft_piece([[(-x, sy, sz) for sy, sz in section], [(x, sy, sz) for sy, sz in section]])


def house(k, x, y, w=1.3, d=1.05, h=0.8, roof="roofRed", wall="wall", rz=0.0, roof_h=0.6, s=1.0, chimney=True,
          door=True, windows=True, over=0.13, base=None, beams=None):
    """Maison à pignons, faîtage parallèle à la façade. `beams` : couleur de colombages."""
    with k.at(x, y, rz=rz, s=s):
        if base:
            k.box(w + 0.1, d + 0.1, 0.5, base, z=-0.38)
        k.box(w, d, h + 0.4, wall, z=-0.4)
        k.gable(w, d, roof_h * d / (d + 2 * over), wall, z=h)
        k.add(chevron_piece(w + 2 * over, d + 2 * over, roof_h), roof, z=h - 0.07, shade=(0.86, 1.1))
        if beams:
            for bx in (-w / 2, w / 2):
                k.box(0.07, d + 0.04, h, beams, x=bx)
            k.box(w + 0.04, d + 0.04, 0.07, beams, z=h - 0.05)
        if door:
            k.box(0.2, 0.05, 0.38, "woodDark", x=-w * 0.18, y=-d / 2)
        if windows:
            k.box(0.2, 0.05, 0.2, "window", x=w * 0.22, y=-d / 2, z=h * 0.42, bucket="glow")
            k.box(0.05, 0.2, 0.2, "window", x=w / 2, y=0, z=h * 0.42, bucket="glow")
        if chimney:
            k.box(0.16, 0.16, roof_h * 0.9, "rockDark", x=w * 0.28, y=d * 0.18, z=h + roof_h * 0.35)


def hall(k, x, y, w=2.0, d=1.3, h=1.0, roof="roofRed", wall="wall", rz=0.0, roof_h=0.75, s=1.0, base=None, windows=3,
         door=True):
    """Grande bâtisse à toit à quatre pans : mairie, taverne, entrepôt."""
    with k.at(x, y, rz=rz, s=s):
        if base:
            k.box(w + 0.12, d + 0.12, 0.5, base, z=-0.36)
        k.box(w, d, h + 0.4, wall, z=-0.4)
        k.hip(w + 0.3, d + 0.3, roof_h, roof, ridge=max(0.0, w - d) * 0.85, z=h, shade=(0.86, 1.1))
        if door:
            k.box(0.3, 0.05, 0.48, "woodDark", y=-d / 2)
        for i in range(windows):
            wx = (i - (windows - 1) / 2) * w / (windows + 0.4)
            if door and abs(wx) < 0.25:
                continue
            k.box(0.2, 0.05, 0.24, "window", x=wx, y=-d / 2, z=h * 0.45, bucket="glow")


def tower(k, x, y, r=0.5, h=2.2, wall="wall", roof="roofRed", roof_h=None, seg=8, taper=0.86, s=1.0, rz=0.0,
          windows=True, crenels=False, band=None):
    """Tour ronde coiffée d'un toit pointu (ou de créneaux)."""
    roof_h = r * 1.9 if roof_h is None else roof_h
    with k.at(x, y, s=s, rz=rz):
        k.cyl(r * taper, r, h + 0.4, wall, seg=seg, z=-0.4)
        if band:
            k.cyl(r * taper * 1.06, r * taper * 1.06, 0.12, band, seg=seg, z=h - 0.2)
        if crenels:
            k.cyl(r * taper * 1.14, r * taper * 1.08, 0.2, wall, seg=seg, z=h)
            for i in range(seg):
                if i % 2 == 0:
                    a = (i + 0.5) / seg * TAU
                    k.box(r * 0.42, r * 0.2, 0.16, wall, x=math.cos(a) * r * taper, y=math.sin(a) * r * taper, z=h + 0.2,
                          rz=a + math.pi / 2)
        else:
            k.cone(r * taper * 1.22, roof_h, roof, seg=seg, z=h, shade=(0.86, 1.1))
        if windows:
            k.box(r * 0.3, 0.06, r * 0.5, "window", y=-r * (taper + 1) / 2 + 0.01, z=h * 0.62, bucket="glow")


def lighthouse(k, x, y, s=1.0, h=3.2, wall="wall", stripe="roofRed", roof="roofRed"):
    """Phare rayé, lanterne allumée."""
    with k.at(x, y, s=s):
        k.cyl(0.62, 0.7, 0.3, "rock", seg=8, z=-0.2)
        n = 4
        for i in range(n):
            r0 = 0.5 - 0.2 * i / n
            r1 = 0.5 - 0.2 * (i + 1) / n
            k.cyl(r1, r0, h / n, stripe if i % 2 else wall, seg=8, z=0.1 + i * h / n, shade=(0.92, 1.04))
        k.cyl(0.44, 0.44, 0.08, "rockDark", seg=8, z=h + 0.1)
        k.cyl(0.24, 0.24, 0.34, "window", seg=8, z=h + 0.18, bucket="glow")
        k.cone(0.36, 0.4, roof, seg=8, z=h + 0.52)


def windmill(k, x, y, s=1.0, rz=0.0, wall="wall", roof="roofRed", sail="grassLight", turn=0.5, h=3.0, stone="rock"):
    """Moulin à vent : tour évasée, coiffe, et quatre ailes face au lecteur."""
    with k.at(x, y, s=s, rz=rz):
        k.cyl(0.98, 1.08, 0.75, stone, seg=8, z=-0.4)
        k.lathe([(0.92, 0.3), (0.74, h * 0.55), (0.6, h)], wall, seg=8, shade=(0.84, 1.06))
        k.torus(0.84, 0.07, "wood", seg=8, tube_seg=4, z=h * 0.42)
        k.cone(0.78, 0.95, roof, seg=8, z=h, shade=(0.86, 1.1))
        k.box(0.28, 0.06, 0.5, "woodDark", y=-0.94, z=0.3)
        k.box(0.22, 0.06, 0.26, "window", y=-0.76, z=h * 0.6, bucket="glow")
        hub = h + 0.12
        k.cyl(0.11, 0.11, 0.6, "woodDark", seg=6, y=-0.62, z=hub, rx=math.pi / 2)
        length = h * 0.98
        with k.at(0, -1.0, hub, rx=-0.1):
            k.ball(0.17, "woodDark", detail=1)
            for i in range(4):
                with k.at(ry=turn + i * math.pi / 2):
                    k.box(0.09, 0.07, length, "woodDark", shade=(1, 1))
                    k.box(0.46, 0.035, length * 0.72, sail, x=0.27, z=length * 0.25, shade=(0.94, 1.06))
                    for j in range(4):
                        k.box(0.5, 0.05, 0.035, "woodDark", x=0.27, z=length * (0.25 + 0.72 * j / 3), shade=(1, 1))


def rampart(k, points, h=1.0, t=0.32, color="rock", crenels=True, closed=False, z=0.0, ground=True, top=None):
    """Muraille le long d'une ligne brisée (x, y). Hors repère local, chaque pan est posé sur le relief."""
    pts = list(points) + ([points[0]] if closed else [])
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        length = math.hypot(x1 - x0, y1 - y0)
        a = math.atan2(y1 - y0, x1 - x0)
        with k.at((x0 + x1) / 2, (y0 + y1) / 2, z=z, rz=a, ground=ground):
            k.box(length + t, t, h + 0.5, color, z=-0.5, top=top)
            if crenels:
                n = max(2, round(length / 0.42))
                for i in range(n):
                    if i % 2 == 0:
                        k.box(length / n * 0.9, t, 0.16, color, x=(i + 0.5) / n * length - length / 2, z=h)


def pagoda(k, x, y, w=1.5, tiers=3, wall="wall", roof="roofDark", s=1.0, rz=0.0, base="rock", tier_h=0.62, trim="gold"):
    """Tour à étages et toits débordants : château ou temple."""
    with k.at(x, y, s=s, rz=rz):
        if base:
            k.lathe([(w * 0.95, -0.4), (w * 0.78, 0.45)], base, seg=4, rz=math.pi / 4)
        z = 0.45 if base else 0.0
        for i in range(tiers):
            f = 1 - 0.2 * i
            k.box(w * f, w * f * 0.9, tier_h, wall, z=z)
            z += tier_h
            k.box(w * f * 1.38, w * f * 1.28, 0.06, roof, z=z - 0.02)
            last = i == tiers - 1
            k.hip(w * f * 1.3, w * f * 1.2, 0.5 if last else 0.3, roof, ridge=w * f * 0.5 if last else w * f * 0.85, z=z + 0.03,
                  shade=(0.86, 1.1))
            z += 0.22 if not last else 0.5
        for sx in (-1, 1):
            k.cone(0.07, 0.24, trim, seg=4, x=sx * w * (1 - 0.2 * (tiers - 1)) * 0.25, z=z)


def flag(k, x, y, h=1.2, color="roofRed", s=1.0, rz=0.0, z=0.0, ground=True):
    with k.at(x, y, z=z, s=s, rz=rz, ground=ground):
        k.cyl(0.03, 0.035, h, "woodDark", seg=4)
        k.box(0.42, 0.03, 0.26, color, x=0.22, z=h - 0.3, shade=(0.94, 1.06))


def well(k, x, y, s=1.0):
    with k.at(x, y, s=s):
        k.cyl(0.26, 0.28, 0.3, "rock", seg=7, z=-0.05)
        k.cyl(0.18, 0.18, 0.05, "water", seg=7, z=0.22)
        for bx in (-0.24, 0.24):
            k.box(0.05, 0.05, 0.62, "wood", x=bx)
        k.add(chevron_piece(0.7, 0.5, 0.2, 0.05), "roofRed", z=0.58)


def crates(k, x, y, s=1.0, n=3):
    with k.at(x, y, s=s, rz=k.rand(0, TAU)):
        k.box(0.3, 0.3, 0.3, "wood")
        if n > 1:
            k.cyl(0.14, 0.14, 0.34, "woodDark", seg=7, x=0.36, y=0.05)
        if n > 2:
            k.box(0.24, 0.24, 0.24, "rockWarm", x=0.05, y=0.02, z=0.3, rz=0.5)


# --- Mer ---------------------------------------------------------------------------------


def dock(k, x, y, length=2.4, rz=0.0, width=0.6, z=0.3, color="wood"):
    """Ponton sur pilotis : part de (x, y) et avance vers -y (tourné de rz)."""
    with k.at(x, y, z=z, rz=rz, ground=False):
        k.box(width, length, 0.08, color, y=-length / 2, shade=(0.95, 1.05))
        n = max(2, round(length / 0.8))
        for i in range(n + 1):
            py = -length * i / n
            for px in (-width / 2 + 0.04, width / 2 - 0.04):
                k.cyl(0.05, 0.05, z + 0.75, "woodDark", seg=5, x=px, y=py, z=-z - 0.5)


def hull_piece(length, width, depth=0.3, free=0.22, bow=0.3, stern=0.12):
    """Coque de barque : proue vers +x."""
    stations = [(-0.5, 0.55, stern), (-0.3, 0.92, 0.02), (0.1, 1.0, 0.0), (0.36, 0.62, 0.08), (0.5, 0.06, bow)]
    sections = []
    for u, wide, lift in stations:
        px, hw = u * length, wide * width / 2
        sections.append([(px, -hw, free + lift), (px, -hw * 0.72, -depth * 0.35), (px, 0, -depth * (1 - abs(u) * 0.9)),
                         (px, hw * 0.72, -depth * 0.35), (px, hw, free + lift)])
    return loft_piece(sections)


def boat(k, x, y, rz=0.0, s=1.0, hull="wood", sail="wall", mast=True, trim="woodDark", cabin=None):
    """Barque de pêche à voile, posée sur l'eau. Proue vers +x (tournée de rz)."""
    with k.at(x, y, z=0.02, rz=rz, s=s, ground=False):
        k.add(hull_piece(1.9, 0.72), hull, top=trim)
        if cabin:
            k.box(0.5, 0.4, 0.3, cabin, x=-0.4, z=0.2)
        if mast:
            k.cyl(0.035, 0.045, 1.7, trim, seg=5, x=0.1, z=0.1)
            k.tube([(0.1, -0.5, 1.55), (0.1, 0.5, 1.55)], 0.025, trim, seg=4)
            if sail:
                k.add(loft_piece([[(0.1, -0.48, 1.52), (0.1, 0.48, 1.52), (0.14, 0.48, 1.52), (0.14, -0.48, 1.52)],
                                  [(0.3, -0.5, 1.0), (0.3, 0.5, 1.0), (0.34, 0.5, 1.0), (0.34, -0.5, 1.0)],
                                  [(0.12, -0.46, 0.5), (0.12, 0.46, 0.5), (0.16, 0.46, 0.5), (0.16, -0.46, 0.5)]]), sail,
                      shade=(0.9, 1.06))


def cloud(k, x, y, z, s=1.0, color="snow", n=4):
    """Nuage en boules."""
    with k.at(x, y, z=z, s=s, ground=False):
        for i in range(n):
            a = i / n * TAU + k.rand(0, 0.8)
            d = 0.0 if i == 0 else k.rand(0.45, 0.7)
            r = 0.62 if i == 0 else k.rand(0.36, 0.5)
            k.blob(r, color, detail=2, rough=0.14, squash=(1.2, 1.0, 0.72), x=math.cos(a) * d * 1.3, y=math.sin(a) * d * 0.7,
                   z=k.rand(-0.08, 0.08), shade=(0.86, 1.04))


def tint(color, other, t):
    """Mélange de deux teintes, pour varier une famille de toits ou de roches."""
    return mix(color, other, t)
