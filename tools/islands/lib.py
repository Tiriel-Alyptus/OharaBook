"""
Boîte à outils Blender pour modeler les îles de la carte de l'équipage.

Chaque île est un petit diorama low-poly : des pièces simples (pavés, tours, tubes, blocs de roche…) colorées par
sommet, rangées dans trois catégories de matière (`lit` éclairée, `glow` lumineuse, `glass` translucide) puis exportées
en un seul fichier glTF compressé. Aucune texture : le site réutilise ses propres matériaux.

Repère : celui de Blender. x vers la droite, y vers le fond, z vers le haut ; le lecteur regarde l'île depuis -y.
Sur la carte (three.js), cela devient x, z = -y, et y vers le haut.
"""

import json
import math
import os
import random
import zlib
from contextlib import contextmanager

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector, noise

TAU = math.tau

PALETTE = {
    "grass": "#63b36f",
    "grassLight": "#8ccf7a",
    "grassDeep": "#3e8f5a",
    "leaf": "#4fa863",
    "leafDark": "#2e7a4d",
    "pine": "#2f7a5a",
    "sand": "#e6d3a0",
    "sandDeep": "#d1b377",
    "dirt": "#8b6b4a",
    "rock": "#9aa0ad",
    "rockDark": "#5d6371",
    "rockWarm": "#b08a62",
    "snow": "#f2f7ff",
    "ice": "#9fd9f2",
    "water": "#4aa3df",
    "wood": "#8b5a3c",
    "woodDark": "#5e3b27",
    "wall": "#f1e8d6",
    "wallWarm": "#e9cfa6",
    "wallPink": "#f3c9c0",
    "roofRed": "#d3503f",
    "roofBlue": "#3f66b0",
    "roofTeal": "#2f8f8a",
    "roofOrange": "#e8843a",
    "roofDark": "#3b3b4a",
    "gold": "#f6c453",
    "steel": "#6b7385",
    "window": "#ffd98a",
    "deep": "#1d3a52",
}
P = PALETTE


def _lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def rgb(color):
    """Couleur « #rrggbb » (ou nom de la palette) → triplet linéaire, comme THREE.Color."""
    if isinstance(color, (tuple, list)):
        return tuple(color)
    h = PALETTE.get(color, color).lstrip("#")
    return tuple(_lin(int(h[i : i + 2], 16) / 255) for i in (0, 2, 4))


