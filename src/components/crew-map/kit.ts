/**
 * Boîte à outils pour construire les îles de la carte : des formes simples assemblées puis fusionnées
 * en un seul maillage par île (flat shading, couleurs par sommet). Tout est procédural et déterministe :
 * aucune texture, aucun modèle externe, donc rien à charger.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rng } from "./math";

/** `lit` : éclairé · `glow` : lumineux (fenêtres, lave, néons) · `glass` : translucide (bulles, dômes). */
export type Bucket = "lit" | "glow" | "glass";

export interface Placement {
  x?: number;
  y?: number;
  z?: number;
  /** Rotations en radians : l'inclinaison (rx, rz) s'applique avant le lacet (ry). */
  rx?: number;
  ry?: number;
  rz?: number;
  /** Échelle uniforme ou par axe. */
  s?: number | readonly [number, number, number];
  bucket?: Bucket;
  /** Place la pièce par rapport à la mer plutôt qu'au plateau de l'île. */
  sea?: boolean;
  /** Variation de teinte aléatoire de la pièce (0 = aucune). */
  jitter?: number;
}

export const PALETTE = {
  grass: "#63b36f",
  grassLight: "#8ccf7a",
  grassDeep: "#3e8f5a",
  leaf: "#4fa863",
  leafDark: "#2e7a4d",
  pine: "#2f7a5a",
  sand: "#e6d3a0",
  sandDeep: "#d1b377",
  dirt: "#8b6b4a",
  rock: "#9aa0ad",
  rockDark: "#5d6371",
  snow: "#f2f7ff",
  ice: "#9fd9f2",
  water: "#4aa3df",
  wood: "#8b5a3c",
  woodDark: "#5e3b27",
  wall: "#f1e8d6",
  wallWarm: "#e9cfa6",
  wallPink: "#f3c9c0",
  roofRed: "#d3503f",
  roofBlue: "#3f66b0",
  roofTeal: "#2f8f8a",
  roofOrange: "#e8843a",
  roofDark: "#3b3b4a",
  gold: "#f6c453",
  steel: "#6b7385",
} as const;

export const islandMaterials = {
  lit: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  glass: new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    transparent: true,
    opacity: 0.34,
    roughness: 0.2,
    metalness: 0.1,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
};

// Couleurs avivées : le décor est mis en couleurs comme une planche de manga, plus saturé que ne le rend l'éclairage.
islandMaterials.lit.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <dithering_fragment>",
    `float cmLuma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
     gl_FragColor.rgb = mix(vec3(cmLuma), gl_FragColor.rgb, 1.32);
     #include <dithering_fragment>`,
  );
};

// Les matériaux des îles sont communs à toutes les îles : on ne les libère jamais île par île.
for (const material of Object.values(islandMaterials)) material.userData.shared = true;

const matrix = new THREE.Matrix4();
const quaternion = new THREE.Quaternion();
const euler = new THREE.Euler(0, 0, 0, "YXZ");
const position = new THREE.Vector3();
const scale = new THREE.Vector3();
const tint = new THREE.Color();

export interface GroundSpec {
  /** Rayon de l'île au niveau de la mer. */
  r: number;
  /** Hauteur du plateau au-dessus de l'eau. */
  h: number;
  top: string;
  shore: string;
  /** Palette de la moitié est (x > 0) : île coupée en deux. */
  top2?: string;
  shore2?: string;
}

/** Rive d'une île, telle que `ground()` la dessine : le shader d'écume la retrace à l'identique. */
export interface Coast {
  /** Rayon moyen de la rive, au niveau de la mer. */
  radius: number;
  /** Amplitudes des trois sinusoïdes (2, 3 et 5 lobes) qui rendent le contour irrégulier. */
  amp: readonly [number, number, number];
  /** Leurs phases. */
  phase: readonly [number, number, number];
}

/** Amplitudes du contour que dessine `Kit.ground`. */
export const COAST_AMP = [0.11, 0.07, 0.045] as const;

