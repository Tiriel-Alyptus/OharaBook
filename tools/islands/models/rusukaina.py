"""Rusukaina : une île sauvage de Calm Belt, jungle dominée par des arbres colossaux, des mesas, une cascade et des ruines envahies."""

import math

from lib import TAU, loft_piece
from motifs import bush, palm, patch, rock, tree

BARK = "#6a4732"
BARK_LIGHT = "#a37a55"
MESA = "#9c6744"
MESA_LIGHT = "#e0a86a"
RUIN = "#c4c2a6"
RUIN_DARK = "#8d9180"
MOSS = "#5f9a5a"
FOAM = "#eaf7ff"
COVE = 0.6

CAMERA = {"zoom": 1.08, "look": 3.4}


def giant(k, x, y, h, r, rz=0.0, tints=("leafDark", "leaf", "#63b85c"), lights=("leaf", "#79c96a", "#a5dd7c")):
    """Arbre colossal : tronc épais à contreforts, grosses branches, houppiers en étages."""
    with k.at(x, y, rz=rz):
        profile = [(r * 1.7, -0.5), (r * 1.2, h * 0.05), (r * 0.95, h * 0.16), (r * 0.8, h * 0.45), (r * 0.66, h * 0.7), (r * 0.4, h * 0.93),
                   (0, h * 0.97)]
        k.massif(profile, BARK, seg=8, rough=0.07, twist=0.5, top=BARK_LIGHT)
        # Contreforts.
        for i in range(5):
            a = i / 5 * TAU + 0.4
            c, s = math.cos(a), math.sin(a)
            k.tube([(c * r * 0.6, s * r * 0.6, h * 0.2), (c * r * 1.5, s * r * 1.5, h * 0.05), (c * r * 2.5, s * r * 2.5, -0.3)],
                   [r * 0.3, r * 0.26, r * 0.1], BARK, seg=5, top=BARK_LIGHT)
        # Étages de feuillage : (hauteur, écart au tronc, taille, nombre de masses).
        layers = ((0.6, 2.9, 2.0, 4), (0.78, 2.0, 1.9, 3), (0.97, 0.0, 2.5, 1))
        for li, (zf, spread, size, n) in enumerate(layers):
            for i in range(n):
                a = i / n * TAU + li * 1.1 + 0.3
                bx, by, bz = math.cos(a) * r * spread, math.sin(a) * r * spread, h * zf
                if n > 1:
                    k.tube([(math.cos(a) * r * 0.4, math.sin(a) * r * 0.4, bz - r * 1.6), (bx * 0.6, by * 0.6, bz - r * 0.5), (bx, by, bz)],
                           [r * 0.3, r * 0.22, r * 0.12], BARK, seg=5, top=BARK_LIGHT)
                if li == 0:
                    # Lianes pendues au premier étage.
                    for da, drop in ((0.25, 2.6), (-0.3, 1.8)):
                        vx, vy = math.cos(a + da) * r * (spread + 1.3), math.sin(a + da) * r * (spread + 1.3)
                        k.tube([(vx, vy, bz + r * 0.1), (vx * 1.02, vy * 1.02, bz - r * drop)], [0.06, 0.025], "#2e7a4d", seg=4)
                k.blob(r * size, tints[li], detail=2, rough=0.26, squash=(1.25, 1.25, 0.5), x=bx, y=by, z=bz + r * 0.15, top=lights[li],
                       shade=(0.74, 1.1))


def mesa(k, x, y, r, h):
    """Mesa : fût de roche ocre, sommet plat couvert d'herbe. Rend l'altitude du sommet."""
    profile = [(r * 1.18, -0.5), (r * 1.0, h * 0.14), (r * 0.9, h * 0.55), (r * 0.98, h * 0.9), (r * 0.95, h), (0, h + 0.06)]
    k.massif(profile, MESA, seg=9, rough=0.09, twist=0.3, x=x, y=y, top=MESA_LIGHT, cap=("#5cae5c", 0.955))
    k.reserve(x, y, r * 1.25)
    return k.height(x, y) + h


