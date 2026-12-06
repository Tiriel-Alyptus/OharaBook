"""Reverse Mountain : la montagne rouge de Red Line, ses canaux qui remontent les pentes jusqu'au sommet, et le phare du cap."""

import math

from mathutils import Vector, noise

from lib import TAU, Piece, loft_piece
from motifs import bush, cloud, crag, house, lighthouse, patch, rock, tree

CAMERA = {"zoom": 1.2, "look": 2.6}

SEG = 16
LEDGE = 1.05
# Profil de la montagne : (rayon, z), du pied au sommet.
PROFILE = [(5.5, -0.5), (4.75, 0.5), (4.0, 1.7), (3.35, 3.0), (2.75, 4.3), (2.2, 5.6), (1.7, 6.9), (1.25, 8.0), (0.9, 9.0),
           (0.66, 9.7)]
STRATA = ["#7a2c24", "#b0452f", "#8a3226", "#c25632", "#93372a", "#cc6238", "#a03c2c", "#bd5233", "#a8402d"]
WATER = "#58bdf2"
RIM = "#6a2a22"

# Colonnes (sur SEG) où courent les canaux : 0 = face au lecteur.
UP = (2, 14, 6, 10)
DOWN = 0


def angle(col):
    return col / SEG * TAU


def radius(j, col):
    """Rayon de la montagne à l'anneau j, dans la colonne col : le profil, cabossé."""
    r, z = PROFILE[j]
    a = angle(col)
    f = 1 + 0.11 * noise.noise(Vector((math.sin(a) * 1.5 + 3.1, -math.cos(a) * 1.5 + 7.7, z * 0.33)))
    return r * f


def band(j):
    """Une strate : tronc de cône cabossé entre deux anneaux, dont le haut déborde un peu (corniche)."""
    verts, faces = [], []
    for jj, grow in ((j, 1.0), (j + 1, LEDGE if j + 1 < len(PROFILE) - 1 else 1.0)):
        z = PROFILE[jj][1]
        for c in range(SEG):
            a, r = angle(c), radius(jj, c) * grow
            verts.append((math.sin(a) * r, -math.cos(a) * r, z))
    for c in range(SEG):
        d = (c + 1) % SEG
        faces.append((c, d, SEG + d, SEG + c))
    faces.append(tuple(reversed(range(SEG))))
    faces.append(tuple(range(SEG, 2 * SEG)))
    return Piece(verts, faces)


def canal(k, col, w0, w1):
    """Canal qui part de la mer, traverse la grève et grimpe la pente le long d'une arête de la montagne."""
    a = angle(col)
    u = Vector((math.sin(a), -math.cos(a), 0))
    t = Vector((math.cos(a), math.sin(a), 0))
    up = Vector((0, 0, 1))
    line = []
    rho, foot = k.shore(a) * 1.07, radius(1, col) * LEDGE
    while rho > foot + 0.3:
        line.append((rho, max(k.height(u.x * rho, u.y * rho), 0.0) + 0.02))
        rho -= 0.42
    for j in range(1, len(PROFILE)):
        line.append((radius(j, col) * (LEDGE if j < len(PROFILE) - 1 else 1.0), PROFILE[j][1]))
    n = len(line)

    def skin(extra, lift, depth):
        sections = []
        for i, (rho, z) in enumerate(line):
            r0, z0 = line[max(i - 1, 0)]
            r1, z1 = line[min(i + 1, n - 1)]
            normal = Vector((z1 - z0, r0 - r1))
            if normal.length < 1e-6:
                normal = Vector((0, 1))
            normal.normalize()
            p = u * rho + up * z
            out = u * normal.x + up * normal.y
            w = (w0 + (w1 - w0) * i / (n - 1) + extra) / 2
            sections.append([p - t * w - out * depth, p + t * w - out * depth, p + t * w + out * lift, p - t * w + out * lift])
        return loft_piece(sections)

    k.add(skin(0.3, 0.05, 0.45), RIM, ground=False, shade=(0.9, 1.1))
    k.add(skin(0.0, 0.12, 0.3), WATER, ground=False, shade=(0.92, 1.12), top="#bfe9ff")
    # Écume à l'embouchure.
    mouth = k.shore(a) * 1.05
    for d, side, r in ((0.0, 0.0, 0.42), (0.25, 0.4, 0.3), (0.2, -0.42, 0.32)):
        p = u * (mouth + d) + t * side
        k.blob(r, "snow", detail=1, rough=0.25, squash=(1.25, 1.25, 0.45), x=p.x, y=p.y, z=0.0, ground=False,
               shade=(0.9, 1.05))