export class Kit {
  readonly rand: () => number;
  /** Hauteur du sol : les pièces ajoutées après `ground()` y sont posées (sauf avec `sea`). */
  base = 0;
  /** Contour du sol posé par `ground()` ; nul pour un décor sans terre (navire, île du ciel…). */
  coast: Coast | null = null;
  private parts: Record<Bucket, THREE.BufferGeometry[]> = { lit: [], glow: [], glass: [] };

  constructor(seed: number) {
    this.rand = rng(seed);
  }

  /** Ajoute une géométrie ; `color` est la teinte de base, éclaircie vers le haut de la pièce. */
  add(geometry: THREE.BufferGeometry, color: string, at: Placement = {}): this {
    const bucket = at.bucket ?? "lit";
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    geometry.dispose();
    g.deleteAttribute("uv");
    g.computeBoundingBox();
    const box = g.boundingBox!;
    const span = Math.max(box.max.y - box.min.y, 1e-6);
    const base = tint.set(color);
    const vary = 1 + (this.rand() - 0.5) * 2 * (at.jitter ?? 0.06);
    const pos = g.getAttribute("position");
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const shade = bucket === "lit" ? (0.78 + 0.3 * ((pos.getY(i) - box.min.y) / span)) * vary : 1;
      colors[i * 3] = base.r * shade;
      colors[i * 3 + 1] = base.g * shade;
      colors[i * 3 + 2] = base.b * shade;
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    this.place(g, at);
    this.parts[bucket].push(g);
    return this;
  }

  /** Ajoute une géométrie déjà colorée (attribut `color`). */
  addColored(geometry: THREE.BufferGeometry, at: Placement = {}): this {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    geometry.dispose();
    g.deleteAttribute("uv");
    this.place(g, at);
    this.parts[at.bucket ?? "lit"].push(g);
    return this;
  }

  private place(g: THREE.BufferGeometry, at: Placement) {
    euler.set(at.rx ?? 0, at.ry ?? 0, at.rz ?? 0, "YXZ");
    quaternion.setFromEuler(euler);
    position.set(at.x ?? 0, (at.y ?? 0) + (at.sea ? 0 : this.base), at.z ?? 0);
    const s = at.s ?? 1;
    if (typeof s === "number") scale.set(s, s, s);
    else scale.set(s[0], s[1], s[2]);
    g.applyMatrix4(matrix.compose(position, quaternion, scale));
  }

  /** Cône posé sur y = 0. */
  cone(r: number, h: number, color: string, at?: Placement, segments = 6) {
    return this.add(new THREE.ConeGeometry(r, h, segments).translate(0, h / 2, 0), color, at);
  }

  /** Cylindre (ou tronc de cône) posé sur y = 0. */
  cyl(rTop: number, rBottom: number, h: number, color: string, at?: Placement, segments = 8) {
    return this.add(new THREE.CylinderGeometry(rTop, rBottom, h, segments).translate(0, h / 2, 0), color, at);
  }