def mix(a, b, t):
    a, b = rgb(a), rgb(b)
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def smoothstep(a, b, v):
    t = min(1.0, max(0.0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


# --- Pièces ------------------------------------------------------------------------------


class Piece:
    """Un maillage brut : sommets et faces (triangles, quadrilatères ou polygones)."""

    def __init__(self, verts, faces):
        self.verts = [Vector(v) for v in verts]
        self.faces = [tuple(f) for f in faces]


def box_piece(w, d, h):
    x, y = w / 2, d / 2
    v = [(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0), (-x, -y, h), (x, -y, h), (x, y, h), (-x, y, h)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return Piece(v, f)


def lathe_piece(profile, seg=10, cap_bottom=True, cap_top=True):
    """Solide de révolution autour de z. `profile` : liste de (rayon, z), du bas vers le haut."""
    verts, faces, rings = [], [], []
    for r, z in profile:
        if r < 1e-6:
            rings.append([len(verts)])
            verts.append((0, 0, z))
        else:
            start = len(verts)
            for i in range(seg):
                a = i / seg * TAU
                verts.append((math.cos(a) * r, math.sin(a) * r, z))
            rings.append(list(range(start, start + seg)))
    for a, b in zip(rings, rings[1:]):
        if len(a) == 1 and len(b) == 1:
            continue
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1:
                faces.append((a[0], b[j], b[i]))
            elif len(b) == 1:
                faces.append((a[i], a[j], b[0]))
            else:
                faces.append((a[i], a[j], b[j], b[i]))
    if cap_bottom and len(rings[0]) > 1:
        faces.append(tuple(reversed(rings[0])))
    if cap_top and len(rings[-1]) > 1:
        faces.append(tuple(rings[-1]))
    return Piece(verts, faces)


def prism_piece(points, h, z0=0.0):
    """Polygone (x, y) dans le sens trigonométrique, extrudé de z0 à z0 + h."""
    n = len(points)
    verts = [(x, y, z0) for x, y in points] + [(x, y, z0 + h) for x, y in points]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    return Piece(verts, faces)


def gable_piece(w, d, h):
    """Toit à deux pans, faîtage le long de x."""
    x, y = w / 2, d / 2
    v = [(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0), (-x, 0, h), (x, 0, h)]
    f = [(0, 3, 2, 1), (0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)]
    return Piece(v, f)


def hip_piece(w, d, h, ridge=0.0):
    """Toit à quatre pans ; `ridge` = longueur du faîtage (0 = pyramide)."""
    x, y, r = w / 2, d / 2, ridge / 2
    v = [(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0), (-r, 0, h), (r, 0, h)]
    f = [(0, 3, 2, 1), (0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)]
    return Piece(v, f)


_ICO_CACHE = {}


def ico_piece(radius=1.0, detail=1):
    """Icosphère (detail 1 = 20 faces, 2 = 80, 3 = 320)."""
    if detail not in _ICO_CACHE:
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=max(1, detail), radius=1.0)
        bm.verts.ensure_lookup_table()
        _ICO_CACHE[detail] = ([v.co.copy() for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces])
        bm.free()
    verts, faces = _ICO_CACHE[detail]
    return Piece([v * radius for v in verts], faces)


def blob_piece(radius, detail=2, rough=0.22, squash=(1, 1, 1), seed=0.0, freq=1.1):
    """Boule bosselée : rochers, feuillages, nuages."""
    piece = ico_piece(1.0, detail)
    offset = Vector((seed * 7.31, seed * 3.17, seed * 5.53))
    for v in piece.verts:
        n = noise.noise(v * freq + offset)
        v *= radius * (1 + rough * n)
        v.x *= squash[0]
        v.y *= squash[1]
        v.z *= squash[2]
    return piece


def massif_piece(profile, seg=9, rough=0.14, seed=0.0, twist=0.3):
    """Roche de révolution cabossée : montagnes, pitons, mesas. `profile` : liste de (rayon, z), du bas vers le haut."""
    piece = lathe_piece(profile, seg)
    offset = Vector((seed * 3.7, seed * 1.9, seed * 2.3))
    for v in piece.verts:
        if math.hypot(v.x, v.y) < 1e-6:
            continue
        f = 1 + 2 * rough * noise.noise(Vector((v.x * 0.55, v.y * 0.55, v.z * 0.5)) + offset)
        a = twist * noise.noise(Vector((v.z * 0.6, seed * 5.1, 0.0)))
        x, y = v.x * f, v.y * f
        v.x, v.y = x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)
    return piece


def tube_piece(path, radii, seg=6, cap=True):
    """Tube le long d'une ligne brisée ; `radii` : un rayon, ou un par point (0 = pointe)."""
    pts = [Vector(p) for p in path]
    n = len(pts)
    if not isinstance(radii, (list, tuple)):
        radii = [radii] * n
    verts, faces, rings = [], [], []
    normal = None
    for i, p in enumerate(pts):
        tangent = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        if normal is None:
            ref = Vector((0, 0, 1)) if abs(tangent.z) < 0.9 else Vector((1, 0, 0))
            normal = tangent.cross(ref).normalized()
        else:
            normal = (normal - tangent * normal.dot(tangent)).normalized()
        binormal = tangent.cross(normal)
        r = radii[i]
        if r < 1e-6:
            rings.append([len(verts)])
            verts.append(p)
        else:
            start = len(verts)
            for k in range(seg):
                a = k / seg * TAU
                verts.append(p + (normal * math.cos(a) + binormal * math.sin(a)) * r)
            rings.append(list(range(start, start + seg)))
    for a, b in zip(rings, rings[1:]):
        if len(a) == 1 and len(b) == 1:
            continue
        for k in range(seg):
            j = (k + 1) % seg
            if len(a) == 1:
                faces.append((a[0], b[k], b[j]))
            elif len(b) == 1:
                faces.append((a[k], b[0], a[j]))
            else:
                faces.append((a[k], b[k], b[j], a[j]))
    if cap:
        if len(rings[0]) > 1:
            faces.append(tuple(rings[0]))
        if len(rings[-1]) > 1:
            faces.append(tuple(reversed(rings[-1])))
    return Piece(verts, faces)


def torus_piece(radius, tube, seg=20, tube_seg=5, a0=0.0, a1=TAU):
    """Anneau à plat (ou portion d'anneau, alors fermée aux deux bouts)."""
    closed = abs(a1 - a0 - TAU) < 1e-6
    steps = seg if closed else max(2, round(seg * (a1 - a0) / TAU))
    count = steps if closed else steps + 1
    verts, faces = [], []
    for i in range(count):
        a = a0 + (a1 - a0) * i / steps
        for k in range(tube_seg):
            b = k / tube_seg * TAU
            rr = radius + tube * math.cos(b)
            verts.append((math.cos(a) * rr, math.sin(a) * rr, tube * math.sin(b)))
    for i in range(steps):
        i2 = (i + 1) % count
        for k in range(tube_seg):
            k2 = (k + 1) % tube_seg
            faces.append((i * tube_seg + k, i2 * tube_seg + k, i2 * tube_seg + k2, i * tube_seg + k2))
    if not closed:
        faces.append(tuple(range(tube_seg)))
        faces.append(tuple(reversed(range(steps * tube_seg, steps * tube_seg + tube_seg))))
    return Piece(verts, faces)


def loft_piece(sections, cap=True, closed=True):
    """
    Peau tendue entre des sections successives (listes de points de même longueur) : coques, corps d'animaux, arches.
    `closed` : chaque section est une boucle fermée.
    """
    n = len(sections[0])
    verts = [p for sec in sections for p in sec]
    faces = []
    for si in range(len(sections) - 1):
        a, b = si * n, (si + 1) * n
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            faces.append((a + i, a + j, b + j, b + i))
    if cap:
        faces.append(tuple(reversed(range(n))))
        last = (len(sections) - 1) * n
        faces.append(tuple(range(last, last + n)))
    return Piece(verts, faces)


def ellipse(cx, cy, cz, rx, rz, n=8, plane="xz", squash_bottom=1.0):
    """Section elliptique pour `loft_piece`, dans le plan xz (à y = cy) ou yz (à x = cx)."""
    pts = []
    for i in range(n):
        a = i / n * TAU
        c, s = math.cos(a) * rx, math.sin(a) * rz
        if s < 0:
            s *= squash_bottom
        pts.append((cx + c, cy, cz + s) if plane == "xz" else (cx, cy + c, cz + s))
    return pts


def arc(cx, cy, cz, radius, a0, a1, steps=12, plane="xz", lift=0.0):
    """Points d'un arc de cercle (pour `tube`) : arcs-en-ciel, ponts, cornes."""
    pts = []
    for i in range(steps + 1):
        a = a0 + (a1 - a0) * i / steps
        c, s = math.cos(a) * radius, math.sin(a) * radius
        if plane == "xz":
            pts.append((cx + c, cy, cz + s))
        elif plane == "yz":
            pts.append((cx, cy + c, cz + s))
        else:
            pts.append((cx + c, cy + s, cz + lift * i / steps))
    return pts


# --- Atelier -----------------------------------------------------------------------------


class Kit:
    """Assemble les pièces d'une île, puis l'exporte."""

    def __init__(self, island_id):
        self.id = island_id
        self.rng = random.Random(zlib.crc32(island_id.encode()))
        self.parts = {name: {"verts": [], "colors": [], "faces": []} for name in ("lit", "glow", "glass")}
        self.coast = None
        self.radius = 8.0
        self.top = None
        self._ground = None
        self._reserved = []
        self._frames = []

    def rand(self, a=0.0, b=1.0):
        return a + (b - a) * self.rng.random()

    # --- Repères ---

    @contextmanager
    def at(self, x=0.0, y=0.0, z=0.0, rz=0.0, s=1.0, rx=0.0, ry=0.0, ground=True):
        """
        Repère local : tout ce qui est posé dans le bloc l'est par rapport à (x, y), tourné de rz et grossi de s.
        Hors de tout repère, l'origine est posée sur le relief ; dans le bloc, z = 0 est ce point du sol.
        """
        scale = (s, s, s) if isinstance(s, (int, float)) else s
        m = Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz), "XYZ").to_matrix().to_4x4() @ Matrix.Diagonal((*scale, 1.0))
        if self._frames:
            m = self._frames[-1] @ m
        elif ground:
            m = Matrix.Translation((0, 0, self.height(x, y))) @ m
        self._frames.append(m)
        try:
            yield self
        finally:
            self._frames.pop()

    # --- Ajout de pièces ---

    def add(self, piece, color, x=0.0, y=0.0, z=0.0, rx=0.0, ry=0.0, rz=0.0, s=1.0, bucket="lit", ground=True,
            top=None, cap=None, shade=(0.78, 1.08), jitter=0.05):
        """
        Pose une pièce. `color` : teinte de base, assombrie en bas et éclaircie en haut (`shade`) ; `top` : seconde teinte
        vers laquelle la pièce se fond en montant ; `cap` : (teinte, part) — teinte franche au-dessus de cette part de
        la hauteur (neige d'un sommet, bande d'une tour). `ground` : hors repère local, la pièce est posée sur le
        relief à (x, y).
        """
        cap_color, cap_from = (rgb(cap[0]), cap[1]) if cap else (None, 2.0)
        base = rgb(color)
        top_color = rgb(top) if top is not None else None
        scale = (s, s, s) if isinstance(s, (int, float)) else s
        m = Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz), "XYZ").to_matrix().to_4x4() @ Matrix.Diagonal((*scale, 1.0))
        if self._frames:
            m = self._frames[-1] @ m
        elif ground:
            m = Matrix.Translation((0, 0, self.height(x, y))) @ m
        world = [m @ v for v in piece.verts]
        zs = [v.z for v in piece.verts]
        lo, span = min(zs), max(max(zs) - min(zs), 1e-6)
        wz = [v.z for v in world]
        wlo, wspan = min(wz), max(max(wz) - min(wz), 1e-6)
        vary = 1 + (self.rng.random() - 0.5) * 2 * jitter
        part = self.parts[bucket]
        start = len(part["verts"])
        for v, w in zip(piece.verts, world):
            c = base
            t = (v.z - lo) / span
            if t >= cap_from - 1e-6:
                c = cap_color
            elif top_color is not None:
                c = tuple(base[i] + (top_color[i] - base[i]) * t for i in range(3))
            k = (shade[0] + (shade[1] - shade[0]) * (w.z - wlo) / wspan) * vary if bucket == "lit" else 1.0
            part["colors"].append((c[0] * k, c[1] * k, c[2] * k))
            part["verts"].append(tuple(w))
        for f in piece.faces:
            part["faces"].append(tuple(start + i for i in f))
        return self

    def box(self, w, d, h, color, **at):
        return self.add(box_piece(w, d, h), color, **at)

    def cyl(self, r_top, r_bottom, h, color, seg=8, **at):
        return self.add(lathe_piece([(r_bottom, 0), (r_top, h)], seg), color, **at)

    def cone(self, r, h, color, seg=6, **at):
        return self.add(lathe_piece([(r, 0), (0, h)], seg), color, **at)

    def lathe(self, profile, color, seg=10, **at):
        return self.add(lathe_piece(profile, seg), color, **at)

    def prism(self, points, h, color, **at):
        return self.add(prism_piece(points, h), color, **at)

    def gable(self, w, d, h, color, **at):
        return self.add(gable_piece(w, d, h), color, **at)

    def hip(self, w, d, h, color, ridge=0.0, **at):
        return self.add(hip_piece(w, d, h, ridge), color, **at)

    def ball(self, r, color, detail=1, **at):
        return self.add(ico_piece(r, detail), color, **at)

    def dome(self, r, color, seg=12, rings=4, squash=1.0, **at):
        profile = [(r * math.cos(i / rings * math.pi / 2), r * squash * math.sin(i / rings * math.pi / 2)) for i in range(rings + 1)]
        return self.add(lathe_piece(profile, seg), color, **at)

    def blob(self, r, color, detail=2, rough=0.22, squash=(1, 1, 1), freq=1.1, **at):
        return self.add(blob_piece(r, detail, rough, squash, self.rng.random() * 50, freq), color, **at)

    def massif(self, profile, color, seg=9, rough=0.14, twist=0.3, **at):
        return self.add(massif_piece(profile, seg, rough, self.rng.random() * 40, twist), color, **at)

    def tube(self, path, radii, color, seg=6, **at):
        at.setdefault("ground", False)
        return self.add(tube_piece(path, radii, seg), color, **at)

    def torus(self, radius, tube, color, seg=20, tube_seg=5, a0=0.0, a1=TAU, **at):
        return self.add(torus_piece(radius, tube, seg, tube_seg, a0, a1), color, **at)

    def loft(self, sections, color, cap=True, **at):
        return self.add(loft_piece(sections, cap), color, **at)

    # --- Sol ---

    def ground(self, r, h, top, shore="sand", cliff=None, coves=(), amp=(0.11, 0.07, 0.045), phase=None, seg=32,
               beach=0.16, hills=(), rough=0.1, patch=None, hill_color=None, deep="deep", strata=None, east=None):
        """
        Socle de l'île. Le contour suit r·(1 + Σ ampᵢ·sin(nᵢ·a + phaseᵢ)) avec n = 2, 3, 5 et a = atan2(x, -y)
        (0 face au lecteur, π/2 à droite) : la carte retrace la même courbe pour y faire venir l'écume.

        Sans `cliff`, une grève de couleur `shore` monte en pente douce jusqu'au plateau (hauteur h). Avec `cliff`
        (une couleur de roche), le plateau tombe à pic dans la mer, sauf dans les `coves` : des criques
        (angle, demi-ouverture) où la grève revient. `hills` : bosses (x, y, hauteur, rayon) ; `patch` : seconde
        teinte du plateau, en plaques ; `hill_color` : teinte des hauteurs ; `strata` : seconde teinte de falaise.
        `east` : autres teintes pour la moitié droite de l'île (x > 0), parmi top, shore, cliff, strata, patch,
        hill_color — une île coupée en deux.
        """
        if phase is None:
            phase = tuple(self.rng.random() * TAU for _ in range(3))
        self.radius = r
        self.coast = {"radius": round(r * 0.985, 3), "amp": [round(a, 4) for a in amp], "phase": [round(p, 4) for p in phase]}
        k = beach / 0.16
        ts = [1.06, 1.0] + [1 - o * k for o in (0.012, 0.04, 0.085, 0.18, 0.27)]
        cliff_z = [-1.6, -0.06, 0.52 * h, 0.9 * h, h, h, h]
        beach_z = [-1.6, -0.06, 0.02, 0.08, min(0.2, 0.5 * h), min(0.36, 0.8 * h), h]
        self._ground = {"r": r, "h": h, "amp": amp, "phase": phase, "ts": ts, "cliff_z": cliff_z, "beach_z": beach_z,
                        "cliff": cliff is not None, "coves": list(coves), "hills": list(hills), "rough": rough,
                        "offset": Vector((self.rng.random() * 40, self.rng.random() * 40, 0))}
        offset = self._ground["offset"]
        inner = ts[-1]
        all_ts = ts + [inner * f for f in (0.84, 0.68, 0.52, 0.36, 0.2)]
        verts, colors, faces, rings = [], [], [], []
        c_deep = rgb(deep)

        def tints(top, shore, cliff, strata, patch, hill_color):
            c_cliff = rgb(cliff) if cliff else rgb(shore)
            return (rgb(top), rgb(shore), c_cliff, rgb(strata) if strata else tuple(v * 0.8 for v in c_cliff),
                    rgb(patch) if patch else None, rgb(hill_color) if hill_color else None)

        west = tints(top, shore, cliff, strata, patch, hill_color)
        e = east or {}
        other = tints(e.get("top", top), e.get("shore", shore), e.get("cliff", cliff), e.get("strata", strata),
                      e.get("patch", patch), e.get("hill_color", hill_color))
        c_top = west[0]
        for ti, t in enumerate(all_ts):
            ring = []
            for i in range(seg):
                a = i / seg * TAU + (0.5 / seg * TAU if ti % 2 else 0.0)
                rr = self.shore(a) * t
                x, y = math.sin(a) * rr, -math.cos(a) * rr
                z = self.height(x, y)
                side = other if east and x + 0.5 * noise.noise(Vector((y * 0.6, 3.3, 0)) + offset) > 0 else west
                c_top, c_shore, c_cliff, c_strata, c_patch, c_hill = side
                sandy = self._cove(a) > 0.5
                if ti == 0:
                    c = c_deep
                elif t > self._edge(a) + 1e-6:
                    if sandy:
                        c = tuple(v * (0.8 if ti == 1 else 0.94 + 0.1 * self.rng.random()) for v in c_shore)
                    else:
                        w = smoothstep(-0.3, 0.3, noise.noise(Vector((x * 0.5, y * 0.5, z * 1.7)) + offset))
                        c = tuple(c_cliff[j] + (c_strata[j] - c_cliff[j]) * w for j in range(3))
                        c = tuple(v * (0.62 if ti == 1 else 0.9 + 0.16 * self.rng.random()) for v in c)
                else:
                    c = c_top
                    if c_patch:
                        w = smoothstep(-0.15, 0.35, noise.noise(Vector((x, y, 0)) * 0.28 + offset))
                        c = tuple(c[j] + (c_patch[j] - c[j]) * w for j in range(3))
                    if c_hill:
                        w = smoothstep(0.25 * max(h, 0.6), 1.6 * max(h, 0.6), self._bumps(x, y))
                        c = tuple(c[j] + (c_hill[j] - c[j]) * w for j in range(3))
                    lift = 0.93 + 0.14 * self.rng.random()
                    c = tuple(v * lift for v in c)
                ring.append(len(verts))
                verts.append((x, y, z))
                colors.append(c)
            rings.append(ring)
        for ri, (a, b) in enumerate(zip(rings, rings[1:])):
            for i in range(seg):
                j = (i + 1) % seg
                # Anneaux décalés d'un demi-pas : des triangles, pour un relief à facettes franches.
                if ri % 2 == 0:
                    faces.append((a[i], a[j], b[i]))
                    faces.append((a[j], b[j], b[i]))
                else:
                    faces.append((a[i], b[j], b[i]))
                    faces.append((a[i], a[j], b[j]))
        center = len(verts)
        verts.append((0, 0, self.height(0, 0)))
        colors.append(west[0])
        last = rings[-1]
        for i in range(seg):
            faces.append((last[i], last[(i + 1) % seg], center))
        part = self.parts["lit"]
        start = len(part["verts"])
        part["verts"] += verts
        part["colors"] += colors
        part["faces"] += [tuple(start + i for i in f) for f in faces]
        return self

    def footprint(self, r):
        """Décor sans terre (navire, île sur les nuages…) : fixe seulement son emprise sur la carte."""
        self.radius = r
        return self

    def shore(self, a):
        """Rayon de la rive dans la direction a = atan2(x, -y)."""
        g = self._ground
        if g is None:
            return self.radius
        amp, ph = g["amp"], g["phase"]
        return g["r"] * (1 + amp[0] * math.sin(2 * a + ph[0]) + amp[1] * math.sin(3 * a + ph[1]) + amp[2] * math.sin(5 * a + ph[2]))

    def _cove(self, a):
        """1 là où la rive est une grève, 0 là où c'est une falaise."""
        g = self._ground
        if not g["cliff"]:
            return 1.0
        best = 0.0
        for center, half in g["coves"]:
            delta = abs((a - center + math.pi) % TAU - math.pi)
            best = max(best, 1 - smoothstep(half * 0.55, half, delta))
        return best

    def _edge(self, a):
        """Part du rayon où commence le plateau."""
        ts = self._ground["ts"]
        return ts[6] if self._cove(a) > 0.5 else ts[4]

    def _bumps(self, x, y):
        total = 0.0
        for hx, hy, hh, hr in self._ground["hills"]:
            total += hh * math.exp(-((x - hx) ** 2 + (y - hy) ** 2) / (hr * hr))
        return total

    def height(self, x, y):
        """Altitude du sol en (x, y) ; 0 tant qu'aucun sol n'est posé."""
        g = self._ground
        if g is None:
            return 0.0
        rho = math.hypot(x, y)
        a = math.atan2(x, -y)
        t = rho / self.shore(a) if rho > 1e-6 else 0.0
        ts = g["ts"]
        cove = self._cove(a)

        def along(zs):
            if t >= ts[0]:
                return zs[0]
            if t <= ts[-1]:
                return zs[-1]
            for i in range(len(ts) - 1):
                if ts[i + 1] <= t <= ts[i]:
                    return zs[i + 1] + (zs[i] - zs[i + 1]) * (t - ts[i + 1]) / (ts[i] - ts[i + 1])
            return zs[-1]

        base = along(g["cliff_z"]) * (1 - cove) + along(g["beach_z"]) * cove
        edge = ts[4] + (ts[6] - ts[4]) * cove
        w = 1 - smoothstep(edge - 0.1, edge, t)
        rough = g["rough"] * max(g["h"], 0.5) * noise.noise(Vector((x, y, 0)) * 0.45 + g["offset"])
        return base + w * (self._bumps(x, y) + rough)

    def inside(self, x, y, margin=0.07):
        """Vrai si (x, y) est sur le plateau, à `margin` (part du rayon) de son bord."""
        if self._ground is None:
            return math.hypot(x, y) < self.radius * (1 - margin)
        a = math.atan2(x, -y)
        return math.hypot(x, y) < self.shore(a) * (self._edge(a) - margin)

    def point(self, a, t=1.0):
        """Point (x, y) dans la direction a, à la part t du rayon de la rive."""
        rr = self.shore(a) * t
        return math.sin(a) * rr, -math.cos(a) * rr

    # --- Semis ---

    def reserve(self, x, y, r):
        """Réserve un disque : le semis n'y posera rien."""
        self._reserved.append((x, y, r))
        return self

    def free(self, x, y, r):
        return all(math.hypot(x - ox, y - oy) >= r + orr for ox, oy, orr in self._reserved)

    def scatter(self, n, r_min, r_max, gap, fn, margin=0.07, tries=40, sector=None):
        """Sème jusqu'à n objets dans la couronne [r_min, r_max], espacés de `gap`, hors des zones réservées."""
        placed = 0
        for _ in range(n * tries):
            if placed >= n:
                break
            a = self.rand(*sector) if sector else self.rand(0, TAU)
            rho = math.sqrt(self.rand(r_min * r_min, r_max * r_max))
            x, y = math.sin(a) * rho, -math.cos(a) * rho
            if self._ground is not None and not self.inside(x, y, margin):
                continue
            if not self.free(x, y, gap / 2):
                continue
            self.reserve(x, y, gap / 2)
            fn(x, y, placed)
            placed += 1
        return placed

    # --- Export ---

    def stats(self):
        return {name: (len(p["verts"]), sum(max(1, len(f) - 2) for f in p["faces"])) for name, p in self.parts.items()}

    def finish(self, glb_path, previews=(), meta_path=None):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene = bpy.context.scene
        objects = []
        top = 0.0
        for name, part in self.parts.items():
            if not part["faces"]:
                continue
            mesh = bpy.data.meshes.new(name)
            mesh.from_pydata(part["verts"], [], part["faces"])
            mesh.update()
            # Chaque pièce est un volume fermé : Blender retourne ses faces vers l'extérieur, quel que soit l'ordre
            # dans lequel elles ont été écrites (la carte n'affiche que les faces avant).
            bm = bmesh.new()
            bm.from_mesh(mesh)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.to_mesh(mesh)
            bm.free()
            attr = mesh.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
            flat = []
            for c in part["colors"]:
                flat += (min(1.0, c[0]), min(1.0, c[1]), min(1.0, c[2]), 1.0)
            attr.data.foreach_set("color", flat)
            mesh.color_attributes.active_color = attr
            mesh.color_attributes.render_color_index = 0
            mesh.materials.append(_material(name))
            obj = bpy.data.objects.new(name, mesh)
            scene.collection.objects.link(obj)
            objects.append(obj)
            if name != "glass":
                top = max(top, max(v[2] for v in part["verts"]))
        self.top = round(top, 2)

        os.makedirs(os.path.dirname(glb_path), exist_ok=True)
        for obj in objects:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = objects[0]
        bpy.ops.export_scene.gltf(
            filepath=glb_path,
            export_format="GLB",
            use_selection=True,
            export_yup=True,
            export_apply=True,
            export_normals=False,
            export_texcoords=False,
            export_tangents=False,
            export_materials="EXPORT",
            export_vertex_color="ACTIVE",
            export_all_vertex_colors=False,
            export_active_vertex_color_when_no_material=True,
            export_cameras=False,
            export_lights=False,
            export_animations=False,
            export_skins=False,
            export_morph=False,
            export_draco_mesh_compression_enable=True,
            export_draco_mesh_compression_level=7,
            export_draco_position_quantization=14,
            export_draco_color_quantization=10,
        )
        with open(glb_path, "rb") as fh:
            data = fh.read()
        stats = self.stats()
        meta = {
            "radius": round(self.radius, 2),
            "top": self.top,
            "coast": self.coast,
            "version": f"{zlib.crc32(data):08x}",
            "bytes": len(data),
            "triangles": sum(t for _, t in stats.values()),
        }
        if meta_path:
            os.makedirs(os.path.dirname(meta_path), exist_ok=True)
            with open(meta_path, "w", encoding="utf-8") as fh:
                json.dump(meta, fh, indent=2)
        if previews:
            _stage(scene)
            for path, camera in previews:
                _render(scene, path, self.radius, self.top, camera)
        return meta


