"""Pays de Wano : un haut plateau cerné de falaises d'où tombent de grandes cascades, son château à étages, son mont enneigé."""

import math

from lib import loft_piece
from motifs import bush, crag, house, patch, path, rock, tree

H = 4.4
CLIFF = "#b99a74"
STRATA = "#8a7155"
ROOF = "#39425c"
RED = "#cf3a30"
WATER = "#4fb0ea"
FOAM = "#eef9ff"
SAKURA = "#f6a3c2"
SAKURA_LIGHT = "#fde2ec"

CAMERA = {"look": 3.6, "zoom": 1.15}


def strip(k, a, width, rows, shift=0.0, out=0.0):
    """Section après section, une lame d'eau plaquée contre la falaise dans la direction a."""
    tx, ty = math.cos(a), math.sin(a)
    sections = []
    for t, z in rows:
        cx, cy = k.point(a, t + out)
        ix, iy = k.point(a, t + out - 0.045)
        lo, hi = shift - width / 2, shift + width / 2
        sections.append([(cx + tx * lo, cy + ty * lo, z), (cx + tx * hi, cy + ty * hi, z), (ix + tx * hi, iy + ty * hi, z - 0.3),
                         (ix + tx * lo, iy + ty * lo, z - 0.3)])
    return loft_piece(sections)


def waterfall(k, a, width=1.0):
    """Grande cascade : l'eau franchit le bord du plateau et tombe dans la mer, où elle écume."""
    top = H + 0.1
    rows = [(0.86, top), (0.925, top - 0.02), (0.975, H * 0.88), (1.0, H * 0.52), (1.016, H * 0.2), (1.022, -0.15)]
    k.add(strip(k, a, width, rows), "#dff3ff", ground=False, top=WATER, shade=(1, 1), jitter=0.02)
    # Filets d'écume dans la chute.
    for shift, start in ((-width * 0.27, 1), (width * 0.2, 2), (width * 0.02, 3)):
        k.add(strip(k, a, width * 0.14, rows[start:], shift=shift, out=0.009), FOAM, ground=False, shade=(1, 1), jitter=0.0)
    k.add(strip(k, a, width * 1.08, [(0.921, top + 0.03), (0.94, top - 0.12)], out=0.004), FOAM, ground=False, shade=(1, 1), jitter=0.0)
    # Bouillon au pied.
    for da, r in ((-0.07, 0.42), (0.0, 0.55), (0.075, 0.4)):
        x, y = k.point(a + da * width, 1.04)
        k.blob(r * (0.7 + 0.3 * width), "snow", detail=1, rough=0.25, squash=(1.25, 1.1, 0.5), x=x, y=y, z=0.02, ground=False,
               shade=(0.92, 1.04))


def stream(k, points, width, color, lift=0.07, step=0.4):
    """Rivière : un ruban qui suit le relief."""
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
        z = max(k.height(*left), k.height(*right), k.height(x, y)) + lift
        sections.append([(*left, z), (*right, z), (*right, z - 0.45), (*left, z - 0.45)])
    k.add(loft_piece(sections), color, ground=False, shade=(1, 1), jitter=0.02)