  /** Pavé posé sur y = 0. */
  box(w: number, h: number, d: number, color: string, at?: Placement) {
    return this.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), color, at);
  }

  /** Pyramide à base rectangulaire posée sur y = 0 (toits). */
  pyramid(w: number, h: number, d: number, color: string, at: Placement = {}) {
    const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0);
    return this.add(g, color, { ...at, s: [w, h, d] });
  }

  /** Boule facettée centrée sur son origine (détail 0 = très anguleux, 1 = arrondi). */
  ball(r: number, color: string, at?: Placement, detail = 1) {
    return this.add(new THREE.IcosahedronGeometry(r, detail), color, at);
  }

  /** Demi-sphère posée sur y = 0. */
  dome(r: number, color: string, at?: Placement) {
    return this.add(new THREE.SphereGeometry(r, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), color, at);
  }

  /** Anneau posé à plat sur y = 0. */
  ring(radius: number, tube: number, color: string, at?: Placement, segments = 22) {
    return this.add(new THREE.TorusGeometry(radius, tube, 4, segments).rotateX(Math.PI / 2).translate(0, tube, 0), color, at);
  }

  /** Plateau de terre au profil adouci, au contour irrégulier (même graine = même île). */
  ground({ r, h, top, shore, top2, shore2 }: GroundSpec): this {
    const SEG = 18;
    // Du fond vers le sommet : un profil descendant donnerait des faces retournées.
    const profile: Array<[number, number, string]> = [
      [r * 1.04, -1.6, "#1d3a52"],
      [r * 1.04, -0.05, shore],
      [r * 0.97, h * 0.3, shore],
      [r * 0.86, h * 0.82, top],
      [r * 0.52, h, top],
      [0, h, top],
    ];
    const geo = new THREE.LatheGeometry(
      profile.map(([x, y]) => new THREE.Vector2(x, y)),
      SEG,
    );
    const phase = [this.rand() * 6.28, this.rand() * 6.28, this.rand() * 6.28] as const;
    // La pente coupe le niveau de la mer à ~1,03 r ; l'écume part un peu en dessous, la terre la recouvre.
    this.coast = { radius: r * 1.02, amp: COAST_AMP, phase };
    const jitter = Array.from({ length: SEG + 1 }, () => this.rand() - 0.5);
    const pos = geo.getAttribute("position");
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const ring = Math.floor(i / profile.length);
      const j = i % profile.length;
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const angle = Math.atan2(x, z);
      // Contour irrégulier : somme de sinusoïdes entières, donc continue sur la couture.
      const wobble =
        1 +
        COAST_AMP[0] * Math.sin(2 * angle + phase[0]) +
        COAST_AMP[1] * Math.sin(3 * angle + phase[1]) +
        COAST_AMP[2] * Math.sin(5 * angle + phase[2]);
      pos.setX(i, x * wobble);
      pos.setZ(i, z * wobble);
      if (j === 3 || j === 4) pos.setY(i, pos.getY(i) + jitter[ring % SEG] * h * 0.3);
      const east = top2 !== undefined && x > 0.001;
      c.set(east ? (j >= 3 ? top2 : (shore2 ?? shore)) : profile[j][2]);
      const lift = 0.9 + 0.2 * ((ring % 3) / 2);
      colors[i * 3] = c.r * lift;
      colors[i * 3 + 1] = c.g * lift;
      colors[i * 3 + 2] = c.b * lift;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    this.addColored(geo);
    this.base = h;
    return this;
  }

  /** Fusionne les pièces : un maillage par catégorie de matériau. */
  build(): THREE.Group {
    const group = new THREE.Group();
    for (const bucket of ["lit", "glow", "glass"] as const) {
      const list = this.parts[bucket];
      if (!list.length) continue;
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, islandMaterials[bucket]);
      if (bucket === "glass") mesh.renderOrder = 2;
      group.add(mesh);
    }
    return group;
  }
}

/** Libère la géométrie des maillages d'un groupe (les matériaux sont partagés : on n'y touche pas). */
export function disposeGroup(group: THREE.Object3D) {
  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose();
  });
}

/* --- Motifs réutilisables --------------------------------------------------- */

export function house(
  k: Kit,
  x: number,
  z: number,
  o: { rot?: number; w?: number; h?: number; d?: number; wall?: string; roof?: string; y?: number } = {},
) {
  const { rot = 0, w = 1.7, h = 1.15, d = 1.4, wall = PALETTE.wall, roof = PALETTE.roofRed, y = 0 } = o;
  k.box(w, h, d, wall, { x, y, z, ry: rot });
  k.pyramid(w * 1.2, h * 0.8, d * 1.2, roof, { x, y: y + h, z, ry: rot });
  k.box(0.28, 0.45, 0.04, "#ffd98a", {
    x: x + Math.sin(rot) * (d / 2 + 0.01),
    y: y + 0.2,
    z: z + Math.cos(rot) * (d / 2 + 0.01),
    ry: rot,
    bucket: "glow",
  });
}

export function tree(k: Kit, x: number, z: number, s = 1, leaf: string = PALETTE.leaf) {
  k.cyl(0.13 * s, 0.2 * s, 0.9 * s, PALETTE.wood, { x, z }, 5);
  k.ball(0.78 * s, leaf, { x, y: 1.35 * s, z }, 0);
}