def ruins(k, x, y, rz=0.0, s=1.0):
    """Temple effondré : un soubassement à degrés, des colonnes brisées, un linteau, de la mousse."""
    with k.at(x, y, rz=rz, s=s):
        k.box(2.6, 1.9, 0.5, RUIN_DARK, z=-0.25, top=RUIN)
        k.box(2.1, 1.4, 0.22, RUIN, z=0.25, top=MOSS)
        for i in range(3):
            k.box(0.9 - i * 0.16, 0.22, 0.1, RUIN, y=-0.84 - i * 0.14, z=0.2 - i * 0.12)
        columns = ((-0.85, -0.5, 1.5), (-0.28, -0.5, 1.5), (0.3, -0.5, 0.75), (0.86, -0.5, 1.15), (-0.85, 0.45, 1.05), (0.86, 0.45, 0.5))
        for cx, cy, ch in columns:
            k.cyl(0.15, 0.18, ch, RUIN, seg=6, x=cx, y=cy, z=0.45, top="#c6cab8")
            k.box(0.42, 0.42, 0.1, RUIN_DARK, x=cx, y=cy, z=0.45)
        k.box(1.0, 0.36, 0.22, RUIN, x=-0.565, y=-0.5, z=1.95, top=MOSS)
        # Un fût tombé, et la jungle qui reprend ses droits.
        k.cyl(0.15, 0.15, 0.8, RUIN, seg=6, x=0.55, y=0.05, z=0.62, rx=math.pi / 2, rz=0.7)
        k.blob(0.34, MOSS, detail=1, rough=0.3, squash=(1.2, 1.2, 0.6), x=-0.6, y=-0.5, z=2.2)
        k.blob(0.3, "leafDark", detail=1, rough=0.3, squash=(1.2, 1.2, 0.6), x=0.86, y=-0.5, z=1.65)
        k.blob(0.4, "leaf", detail=1, rough=0.3, squash=(1.2, 1.2, 0.6), x=1.1, y=0.5, z=0.55)
        k.blob(0.36, MOSS, detail=1, rough=0.3, squash=(1.2, 1.2, 0.6), x=-1.25, y=0.2, z=0.3)


def blossoms(k, x, y, colors=("#f4577d", "#ffcf3f", "#f2f7ff", "#c77bf0", "#ff8a3d")):
    """Grosses fleurs de jungle sur leur touffe de feuilles."""
    k.blob(0.3, "leaf", detail=1, rough=0.3, squash=(1.2, 1.2, 0.55), x=x, y=y, z=0.08)
    for i in range(4):
        a = i / 4 * TAU + k.rand(0, 1.0)
        d = k.rand(0.1, 0.3)
        k.ball(0.11, colors[int(k.rand() * len(colors)) % len(colors)], x=x + math.cos(a) * d, y=y + math.sin(a) * d, z=0.2,
               shade=(1, 1.1))