def castle(k, x, y, z, s=1.0):
    """Château à étages : soubassement de pierre, murs blancs, lisses rouges, toits sombres débordants."""
    with k.at(x, y, z=z, s=s):
        k.lathe([(1.4, -0.5), (1.02, 0.75)], "#8b8e9b", seg=4, rz=math.pi / 4, top="#b3b6c2")
        zz = 0.75
        tiers = 4
        for i in range(tiers):
            f = 1 - 0.19 * i
            w, d = 1.62 * f, 1.42 * f
            last = i == tiers - 1
            k.box(w, d, 0.72, "wall", z=zz)
            k.box(w + 0.05, d + 0.05, 0.1, RED, z=zz + 0.02)
            for sx in (-1, 1):
                k.box(0.15, 0.06, 0.22, "window", x=sx * w * 0.24, y=-d / 2, z=zz + 0.3, bucket="glow")
            zz += 0.72
            k.box(w * 1.36, d * 1.36, 0.07, ROOF, z=zz - 0.03)
            k.hip(w * 1.3, d * 1.3, 0.6 if last else 0.3, ROOF, ridge=w * 0.62 if last else w * 0.86, z=zz + 0.03, shade=(0.86, 1.12))
            # Pignon triangulaire sur la façade, un étage sur deux.
            if i % 2 == 0:
                k.gable(w * 0.5, 0.5, 0.3, ROOF, y=-d * 0.62, z=zz + 0.02, rz=math.pi / 2)
            zz += 0.6 if last else 0.22
        for sx in (-1, 1):
            k.cone(0.08, 0.3, "gold", seg=4, x=sx * 1.62 * (1 - 0.19 * (tiers - 1)) * 0.3, z=zz - 0.04)


def town_house(k, x, y, rz=0.0, s=0.85, wall="#cfa97c"):
    house(k, x, y, rz=rz, s=s, roof=ROOF, wall=wall, chimney=False, roof_h=0.66, beams="woodDark", over=0.18)


def torii(k, x, y, rz=0.0, s=1.0):
    with k.at(x, y, rz=rz, s=s):
        for sx in (-1, 1):
            k.cyl(0.06, 0.075, 1.25, RED, seg=6, x=sx * 0.45, z=-0.15)
        k.box(1.12, 0.09, 0.1, RED, z=0.72)
        k.box(1.4, 0.14, 0.12, RED, z=0.98)
        k.box(1.56, 0.18, 0.07, ROOF, z=1.1)


def matsu(k, x, y, s=1.0, rz=0.0):
    """Pin tordu : tronc sinueux, feuillage en plateaux."""
    with k.at(x, y, s=s, rz=rz):
        k.tube([(0, 0, -0.15), (0.14, 0, 0.5), (-0.12, 0, 1.0), (0.2, 0, 1.5)], [0.12, 0.1, 0.08, 0.06], "#6b4a35", seg=5)
        k.tube([(-0.1, 0, 0.95), (-0.65, 0, 1.12)], [0.065, 0.045], "#6b4a35", seg=4)
        for px, py, pz, r in ((0.25, 0.0, 1.5, 0.58), (-0.72, 0.05, 1.12, 0.44), (0.5, -0.1, 0.92, 0.36)):
            k.blob(r, "#2c6b52", detail=1, rough=0.2, squash=(1.2, 1.05, 0.4), x=px, y=py, z=pz, top="#58a36e")


def bridge(k, x, y, rz=0.0, length=2.0, width=0.6):
    """Pont en arc, laqué de rouge."""
    with k.at(x, y, rz=rz):
        def arch(t):
            return (t - 0.5) * length, 0.06 + 0.5 * math.sin(t * math.pi)
        n = 6
        deck = []
        for i in range(n + 1):
            px, pz = arch(i / n)
            deck.append([(px, -width / 2, pz), (px, width / 2, pz), (px, width / 2, pz - 0.12), (px, -width / 2, pz - 0.12)])
        k.loft(deck, "#b8573f", top="#d9a36a", shade=(1, 1))
        for sy in (-1, 1):
            k.tube([(arch(i / n)[0], sy * width / 2, arch(i / n)[1] + 0.26) for i in range(n + 1)], 0.04, RED, seg=4)
            for i in (0, 2, 4, 6):
                px, pz = arch(i / n)
                k.box(0.08, 0.08, 0.44, RED, x=px, y=sy * width / 2, z=pz - 0.12)