export function pine(k: Kit, x: number, z: number, s = 1, snow = false) {
  const body = snow ? PALETTE.snow : PALETTE.pine;
  k.cyl(0.12 * s, 0.16 * s, 0.5 * s, PALETTE.woodDark, { x, z }, 5);
  k.cone(0.95 * s, 1.3 * s, body, { x, y: 0.4 * s, z }, 6);
  k.cone(0.72 * s, 1.1 * s, body, { x, y: 1.1 * s, z }, 6);
  k.cone(0.46 * s, 0.9 * s, snow ? "#e3eefb" : "#3b8f68", { x, y: 1.75 * s, z }, 6);
}

export function palm(k: Kit, x: number, z: number, s = 1, yaw = 0, leaf: string = PALETTE.leaf) {
  const lean = 0.2;
  k.cyl(0.1 * s, 0.16 * s, 1.9 * s, PALETTE.wood, { x, z, rx: lean, ry: yaw }, 5);
  const tx = x + Math.sin(yaw) * Math.sin(lean) * 1.9 * s;
  const tz = z + Math.cos(yaw) * Math.sin(lean) * 1.9 * s;
  const ty = Math.cos(lean) * 1.9 * s;
  k.ball(0.85 * s, leaf, { x: tx, y: ty + 0.05, z: tz, s: [1, 0.38, 1], ry: yaw }, 0);
  k.ball(0.45 * s, leaf, { x: tx, y: ty + 0.28 * s, z: tz }, 0);
}

export function rock(k: Kit, x: number, z: number, s = 1, color: string = PALETTE.rock) {
  k.ball(0.7 * s, color, { x, y: 0.3 * s, z, s: [1, 0.65, 1], ry: k.rand() * 3 }, 0);
}

export function tower(k: Kit, x: number, z: number, r: number, h: number, wall: string, roof: string, y = 0) {
  k.cyl(r * 0.85, r, h, wall, { x, y, z }, 8);
  k.cone(r * 1.25, r * 1.5, roof, { x, y: y + h, z }, 8);
}

export function dock(k: Kit, x: number, z: number, rot = 0) {
  k.box(0.9, 0.14, 3.2, PALETTE.wood, { x, y: 0.28, z, ry: rot, sea: true });
  for (const dz of [-1.4, 0, 1.4]) {
    k.cyl(0.07, 0.07, 0.55, PALETTE.woodDark, { x: x - 0.4, z: z + dz, sea: true }, 4);
    k.cyl(0.07, 0.07, 0.55, PALETTE.woodDark, { x: x + 0.4, z: z + dz, sea: true }, 4);
  }
}

/** Petit bateau : coque, mât et voile. */
export function boat(k: Kit, x: number, z: number, rot = 0, sail = "#fff6e0") {
  k.box(0.8, 0.3, 1.9, PALETTE.wood, { x, y: 0.05, z, ry: rot, sea: true });
  k.cyl(0.04, 0.04, 1.8, PALETTE.woodDark, { x, y: 0.3, z, ry: rot, sea: true }, 4);
  k.box(0.05, 1.1, 0.8, sail, { x: x + 0.02, y: 0.7, z, ry: rot, sea: true });
}

/** Répartit `n` éléments sur une couronne, sans qu'ils se touchent (rejet aléatoire). */
export function scatter(
  k: Kit,
  n: number,
  rMin: number,
  rMax: number,
  gap: number,
  fn: (x: number, z: number, i: number) => void,
) {
  const placed: Array<[number, number]> = [];
  let tries = 0;
  while (placed.length < n && tries++ < n * 50) {
    const a = k.rand() * Math.PI * 2;
    const r = rMin + Math.sqrt(k.rand()) * (rMax - rMin);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (placed.some(([px, pz]) => (px - x) ** 2 + (pz - z) ** 2 < gap * gap)) continue;
    placed.push([x, z]);
    fn(x, z, placed.length - 1);
  }
}