def build(k):
    k.ground(6.6, 1.3, "#4fa860", shore="sand", cliff="rockWarm", strata="dirt", coves=[(COVE, 0.5)], patch="grassDeep",
             hills=[(-0.3, 2.0, 0.7, 2.6)], phase=(2.2, 0.6, 4.0))

    # Les mesas ; la plus grosse, à droite, porte la cascade.
    mx, my, mr, mh = 2.9, 0.5, 1.65, 3.0
    mesa(k, mx, my, mr, mh)
    mesa(k, 4.55, 2.1, 1.0, 2.0)
    mesa(k, -4.7, -1.9, 0.95, 1.6)
    with k.at(mx, my):
        # Le torrent sur le plateau, la chute, l'écume au pied.
        k.box(0.62, mr * 1.25, 0.1, "water", y=-mr * 0.42, z=mh - 0.01, shade=(1, 1))
        k.add(loft_piece([[(-0.36, -mr * 1.16, -0.4), (0.36, -mr * 1.16, -0.4), (0.36, -mr * 0.9, -0.4), (-0.36, -mr * 0.9, -0.4)],
                          [(-0.31, -mr * 1.05, mh + 0.09), (0.31, -mr * 1.05, mh + 0.09), (0.31, -mr * 0.85, mh + 0.09),
                           (-0.31, -mr * 0.85, mh + 0.09)]]), "#6fbfea", top="#bfe6fb", shade=(1, 1))
        for sx, zz, hh in ((-0.14, 0.9, 1.5), (0.12, 0.2, 1.3), (0.02, 1.9, 1.0)):
            k.box(0.09, 0.06, hh, FOAM, x=sx, y=-mr * 1.16 + zz * 0.035 - 0.02, z=zz, rx=-0.035, shade=(1, 1))
        for i in range(4):
            k.blob(0.26, FOAM, detail=1, rough=0.25, squash=(1.2, 1.2, 0.6), x=-0.42 + i * 0.28, y=-mr * 1.2 - (i % 2) * 0.12, z=0.12,
                   shade=(0.95, 1.05))
        with k.at(0, 0, mh):
            tree(k, 0.75, 0.35, s=0.8, leaf="leaf")
            tree(k, -0.8, 0.1, s=0.7, leaf="leafDark")
            bush(k, -0.6, -0.85, s=0.8)
            bush(k, 0.8, -0.7, s=0.7, leaf="leaf")
    with k.at(4.55, 2.1, 2.0):
        tree(k, 0.2, -0.2, s=0.9, leaf="#63b85c")
        bush(k, -0.6, -0.5, s=0.8)
    with k.at(-4.7, -1.9, 1.6):
        bush(k, 0.1, 0.0, s=1.0, leaf="leaf")
        bush(k, -0.4, -0.35, s=0.7)

    # Le bassin au pied de la chute, et le ruisseau qui file vers la crique.
    px, py = mx - 0.1, my - mr - 1.35
    patch(k, px, py, 1.25, "water", squash=0.8, seg=9, lift=0.06)
    sx, sy = k.point(COVE, 1.0)
    for i in range(1, 12):
        t = i / 11
        x, y = px + 0.3 + (sx - px - 0.3) * t, py - 0.7 + (sy - py + 0.7) * t + 0.35 * math.sin(t * 5.0)
        k.cyl(0.27 - 0.07 * t, 0.3, 0.3, "water", seg=6, x=x, y=y, z=-0.25, shade=(1, 1))
        k.reserve(x, y, 0.45)
    for a in (0.3, 1.5, 2.6, 3.6, 4.7, 5.6):
        rock(k, px + math.cos(a) * 1.3, py + math.sin(a) * 1.05, s=k.rand(0.45, 0.8), color="rock")
    k.reserve(px, py, 1.6)
    k.reserve(*k.point(COVE, 0.76), 0.8)

    # Les arbres colossaux.
    giant(k, -0.3, 2.0, 8.3, 0.82, rz=0.4)
    giant(k, -3.9, 0.8, 6.2, 0.58, rz=1.7, tints=("#2e7a4d", "#3f9a5e", "#55b06a"), lights=("#4fa863", "#6cc277", "#9bd98a"))
    giant(k, 3.7, 3.6, 6.6, 0.6, rz=2.9, tints=("leafDark", "#4b9f4f", "#7ab84e"), lights=("leaf", "#86c85e", "#b9e07a"))
    k.reserve(-0.3, 2.0, 1.9)
    k.reserve(-3.9, 0.8, 1.4)
    k.reserve(3.7, 3.6, 1.4)

    # Les ruines, au premier plan.
    ruins(k, -1.4, -3.2, rz=0.22, s=1.3)
    k.reserve(-1.4, -3.2, 2.0)
    k.reserve(-1.2, -5.0, 1.3)

    # La jungle.
    leaves = ("leaf", "leafDark", "#63b85c", "#3f9a7a", "grassLight")
    front = (-2.35, 2.35)
    k.scatter(30, 1.2, 6.3, 0.9, lambda x, y, i: tree(k, x, y, s=k.rand(0.85, 1.45), leaf=leaves[i % len(leaves)]), sector=front)
    k.scatter(7, 3.0, 6.3, 0.9, lambda x, y, i: palm(k, x, y, s=k.rand(0.9, 1.2), lean=k.rand(0.2, 0.5)), sector=front)
    k.scatter(16, 1.0, 6.3, 0.6, lambda x, y, i: bush(k, x, y, s=k.rand(0.7, 1.2), leaf="leafDark" if i % 2 else "leaf"))
    k.scatter(7, 1.0, 6.0, 0.8, lambda x, y, i: blossoms(k, x, y))
    for x, y in ((-2.6, -4.6), (0.1, -4.9), (-0.9, -5.2)):
        blossoms(k, x, y)
    bush(k, -1.9, -5.1, s=1.0, leaf="leaf")
    bush(k, 0.6, -4.2, s=0.9)
    # Le premier plan, planté à la main pour laisser voir les ruines.
    for x, y, s, leaf in ((-3.8, -3.4, 1.25, "leafDark"), (-3.4, -4.4, 0.9, "#63b85c"), (1.0, -3.2, 1.15, "#3f9a7a"), (1.3, -4.5, 1.0, "leaf"),
                          (0.5, -5.3, 0.8, "grassLight"), (-4.6, -3.2, 0.9, "leaf")):
        if k.inside(x, y, 0.04):
            tree(k, x, y, s=s, leaf=leaf)
    palm(k, 2.3, -4.9, s=1.15, lean=0.45, rz=-0.6)
    palm(k, 4.3, -3.2, s=1.05, lean=0.4, rz=0.3)
    palm(k, -2.4, -5.0, s=1.0, lean=0.35, rz=3.4)
    k.scatter(4, 2.0, 6.0, 0.8, lambda x, y, i: rock(k, x, y, s=k.rand(0.5, 0.9), color="rockWarm"))

    # Rochers au pied de la falaise.
    for a in (2.0, 2.9, 3.7, 4.6, 5.5):
        x, y = k.point(a, 1.05)
        rock(k, x, y, s=k.rand(0.9, 1.5), color="rockWarm", ground=False, z=-0.1)