def build(k):
    coves = [(angle(c), 0.2) for c in UP] + [(0.0, 0.2)]
    k.ground(6.2, 0.5, "#b8684a", shore="#dba77c", cliff="#9a4532", strata="#73342a", coves=coves, amp=(0.1, 0.08, 0.03),
             phase=(math.pi / 2, math.pi / 2, 0.6), patch="#c98058", rough=0.12)

    # La montagne : des strates empilées, du brun au rouge.
    for j in range(len(PROFILE) - 1):
        k.add(band(j), STRATA[j % len(STRATA)], ground=False, shade=(0.7, 1.12))
    k.reserve(0, 0, 4.9)

    # Les canaux : quatre montent des mers, un redescend face au lecteur.
    for col in UP:
        canal(k, col, 0.6, 0.24)
    canal(k, DOWN, 0.85, 0.3)

    # Le sommet : les eaux s'y rejoignent en gerbe.
    top = PROFILE[-1][1]
    k.cyl(0.6, 0.66, 0.16, WATER, seg=10, z=top - 0.04, ground=False, top="#bfe9ff")
    k.blob(0.42, "snow", detail=1, rough=0.3, squash=(1, 1, 1.25), z=top + 0.3, ground=False, shade=(0.9, 1.05))

    # L'anneau de nuages, sous le sommet.
    for i in range(8):
        a = i / 8 * TAU + 0.25
        d = 2.55 + 0.25 * math.sin(i * 2.3)
        cloud(k, math.sin(a) * d, -math.cos(a) * d, 7.0 + 0.3 * math.sin(i * 1.7), s=k.rand(0.8, 1.05), n=3)

    # Le cap, au pied de la descente : le phare d'un côté, la maison du gardien de l'autre.
    lx, ly = k.point(0.4, 0.8)
    patch(k, lx, ly, 0.95, "grass", seg=8)
    lighthouse(k, lx, ly, s=1.0, h=3.0)
    k.reserve(lx, ly, 0.9)
    hx, hy = k.point(-0.4, 0.8)
    patch(k, hx, hy, 0.9, "grass", seg=8)
    house(k, hx, hy, s=0.72, roof="roofBlue", rz=-0.3)
    k.reserve(hx, hy, 0.8)
    for a, t in ((0.62, 0.8), (-0.62, 0.82), (-0.25, 0.86), (0.2, 0.74), (-0.6, 0.72)):
        gx, gy = k.point(a, t)
        patch(k, gx, gy, 0.6, "grass", seg=7)
        tree(k, gx, gy, s=0.78, leaf="leaf" if a > 0 else "leafDark")
    for a, t in ((0.25, 0.87), (0.53, 0.89), (-0.5, 0.9), (-0.2, 0.76), (0.68, 0.72)):
        bush(k, *k.point(a, t), s=0.85, leaf="leaf")
    # Épaulements : des pitons à mi-pente cassent le cône.
    for a, d, z, h, r in ((1.62, 3.3, 1.6, 3.6, 0.85), (4.7, 3.2, 1.8, 3.9, 0.9), (3.14, 3.0, 2.2, 4.2, 1.0), (2.4, 2.4, 3.6, 3.0, 0.7),
                          (3.9, 2.5, 3.4, 3.2, 0.7), (0.4, 3.5, 1.4, 2.0, 0.55), (5.85, 3.5, 1.5, 2.3, 0.6)):
        crag(k, math.sin(a) * d, -math.cos(a) * d, r=r, h=h, color="#7d2f25", top="#c25a36", seg=6, rz=a, ground=False, z=z)

    # Aiguilles rouges accrochées aux flancs et rochers sur la rive.
    for a, d, h, r in ((1.25, 4.6, 2.6, 0.75), (1.95, 4.5, 3.2, 0.8), (3.1, 4.6, 3.6, 0.9), (4.2, 4.5, 3.0, 0.8),
                       (5.0, 4.6, 2.4, 0.7)):
        crag(k, math.sin(a) * d, -math.cos(a) * d, r=r, h=h, color="#8c3527", top="#c25a36", seg=6, rz=a)
    for a in (0.95, 1.6, 2.4, 3.6, 4.6, 5.4):
        x, y = k.point(a, 1.04)
        rock(k, x, y, s=k.rand(0.9, 1.5), color="#9a4532", ground=False, z=-0.1)