def _material(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()
    out = tree.nodes.new("ShaderNodeOutputMaterial")
    attr = tree.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Col"
    if name == "glow":
        shader = tree.nodes.new("ShaderNodeEmission")
        shader.inputs["Strength"].default_value = 1.6
        tree.links.new(attr.outputs["Color"], shader.inputs["Color"])
        tree.links.new(shader.outputs["Emission"], out.inputs["Surface"])
    else:
        shader = tree.nodes.new("ShaderNodeBsdfPrincipled")
        shader.inputs["Roughness"].default_value = 0.92 if name == "lit" else 0.2
        tree.links.new(attr.outputs["Color"], shader.inputs["Base Color"])
        if name == "glass":
            shader.inputs["Alpha"].default_value = 0.34
            try:
                mat.surface_render_method = "BLENDED"
            except Exception:
                pass
        tree.links.new(shader.outputs["BSDF"], out.inputs["Surface"])
    # Comme sur la carte : une face écrite à l'envers disparaît, et se voit donc dans l'aperçu.
    mat.use_backface_culling = name != "glass"
    return mat


def _stage(scene):
    """Décor de l'aperçu : la mer et le soleil de la carte."""
    sea_mesh = bpy.data.meshes.new("sea")
    s = 400
    sea_mesh.from_pydata([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [], [(0, 1, 2, 3)])
    sea_mat = bpy.data.materials.new("sea")
    sea_mat.use_nodes = True
    bsdf = sea_mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*rgb("#0d2c45"), 1)
    bsdf.inputs["Roughness"].default_value = 0.6
    sea_mesh.materials.append(sea_mat)
    scene.collection.objects.link(bpy.data.objects.new("sea", sea_mesh))

    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = 3.1
    sun.color = (1.0, 0.94, 0.82)
    sun_obj = bpy.data.objects.new("sun", sun)
    scene.collection.objects.link(sun_obj)
    # Soleil de la carte : three (-80, 120, 60) → Blender (-80, -60, 120).
    sun_obj.rotation_euler = Vector((-80, -60, 120)).to_track_quat("Z", "Y").to_euler()
    world = bpy.data.worlds.new("world")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (*rgb("#8fb4e8"), 1)
    bg.inputs["Strength"].default_value = 0.85
    scene.world = world


def _render(scene, path, radius, top, camera=None):
    """Aperçu depuis une caméra placée comme celle du lecteur."""
    camera = camera or {}
    cam = bpy.data.cameras.new("cam")
    cam.lens_unit = "FOV"
    cam.angle = math.radians(camera.get("fov", 30))
    cam_obj = bpy.data.objects.new("cam", cam)
    scene.collection.objects.link(cam_obj)
    polar = camera.get("polar", 0.95)
    azimuth = camera.get("azimuth", 0.0)
    target = Vector((0, 0, camera.get("look", top * 0.3)))
    reach = math.hypot(radius * 1.2, top * 0.55) * camera.get("zoom", 1.0)
    dist = camera.get("distance", reach / math.tan(cam.angle / 2))
    direction = Vector((math.sin(polar) * math.sin(azimuth), -math.sin(polar) * math.cos(azimuth), math.cos(polar)))
    cam_obj.location = target + direction * dist
    cam_obj.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = camera.get("width", 720)
    scene.render.resolution_y = camera.get("height", 560)
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = path
    scene.view_settings.view_transform = "Standard"
    try:
        scene.eevee.taa_render_samples = 16
    except Exception:
        pass
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.render.render(write_still=True)