def build(k):
    k.ground(7.0, H, "grass", cliff=CLIFF, strata=STRATA, amp=(0.05, 0.035, 0.02), phase=(0.6, 2.2, 4.1), rough=0.02,
             patch="grassLight", hills=[(1.2, 3.6, 0.45, 2.6)])

    # Le mont enneigé, au fond.
    mx, my = 1.6, 3.4
    snow_line = 5.0
    k.massif([(3.0, -0.4), (2.3, 1.0), (1.62, 2.4), (1.12, 3.8), (0.8, snow_line - 0.1), (0.79, snow_line), (0.55, 6.0), (0.42, 6.7),
              (0, 6.9)], "#52669a", seg=10, rough=0.08, twist=0.2, x=mx, y=my, top="#8da0cf", cap=("snow", (snow_line + 0.4) / 7.3 - 0.004))
    k.reserve(mx, my, 2.9)

    # Le château, sur son rocher, au milieu du pays.
    cx, cy = -0.9, 0.2
    k.massif([(2.0, -0.3), (1.75, 0.5), (1.5, 1.15), (1.38, 1.4), (0, 1.45)], "#70757f", seg=8, rough=0.12, x=cx, y=cy, top="#a3a7ae")
    castle(k, cx, cy, 1.35, s=1.05)
    k.reserve(cx, cy, 2.0)

    # La rivière, du pied du mont à la grande cascade de devant ; les autres cascades, tout autour.
    falls = [(0.32, 1.35), (-0.75, 0.95), (1.25, 1.0), (-1.75, 1.0), (2.2, 0.95), (-2.75, 0.9), (3.3, 0.9)]
    bed = [(2.6, 1.3), (2.75, -0.2), (2.35, -1.8), (2.0, -3.4), k.point(0.32, 0.8), k.point(0.32, 0.875)]
    stream(k, bed, 0.75, WATER)
    for (x0, y0), (x1, y1) in zip(bed, bed[1:]):
        for i in range(2):
            k.reserve(x0 + (x1 - x0) * i / 2, y0 + (y1 - y0) * i / 2, 0.4)
    for a, width in falls:
        waterfall(k, a, width)
        k.reserve(*k.point(a, 0.84), 0.3)
        if a != falls[0][0]:
            px, py = k.point(a, 0.74)
            patch(k, px, py, 0.5, WATER, seg=7)
            stream(k, [k.point(a, 0.76), k.point(a, 0.875)], 0.55 * width, WATER)
            k.reserve(px, py, 0.45)

    # L'allée des torii, de la falaise au château ; le pont rouge sur la rivière.
    lane = [(-1.5, -5.3), (-1.3, -3.6), (-1.0, -2.2)]
    path(k, lane, width=0.5)
    path(k, [(-1.2, -3.0), (0.4, -2.9), (1.5, -2.75)], width=0.42)
    path(k, [(3.2, -2.65), (4.2, -2.3)], width=0.42)
    torii(k, -1.45, -4.9, rz=0.08, s=1.3)
    torii(k, -1.28, -3.75, rz=0.1, s=1.15)
    torii(k, -1.1, -2.7, rz=0.12, s=1.0)
    bridge(k, 2.3, -2.7, rz=0.1)
    for x, y in lane + [(-1.4, -4.4), (-1.15, -3.0), (-0.4, -2.95), (0.5, -2.9), (1.4, -2.75), (2.3, -2.7), (3.2, -2.65), (4.0, -2.4)]:
        k.reserve(x, y, 0.4)

    # La ville : maisons de bois aux toits sombres.
    for x, y, rz, s in ((-3.0, -2.6, 0.3, 0.9), (-4.3, -1.2, 0.55, 0.85), (-2.9, -4.3, 0.2, 0.8), (-4.5, 1.0, 0.7, 0.85),
                        (0.6, -1.5, -0.15, 0.8), (3.9, -3.3, -0.4, 0.85), (4.6, -1.3, -0.5, 0.9), (4.4, 0.6, -0.6, 0.8)):
        town_house(k, x, y, rz=rz, s=s, wall=("#cfa97c", "#e7dcc6")[int(abs(x * 3)) % 2])
        k.reserve(x, y, 0.7)

    # Rizières en damier, devant, entre l'allée et la rivière.
    for i in range(3):
        for j in range(2):
            x, y = -0.55 + i * 0.78 + j * 0.18, -5.15 + j * 0.78 - i * 0.18
            patch(k, x, y, 0.53, ("#a9dd84", "#7cc7d6")[(i + j) % 2], seg=4, rz=math.pi / 4 - 0.22)
    k.reserve(0.3, -4.8, 1.5)

    # Cerisiers en fleur et pins tordus : derrière les maisons et au fond, pour ne rien cacher.
    for x, y, s in ((-3.9, -4.4, 0.95), (-2.1, -1.2, 1.1), (1.4, -0.5, 1.1), (3.6, -1.0, 1.0), (-3.1, 0.4, 1.15), (5.4, 1.8, 1.0),
                    (-1.7, 3.6, 1.2), (-0.3, 2.9, 1.1), (-4.7, 2.7, 1.0)):
        tree(k, x, y, s=s, leaf=SAKURA, top=SAKURA_LIGHT, trunk="woodDark")
        k.reserve(x, y, 0.5)
    for x, y, s, rz in ((-4.95, -2.7, 0.95, 0.4), (-2.9, 2.2, 1.25, 0.2), (5.1, -2.7, 0.95, 2.8), (-4.0, 4.1, 1.2, 1.0), (4.9, 2.9, 1.1, 2.4)):
        matsu(k, x, y, s=s, rz=rz)
        k.reserve(x, y, 0.55)
    back_half = (1.5, 4.8)
    k.scatter(4, 1.5, 6.0, 1.0, lambda x, y, i: tree(k, x, y, s=k.rand(0.85, 1.2), leaf=SAKURA, top=SAKURA_LIGHT, trunk="woodDark"),
              sector=back_half)
    k.scatter(3, 1.5, 6.0, 1.1, lambda x, y, i: matsu(k, x, y, s=k.rand(0.9, 1.2), rz=k.rand(0, 6.28)), sector=back_half)
    k.scatter(9, 1.5, 6.0, 0.7, lambda x, y, i: bush(k, x, y, s=k.rand(0.7, 1.1), leaf=("leafDark", SAKURA, "leaf")[i % 3]))

    # Aiguilles rocheuses sur le rebord, plus hautes au fond.
    for a, h in ((1.75, 1.5), (2.75, 2.4), (3.05, 1.7), (3.75, 2.2), (4.0, 1.4), (4.9, 1.3), (0.8, 0.8), (-0.3, 0.7)):
        x, y = k.point(a, 0.86)
        crag(k, x, y, r=0.36 + h * 0.12, h=h, color=STRATA, top=CLIFF, seg=5, lean=k.rand(-0.12, 0.12), rz=k.rand(0, 6.28))

    # Récifs au pied des falaises.
    for a in (0.0, 0.9, 1.7, 2.5, 3.8, 4.6, 5.2, 5.9):
        x, y = k.point(a, 1.07)
        rock(k, x, y, s=k.rand(0.8, 1.4), color=STRATA, ground=False, z=-0.1)

    # Ressauts de roche accrochés à la falaise, coiffés d'un buisson.
    for a, part, r in ((-0.22, 0.5, 0.6), (0.78, 0.66, 0.5), (-1.25, 0.42, 0.6), (0.02, 0.24, 0.45), (1.75, 0.55, 0.55), (-2.2, 0.6, 0.5)):
        x, y = k.point(a, 0.972 if part > 0.5 else 0.985)
        k.blob(r, STRATA, detail=1, rough=0.3, squash=(1.3, 1.0, 0.62), x=x, y=y, z=H * part, rz=a, ground=False, top=CLIFF)
        k.blob(r * 0.5, "leafDark", detail=1, rough=0.3, squash=(1.2, 1.0, 0.6), x=x, y=y, z=H * part + r * 0.42, ground=False, top="leaf")
