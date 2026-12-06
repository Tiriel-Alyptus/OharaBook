/**
 * Scène « Voyage » : une carte marine à plat, vue en perspective. Le brouillard recouvre tout ce que
 * le lecteur n'a pas encore parcouru ; le bateau s'avance le long de la route et dissipe la brume
 * sur son passage. Rien n'est dessiné avant d'avoir été visité.
 */
import * as THREE from "three";
import { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import {
  CHARACTERS,
  CHARACTER_BY_ID,
  PLACES,
  PLACE_BY_ID,
  RED_LINE_X,
  STANCES,
  nameAt,
  shipAt,
  stancesAt,
  visitsAt,
  type MapPlace,
  type Region,
  type ShipId,
  type Visit,
} from "@/data/crew-map";
import { buildIsland, islandRadius, type Island } from "./islands";
import { Kit, PALETTE, islandMaterials } from "./kit";
import { clamp, damp, easeOutBack, hash, smoothstep } from "./math";
import { HULLS, disposeHull, hasHull, loadHullModel } from "./ships";
import { declutter, disposeTree, glowTexture, initials, type LabelSlot } from "./three-utils";
import type { MapView, RelationFilters, Selection, StageHost } from "./types";

const TAU = Math.PI * 2;
const BOUNDS = { minX: -215, maxX: 175, minZ: -95, maxZ: 70 };
const MASK_W = 1024;
const PPU = MASK_W / (BOUNDS.maxX - BOUNDS.minX);
const MASK_H = Math.round((BOUNDS.maxZ - BOUNDS.minZ) * PPU);
/** Rayon de brume dissipée autour d'un lieu atteint, et demi-largeur du couloir le long de la route. */
const REVEAL = 30;
const CORRIDOR = 7;
const FOG_Y = 6.5;
const DEFAULT_DISTANCE = 82;
/** Inclinaison de la vue d'ensemble (0 = à la verticale). */
const OVERVIEW_POLAR = 0.66;
/** Recul maximal de la caméra : assez pour embrasser toute la carte, même sur un écran étroit. */
const MAX_DISTANCE = 420;
const POLAR = 0.95;
const TARGET_MIN = new THREE.Vector3(-205, 0, -85);
const TARGET_MAX = new THREE.Vector3(165, 0, 62);

const GOLD = new THREE.Color("#f6c453");
const FOAM = new THREE.Color("#cfeaff");

const REGION_NAMES: Record<Region, string> = {
  "east-blue": "East Blue",
  paradise: "Paradis",
  "new-world": "Nouveau Monde",
};

/* --- Shaders -------------------------------------------------------------- */

const NOISE = /* glsl */ `
float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i), b = hash21(i + vec2(1.0, 0.0)), c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p){ float s = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.3; a *= 0.5; } return s; }
`;

const WORLD_VERTEX = /* glsl */ `
varying vec3 vWorld;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const SEA_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uLine;
uniform vec3 uBg;
uniform vec3 uCam;
varying vec3 vWorld;
${NOISE}
void main(){
  vec2 p = vWorld.xz;
  float lat = exp(-pow((p.y + 6.0) / 52.0, 2.0));
  float n = fbm(p * 0.018);
  vec3 col = mix(uDeep, uShallow, clamp(lat * 0.55 + n * 0.5, 0.0, 1.0));
  float w1 = fbm(p * vec2(0.22, 0.34) + vec2(uTime * 0.045, uTime * 0.02));
  float w2 = fbm(p * vec2(0.55, 0.75) - vec2(uTime * 0.03, uTime * 0.05));
  float crest = smoothstep(0.57, 0.63, w1) * (1.0 - smoothstep(0.63, 0.72, w1));
  col += uLine * crest * 0.2 + uLine * smoothstep(0.62, 0.72, w2) * 0.05;
  vec2 q = p / 10.0;
  vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q);
  float minor = 1.0 - min(min(g.x, g.y), 1.0);
  vec2 q5 = p / 50.0;
  vec2 g5 = abs(fract(q5 - 0.5) - 0.5) / fwidth(q5);
  float major = 1.0 - min(min(g5.x, g5.y), 1.0);
  col += uLine * (minor * 0.045 + major * 0.13);
  // La mer s'efface dans le lointain ; plus la caméra est haute, plus ce lointain recule.
  float dist = distance(p, uCam.xz);
  col = mix(col, uBg, smoothstep(150.0 + uCam.y * 1.1, 340.0 + uCam.y * 2.0, dist));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

const FOG_FRAGMENT = /* glsl */ `
uniform sampler2D uMask;
uniform vec4 uBounds;
uniform float uTime;
uniform vec3 uFog;
uniform vec3 uEdge;
varying vec3 vWorld;
${NOISE}
void main(){
  vec2 uv = (vWorld.xz - uBounds.xy) / (uBounds.zw - uBounds.xy);
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  float m = texture2D(uMask, uv).r * inside;
  vec2 drift = vec2(uTime * 0.010, -uTime * 0.006);
  float n = fbm(vWorld.xz * 0.05 + drift);
  float n2 = fbm(vWorld.xz * 0.14 - drift * 2.0 + 7.0);
  float e = m + (n - 0.5) * 0.7 * (1.0 - 0.5 * m);
  float cover = 1.0 - smoothstep(0.3, 0.62, e);
  float rim = smoothstep(0.32, 0.45, e) * (1.0 - smoothstep(0.45, 0.62, e));
  vec3 col = uFog * (0.7 + 0.7 * n2);
  vec2 cell = fract(vWorld.xz * 0.2) - 0.5;
  col += uEdge * 0.05 * smoothstep(0.12, 0.0, length(cell)) * cover;
  col += uEdge * rim * 0.55;
  float a = clamp(cover * 0.985 + rim * 0.35, 0.0, 1.0);
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}
`;

const ROUTE_VERTEX = /* glsl */ `
uniform float uRadius;
varying float vU;
varying float vRim;
void main(){
  vec3 center = position - normal;
  vec3 p = center + normal * uRadius;
  vU = uv.x;
  vec3 nv = normalize(normalMatrix * normal);
  vRim = pow(abs(nv.z), 1.3);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const ROUTE_FRAGMENT = /* glsl */ `
uniform float uLength;
uniform float uShip;
uniform float uTime;
uniform float uAlpha;
uniform float uDash;
uniform vec3 uColor;
varying float vU;
varying float vRim;
void main(){
  float d = vU * uLength;
  if (d > uShip) discard;
  float head = smoothstep(30.0, 0.0, uShip - d);
  float dash = mix(1.0, step(0.5, fract((d - uTime * 5.0) / 4.0)), uDash);
  float a = uAlpha * (0.45 + 0.55 * dash) * (0.95 + 0.6 * head) * vRim;
  gl_FragColor = vec4(uColor * (1.0 + head * 0.5), a);
  #include <colorspace_fragment>
}
`;

/* --- Route ---------------------------------------------------------------- */

interface RouteStop {
  place: MapPlace;
  chapter: number;
  /** Distance parcourue sur la route à l'arrivée. */
  dist: number;
}

interface RouteData {
  curve: THREE.CatmullRomCurve3 | null;
  length: number;
  stops: RouteStop[];
}

/** Échelle d'une île : bornée par l'espace que lui laissent ses voisines. */
const islandScale = (id: string, radius: number) => clamp((0.46 * (NEAREST.get(id) ?? 30)) / radius, 0.5, 1.05);

/** Point d'amarrage : sur la rive, du côté d'où vient le bateau (à défaut, côté sud, face à la caméra). */
function dockPoint(place: MapPlace, from?: MapPlace): THREE.Vector3 {
  let dx = from ? from.x - place.x : 0;
  let dz = from ? from.z - place.z : 1;
  const len = Math.hypot(dx, dz);
  if (len < 0.01) {
    dx = 0;
    dz = 1;
  } else {
    dx /= len;
    dz /= len;
  }
  // Le contour irrégulier du sol déborde de jusqu'à 27 % du rayon nominal.
  const radius = islandRadius(place.kind);
  const reach = radius * islandScale(place.id, radius) * 1.3 + 1.2;
  return new THREE.Vector3(place.x + dx * reach, 0.55, place.z + dz * reach);
}

/**
 * Courbe passant par chaque étape, avec un léger détour entre deux lieux pour éviter les lignes droites.
 * Le bateau passe sous les îles traversées, mais s'arrête sur la rive de la dernière.
 */
function buildRoute(visits: readonly Visit[]): RouteData {
  const stops: RouteStop[] = visits.map((v) => ({ place: PLACE_BY_ID.get(v.place)!, chapter: v.chapter, dist: 0 }));
  if (stops.length < 2) return { curve: null, length: 0, stops };
  const points: THREE.Vector3[] = [];
  stops.forEach((stop, i) => {
    const p = i === stops.length - 1 ? dockPoint(stop.place, stops[i - 1].place) : new THREE.Vector3(stop.place.x, 0.55, stop.place.z);
    if (i > 0) {
      const prev = points[points.length - 1];
      const dx = p.x - prev.x;
      const dz = p.z - prev.z;
      const len = Math.hypot(dx, dz) || 1;
      const side = hash(stops[i - 1].place.id + stop.place.id) & 1 ? 1 : -1;
      const offset = Math.min(9, len * 0.14) * side;
      points.push(new THREE.Vector3((prev.x + p.x) / 2 - (dz / len) * offset, 0.55, (prev.z + p.z) / 2 + (dx / len) * offset));
    }
    points.push(p);
  });
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
  const per = 40;
  curve.arcLengthDivisions = (points.length - 1) * per;
  const lengths = curve.getLengths();
  stops.forEach((stop, i) => {
    stop.dist = lengths[Math.min(lengths.length - 1, i * 2 * per)];
  });
  return { curve, length: lengths[lengths.length - 1], stops };
}

/* --- Îles ----------------------------------------------------------------- */

interface IslandEntry {
  place: MapPlace;
  island: Island;
  /** Échelle de base, adaptée à l'espace laissé par les îles voisines. */
  base: number;
  root: THREE.Group;
  /** Échelle d'apparition courante (0 = absente). */
  scale: number;
  alive: boolean;
  firstDist: number;
  hit: THREE.Mesh;
  ring: THREE.Mesh;
  ringMaterial: THREE.MeshBasicMaterial;
  halo: THREE.Mesh;
  label: CSS2DObject;
  chip: HTMLElement;
  count: HTMLElement;
  sub: HTMLElement;
  slot: LabelSlot;
  hover: number;
  select: number;
}

/** Distance de chaque lieu à son plus proche voisin : borne la taille des îles. */
const NEAREST = new Map<string, number>(
  PLACES.map((p) => [
    p.id,
    Math.min(...PLACES.filter((q) => q.id !== p.id).map((q) => Math.hypot(p.x - q.x, p.z - q.z))),
  ]),
);

/**
 * Barque dessinée à la main : elle porte l'équipage avant le Vogue Merry (chapitre 41) et tient la place
 * d'un navire le temps que son modèle 3D se charge.
 */
const DINGHY_SCALE = 1.1;
const DINGHY_LENGTH = 5.1;

function makeShip(): THREE.Group {
  const k = new Kit(7);
  const shape = new THREE.Shape();
  shape.moveTo(-1.9, -0.8);
  shape.lineTo(1.2, -0.8);
  shape.quadraticCurveTo(2.7, 0, 1.2, 0.8);
  shape.lineTo(-1.9, 0.8);
  shape.closePath();
  k.add(new THREE.ExtrudeGeometry(shape, { depth: 0.7, bevelEnabled: false }).rotateX(-Math.PI / 2), "#8b5a3c", { y: -0.25 });
  k.box(3.4, 0.12, 1.5, "#c89b6a", { y: 0.42, x: -0.1 });
  k.cyl(0.07, 0.09, 3.2, "#5e3b27", { x: 0.1, y: 0.5 }, 5);
  k.box(0.06, 1.9, 1.7, "#fff6e0", { x: 0.2, y: 1.2 });
  k.box(0.07, 0.34, 1.7, PALETTE.gold, { x: 0.2, y: 1.9 });
  k.box(0.05, 1.15, 1.05, "#fff6e0", { x: 1.15, y: 0.95 });
  k.ball(0.28, PALETTE.gold, { x: 2.05, y: 0.62 }, 0);
  k.cone(0.14, 0.5, PALETTE.gold, { x: 0.1, y: 3.7 }, 4);
  const group = k.build();
  group.scale.setScalar(DINGHY_SCALE);
  return group;
}

/** Dune de roche rouge le long de chaque Red Line. */
function makeRedLine(): THREE.Group {
  const k = new Kit(42);
  for (const x of RED_LINE_X) {
    for (let z = -88; z <= 66; z += 3.6) {
      if (x === RED_LINE_X[0] && Math.abs(z - 2) < 9) continue;
      const w = 6 + k.rand() * 2.2;
      const h = 2.2 + k.rand() * 2.4;
      const shade = ["#9a3f33", "#b24b3b", "#7e3029"][Math.floor(k.rand() * 3)];
      k.box(w, h, 4.4, shade, { x: x + (k.rand() - 0.5) * 1.6, y: -0.6, z, ry: (k.rand() - 0.5) * 0.4, jitter: 0.1 });
      k.box(w * 0.55, 0.8, 3.2, "#c9674f", { x: x + (k.rand() - 0.5), y: h - 0.7, z, ry: (k.rand() - 0.5) * 0.5 });
    }
  }
  return k.build();
}

export class WorldView implements MapView {
  readonly scene = new THREE.Scene();
  readonly overlay: HTMLElement;

  private readonly host: StageHost;
  private readonly labels = new CSS2DRenderer();
  private readonly raycaster = new THREE.Raycaster();
  private readonly mask: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture };
  private readonly seaUniforms: Record<string, THREE.IUniform>;
  private readonly fogUniforms: Record<string, THREE.IUniform>;
  private readonly routeMeshes: THREE.Mesh[] = [];
  private readonly routeUniforms: Array<Record<string, THREE.IUniform>> = [];
  private readonly shipGroup: THREE.Group;
  private readonly shipRings: THREE.Mesh[] = [];
  private readonly dinghy: THREE.Group;
  /** Coques 3D chargées, par navire. Chacune n'est demandée qu'une fois, et seulement quand le lecteur en a besoin. */
  private readonly hulls = new Map<ShipId, THREE.Group>();
  private readonly hullsTried = new Set<ShipId>();
  private shipId: ShipId = "dinghy";
  private shownShip: THREE.Object3D | null = null;
  /** Longueur du bateau affiché : règle la taille des anneaux et l'écart entre la route et la poupe. */
  private shipLength = DINGHY_LENGTH;
  private shipPop = 1;
  private disposed = false;
  private readonly avatars = new THREE.Group();
  private readonly regionLabels = new Map<Region, { obj: CSS2DObject; el: HTMLElement }>();
  private readonly islands = new Map<string, IslandEntry>();
  private readonly textures: THREE.Texture[] = [];
  private readonly haloTexture: THREE.CanvasTexture;
  private routeGeometry: THREE.TubeGeometry | null = null;
  private route: RouteData = { curve: null, length: 0, stops: [] };

  private chapter = 0;
  private shipDist = 0;
  private targetDist = 0;
  private maskDrawn = -1;
  private maskDirty = true;
  private selection: Selection | null = null;
  private highlight: Selection | null = null;
  private hovered: string | null = null;
  private currentId: string | null = null;
  private follow = true;
  private cameraReady = false;
  /** Faux jusqu'au premier chapitre appliqué : la carte s'ouvre sur la position du lecteur, sans rejouer le voyage. */
  private chapterApplied = false;
  private saved: { position: THREE.Vector3; target: THREE.Vector3 } | null = null;
  private lastDeclutter = 0;
  private shipYaw = 0;
  private width = 1;
  private height = 1;

  constructor(host: StageHost) {
    this.host = host;
    this.overlay = this.labels.domElement;
    this.overlay.className = "cm-overlay";

    const bg = new THREE.Color("#04070d");
    this.scene.background = bg;

    this.scene.add(new THREE.HemisphereLight(0xa8c8ff, 0x1a2230, 1.25));
    const sun = new THREE.DirectionalLight(0xffe9c7, 2.6);
    sun.position.set(-80, 120, 60);
    this.scene.add(sun);
    const rim = new THREE.DirectionalLight(0x6a9cff, 0.8);
    rim.position.set(60, 40, -90);
    this.scene.add(rim);

    // Mer.
    this.seaUniforms = {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color("#06101c") },
      uShallow: { value: new THREE.Color("#0f3552") },
      uLine: { value: new THREE.Color("#4fa3d8") },
      uBg: { value: bg },
      uCam: { value: new THREE.Vector3() },
    };
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(3200, 2200).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({ uniforms: this.seaUniforms, vertexShader: WORLD_VERTEX, fragmentShader: SEA_FRAGMENT }),
    );
    sea.position.set(-20, 0, -10);
    this.scene.add(sea);

    // Brouillard des zones inexplorées : le masque est redessiné à mesure que le bateau avance.
    const canvas = document.createElement("canvas");
    canvas.width = MASK_W;
    canvas.height = MASK_H;
    const texture = new THREE.CanvasTexture(canvas);
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    // La première ligne du canevas correspond à `minZ` : pas de retournement vertical.
    texture.flipY = false;
    this.mask = { canvas, ctx: canvas.getContext("2d")!, texture };
    this.fogUniforms = {
      uMask: { value: texture },
      uBounds: { value: new THREE.Vector4(BOUNDS.minX, BOUNDS.minZ, BOUNDS.maxX, BOUNDS.maxZ) },
      uTime: { value: 0 },
      uFog: { value: new THREE.Color("#05080f") },
      uEdge: { value: new THREE.Color("#e9b84a") },
    };
    const fog = new THREE.Mesh(
      new THREE.PlaneGeometry(3200, 2200).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms: this.fogUniforms,
        vertexShader: WORLD_VERTEX,
        fragmentShader: FOG_FRAGMENT,
        transparent: true,
        depthWrite: false,
      }),
    );
    fog.position.set(-20, FOG_Y, -10);
    fog.renderOrder = 10;
    this.scene.add(fog);

    this.scene.add(makeRedLine());

    // Route et bateau.
    // Le fil pointillé reste visible par-dessus les îles traversées ; la lueur, elle, passe derrière.
    for (const [radius, alpha, dash, overIslands] of [
      [0.24, 1, 1, true],
      [1.1, 0.2, 0, false],
    ] as const) {
      const uniforms: Record<string, THREE.IUniform> = {
        uRadius: { value: radius },
        uLength: { value: 1 },
        uShip: { value: 0 },
        uTime: { value: 0 },
        uAlpha: { value: alpha },
        uDash: { value: dash },
        uColor: { value: new THREE.Color(radius < 0.5 ? "#ffd479" : "#f6a93c") },
      };
      const mesh = new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.ShaderMaterial({
          uniforms,
          vertexShader: ROUTE_VERTEX,
          fragmentShader: ROUTE_FRAGMENT,
          transparent: true,
          depthWrite: false,
          depthTest: !overIslands,
          blending: THREE.AdditiveBlending,
        }),
      );
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 3;
      this.routeMeshes.push(mesh);
      this.routeUniforms.push(uniforms);
      this.scene.add(mesh);
    }

    this.dinghy = makeShip();
    this.shipGroup = new THREE.Group();
    this.shipGroup.add(this.dinghy);
    this.shipGroup.visible = false;
    this.scene.add(this.shipGroup);
    this.refreshShip();
    const ringGeometry = new THREE.RingGeometry(3.6, 4.2, 48).rotateX(-Math.PI / 2);
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(
        ringGeometry.clone(),
        new THREE.MeshBasicMaterial({ color: "#f6c453", transparent: true, opacity: 0.5, depthWrite: false }),
      );
      ring.visible = false;
      ring.renderOrder = 4;
      this.shipRings.push(ring);
      this.scene.add(ring);
    }
    ringGeometry.dispose();

    this.haloTexture = glowTexture("rgba(120,200,255,1)", "rgba(120,200,255,0)");
    this.textures.push(this.haloTexture);
    this.scene.add(this.avatars);

    // Noms des régions, affichés quand le lecteur y est entré.
    for (const region of Object.keys(REGION_NAMES) as Region[]) {
      const el = document.createElement("div");
      el.className = "cm-region";
      el.textContent = REGION_NAMES[region];
      el.dataset.on = "false";
      const obj = new CSS2DObject(el);
      this.scene.add(obj);
      this.regionLabels.set(region, { obj, el });
    }
  }

  /* --- Cycle de vie ------------------------------------------------------- */

  private onUserStart = () => {
    this.follow = false;
  };

  activate() {
    const c = this.host.controls;
    c.enableDamping = true;
    c.dampingFactor = 0.09;
    c.screenSpacePanning = false;
    c.zoomToCursor = true;
    c.minDistance = 16;
    c.maxDistance = MAX_DISTANCE + 10;
    c.minPolarAngle = 0.25;
    c.maxPolarAngle = 1.3;
    c.minAzimuthAngle = -Infinity;
    c.maxAzimuthAngle = Infinity;
    c.autoRotate = false;
    c.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    c.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
    c.addEventListener("start", this.onUserStart);
    this.overlay.style.display = "";
    this.host.camera.fov = 38;
    this.host.camera.near = 0.5;
    this.host.camera.far = 2400;
    this.host.camera.updateProjectionMatrix();

    if (this.saved) {
      this.host.camera.position.copy(this.saved.position);
      c.target.copy(this.saved.target);
    } else {
      const start = this.shipPosition() ?? new THREE.Vector3(PLACES[0].x, 0, PLACES[0].z);
      c.target.copy(start);
      this.host.camera.position.set(start.x, DEFAULT_DISTANCE * Math.cos(POLAR), start.z + DEFAULT_DISTANCE * Math.sin(POLAR));
    }
    this.cameraReady = true;
    c.update();
  }

  deactivate() {
    this.host.controls.removeEventListener("start", this.onUserStart);
    this.saved = { position: this.host.camera.position.clone(), target: this.host.controls.target.clone() };
    this.overlay.style.display = "none";
  }

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.labels.setSize(width, height);
  }

  /* --- Données ------------------------------------------------------------ */

  setChapter(chapter: number) {
    this.chapter = chapter;
    this.setShip(shipAt(chapter).id);
    const visits = chapter > 0 ? visitsAt(chapter) : [];
    this.route = buildRoute(visits);
    const { curve, length, stops } = this.route;

    this.routeGeometry?.dispose();
    this.routeGeometry = null;
    for (const mesh of this.routeMeshes) mesh.visible = false;
    if (curve) {
      this.routeGeometry = new THREE.TubeGeometry(curve, clamp(Math.round(length / 1.4), 24, 1600), 1, 6, false);
      for (const mesh of this.routeMeshes) {
        mesh.geometry = this.routeGeometry;
        mesh.visible = true;
      }
      for (const u of this.routeUniforms) u.uLength.value = length;
    }
    this.targetDist = length;
    const first = !this.chapterApplied;
    this.chapterApplied = true;
    if (this.host.reducedMotion || first) this.shipDist = length;

    const wanted = new Map<string, number>();
    for (const stop of stops) if (!wanted.has(stop.place.id)) wanted.set(stop.place.id, stop.dist);
    for (const [id, dist] of wanted) {
      const entry = this.islands.get(id) ?? this.createIsland(PLACE_BY_ID.get(id)!);
      entry.alive = true;
      entry.firstDist = dist;
    }
    for (const [id, entry] of this.islands) if (!wanted.has(id)) entry.alive = false;

    this.currentId = stops.length ? stops[stops.length - 1].place.id : null;
    this.maskDirty = true;
    this.follow = true;
    this.refreshLabels();
    this.rebuildAvatars();

    // Première ouverture : la caméra se pose directement sur le bateau.
    const ship = first && this.cameraReady ? this.shipPosition() : null;
    if (ship) {
      const { camera, controls } = this.host;
      const offset = camera.position.clone().sub(controls.target);
      controls.target.set(ship.x, 0, ship.z);
      camera.position.copy(controls.target).add(offset);
      controls.update();
    }
  }

  setSelection(selection: Selection | null) {
    this.selection = selection;
    this.refreshLabels();
    this.rebuildAvatars();
  }

  setHighlight(selection: Selection | null) {
    this.highlight = selection;
    this.refreshLabels();
  }

  setFilters(filters: RelationFilters) {
    void filters;
  }

  /** Le bateau de l'équipage change avec les chapitres : barque, Vogue Merry, puis Thousand Sunny. */
  private setShip(id: ShipId) {
    this.shipId = id;
    if (hasHull(id) && !this.hullsTried.has(id)) this.fetchHull(id);
    this.refreshShip();
  }

  private fetchHull(id: ShipId) {
    this.hullsTried.add(id);
    loadHullModel(id).then(
      (hull) => {
        if (this.disposed) return disposeHull(hull);
        hull.visible = false;
        this.shipGroup.add(hull);
        this.hulls.set(id, hull);
        this.refreshShip();
      },
      () => {
        // Modèle introuvable ou illisible : la barque reste à l'écran.
      },
    );
  }

  /** Affiche la coque du bateau courant ; tant que son modèle n'est pas arrivé, la barque tient la place. */
  private refreshShip() {
    const hull = this.hulls.get(this.shipId);
    const shown = hull ?? this.dinghy;
    if (shown === this.shownShip) return;
    for (const child of this.shipGroup.children) child.visible = child === shown;
    this.shownShip = shown;
    this.shipLength = hull ? HULLS[this.shipId]!.length : DINGHY_LENGTH;
    // Un changement de bateau en cours de lecture s'annonce par un petit effet d'apparition.
    if (this.chapterApplied && !this.host.reducedMotion) this.shipPop = 0.35;
  }

  /** Lieu mis en avant par une sélection : le lieu lui-même, ou celui où le personnage a été rencontré. */
  private placeOf(selection: Selection | null): string | null {
    if (!selection) return null;
    if (selection.kind === "place") return selection.id;
    const place = CHARACTER_BY_ID.get(selection.id)?.place;
    return place && this.islands.get(place)?.alive ? place : null;
  }

  /* --- Caméra ------------------------------------------------------------- */

  private shipPosition(): THREE.Vector3 | null {
    const { curve, length, stops } = this.route;
    if (curve) return curve.getPointAt(clamp(this.shipDist / length, 0, 1));
    if (stops.length) return dockPoint(stops[0].place);
    return null;
  }

  focus(selection: Selection) {
    const id = this.placeOf(selection);
    const place = id ? PLACE_BY_ID.get(id) : undefined;
    if (!place) return;
    this.follow = false;
    this.host.flyTo(new THREE.Vector3(place.x, 0, place.z), 46);
  }

  recenter() {
    const pos = this.shipPosition() ?? new THREE.Vector3(PLACES[0].x, 0, PLACES[0].z);
    this.follow = false;
    this.host.flyTo(new THREE.Vector3(pos.x, 0, pos.z), DEFAULT_DISTANCE, 0.9, () => {
      this.follow = true;
    });
  }

  overview() {
    const alive = [...this.islands.values()].filter((e) => e.alive);
    if (!alive.length) return this.recenter();
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const { place } of alive) {
      minX = Math.min(minX, place.x);
      maxX = Math.max(maxX, place.x);
      minZ = Math.min(minZ, place.z);
      maxZ = Math.max(maxZ, place.z);
    }
    // Vue plus verticale que la vue de voyage ; on cherche le recul minimal qui garde tous les lieux à l'écran.
    const center = new THREE.Vector3((minX + maxX) / 2, 0, (minZ + maxZ) / 2);
    const direction = new THREE.Vector3(0, Math.cos(OVERVIEW_POLAR), Math.sin(OVERVIEW_POLAR));
    const pad = 24;
    const corners = [
      [minX - pad, minZ - pad],
      [maxX + pad, minZ - pad],
      [minX - pad, maxZ + pad],
      [maxX + pad, maxZ + pad],
    ].map(([x, z]) => new THREE.Vector3(x, 0, z));
    const probe = new THREE.PerspectiveCamera(this.host.camera.fov, this.width / Math.max(1, this.height), 1, 3000);
    const fits = (distance: number) => {
      probe.position.copy(center).addScaledVector(direction, distance);
      probe.lookAt(center);
      probe.updateMatrixWorld();
      return corners.every((corner) => {
        const p = corner.clone().project(probe);
        // Marge en bas : le curseur de chapitre recouvre le bas de la carte.
        return Math.abs(p.x) <= 0.92 && Math.abs(p.y) <= 0.7;
      });
    };
    let near = 60;
    let far = MAX_DISTANCE;
    if (fits(near)) far = near;
    else
      for (let i = 0; i < 16; i++) {
        const mid = (near + far) / 2;
        if (fits(mid)) far = mid;
        else near = mid;
      }
    this.follow = false;
    this.host.flyTo(center, far, 1.1, undefined, direction);
  }

  /* --- Îles --------------------------------------------------------------- */

  private createIsland(place: MapPlace): IslandEntry {
    const island = buildIsland(place);
    const base = islandScale(place.id, island.radius);
    const root = new THREE.Group();
    root.position.set(place.x, 0, place.z);
    root.add(island.group);

    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: this.haloTexture,
        color: "#6fd0ff",
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    halo.scale.setScalar(island.radius * 3.4);
    halo.position.y = 0.05;
    root.add(halo);

    const ringMaterial = new THREE.MeshBasicMaterial({ color: "#cfeaff", transparent: true, opacity: 0.16, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(island.radius * 1.08, island.radius * 1.22, 56).rotateX(-Math.PI / 2), ringMaterial);
    ring.position.y = 0.08;
    ring.renderOrder = 4;
    root.add(ring);

    const height = (island.top + 1.5) * base;
    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(island.radius * base * 1.05, island.radius * base * 1.05, height, 12),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hit.position.set(place.x, height / 2, place.z);
    hit.userData.placeId = place.id;
    hit.visible = false;
    this.scene.add(hit);

    root.scale.setScalar(0.001);
    root.visible = false;
    this.scene.add(root);

    // Étiquette HTML : nom, nombre de personnages rencontrés, chapitre de première visite.
    const anchor = document.createElement("div");
    anchor.className = "cm-anchor";
    const chip = document.createElement("button");
    chip.type = "button";
    chip.tabIndex = -1;
    chip.className = "cm-chip";
    chip.dataset.hidden = "true";
    chip.setAttribute("aria-hidden", "true");
    const dot = document.createElement("span");
    dot.className = "cm-dot";
    const name = document.createElement("span");
    name.className = "cm-name";
    name.textContent = place.name;
    const count = document.createElement("span");
    count.className = "cm-count";
    const sub = document.createElement("span");
    sub.className = "cm-sub";
    chip.append(dot, name, count, sub);
    chip.addEventListener("click", (event) => {
      event.stopPropagation();
      this.host.emitSelect({ kind: "place", id: place.id });
    });
    chip.addEventListener("pointerenter", () => this.setHovered(place.id));
    chip.addEventListener("pointerleave", () => this.setHovered(null));
    anchor.append(chip);
    const label = new CSS2DObject(anchor);
    label.position.set(place.x, 0.4, place.z + island.radius * base + 2);
    label.visible = false;
    this.scene.add(label);

    const entry: IslandEntry = {
      place,
      island,
      base,
      root,
      scale: 0,
      alive: true,
      firstDist: 0,
      hit,
      ring,
      ringMaterial,
      halo,
      label,
      chip,
      count,
      sub,
      slot: { el: chip, world: label.position, priority: 0, wanted: false },
      hover: 0,
      select: 0,
    };
    this.islands.set(place.id, entry);
    return entry;
  }

  private removeIsland(entry: IslandEntry) {
    this.scene.remove(entry.root, entry.hit, entry.label);
    disposeTree(entry.root);
    entry.hit.geometry.dispose();
    (entry.hit.material as THREE.Material).dispose();
    this.islands.delete(entry.place.id);
  }

  private setHovered(id: string | null) {
    if (this.hovered === id) return;
    this.hovered = id;
    this.refreshLabels();
  }

  /** Met à jour les attributs d'état des étiquettes (sélection, survol, position actuelle) et leurs compteurs. */
  private refreshLabels() {
    const selected = this.placeOf(this.selection);
    const highlighted = this.placeOf(this.highlight);
    const chapter = this.chapter;
    for (const entry of this.islands.values()) {
      const id = entry.place.id;
      const active = id === selected;
      const hover = id === this.hovered || id === highlighted;
      entry.chip.dataset.active = String(active);
      entry.chip.dataset.hover = String(hover);
      entry.chip.dataset.current = String(id === this.currentId);
      entry.label.renderOrder = active || hover ? 10 : 0;
      const met = CHARACTERS.reduce((n, c) => n + (c.place === id && c.first <= chapter ? 1 : 0), 0);
      entry.count.textContent = met ? String(met) : "";
      entry.count.hidden = met === 0;
      entry.sub.textContent = `Ch. ${this.route.stops.find((s) => s.place.id === id)?.chapter ?? ""}`;
      entry.slot.priority = (active ? 1000 : 0) + (hover ? 800 : 0) + (id === this.currentId ? 600 : 0) + entry.firstDist * 0.01;
    }
  }

  /** Pastilles des personnages rencontrés sur l'île sélectionnée. */
  private rebuildAvatars() {
    for (const child of [...this.avatars.children]) this.avatars.remove(child);
    const id = this.placeOf(this.selection);
    const entry = id ? this.islands.get(id) : undefined;
    if (!entry) return;
    const stances = stancesAt(this.chapter);
    const met = CHARACTERS.filter((c) => c.place === entry.place.id && c.first <= this.chapter)
      .sort((a, b) => b.weight - a.weight || a.first - b.first)
      .slice(0, 14);
    const radius = entry.island.radius * entry.base + 4.6;
    met.forEach((character, i) => {
      const a = -Math.PI / 2 + (i / met.length) * TAU;
      const name = nameAt(character, this.chapter);
      const anchor = document.createElement("div");
      anchor.className = "cm-anchor";
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "cm-avatar";
      chip.textContent = initials(name);
      chip.title = name;
      chip.setAttribute("aria-label", name);
      chip.dataset.active = String(this.selection?.kind === "character" && this.selection.id === character.id);
      chip.style.setProperty("--cm-color", STANCES[stances.get(character.id) ?? "neutral"].color);
      chip.style.setProperty("--cm-delay", `${i * 30}ms`);
      chip.addEventListener("click", (event) => {
        event.stopPropagation();
        this.host.emitSelect({ kind: "character", id: character.id });
      });
      anchor.append(chip);
      const obj = new CSS2DObject(anchor);
      obj.position.set(entry.place.x + Math.cos(a) * radius, entry.island.top * entry.base * 0.35, entry.place.z + Math.sin(a) * radius * 0.78);
      this.avatars.add(obj);
    });
  }

  /* --- Interaction -------------------------------------------------------- */

  private pickPlace(ndc: THREE.Vector2): IslandEntry | null {
    this.raycaster.setFromCamera(ndc, this.host.camera);
    const targets = [...this.islands.values()].filter((e) => e.alive && e.scale > 0.5).map((e) => e.hit);
    const hit = this.raycaster.intersectObjects(targets, false)[0];
    return hit ? (this.islands.get(hit.object.userData.placeId) ?? null) : null;
  }

  pointerMove(ndc: THREE.Vector2): Selection | null {
    const entry = this.pickPlace(ndc);
    this.setHovered(entry?.place.id ?? null);
    return entry ? { kind: "place", id: entry.place.id } : null;
  }

  pick(ndc: THREE.Vector2): Selection | null {
    const entry = this.pickPlace(ndc);
    return entry ? { kind: "place", id: entry.place.id } : null;
  }

  /* --- Animation ---------------------------------------------------------- */

  private drawMask() {
    const { ctx, texture } = this.mask;
    const toX = (x: number) => (x - BOUNDS.minX) * PPU;
    const toY = (z: number) => (z - BOUNDS.minZ) * PPU;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, MASK_W, MASK_H);
    ctx.globalCompositeOperation = "lighter";
    for (const stop of this.route.stops) {
      const f = smoothstep(stop.dist - 26, stop.dist, this.shipDist);
      if (f <= 0.002) continue;
      const cx = toX(stop.place.x);
      const cy = toY(stop.place.z);
      const r = REVEAL * f * PPU;
      const g = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TAU);
      ctx.fill();
    }
    const { curve, length } = this.route;
    if (curve && this.shipDist > 0.5) {
      const n = Math.max(2, Math.ceil(this.shipDist / 4));
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= n; i++) pts.push(curve.getPointAt(Math.min(1, ((i / n) * this.shipDist) / length)));
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const [width, alpha] of [[CORRIDOR * 3.2, 0.3], [CORRIDOR * 2.2, 0.55], [CORRIDOR * 1.3, 1]] as const) {
        ctx.lineWidth = width * PPU;
        ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(toX(p.x), toY(p.z)) : ctx.moveTo(toX(p.x), toY(p.z))));
        ctx.stroke();
      }
    }
    texture.needsUpdate = true;
    this.maskDrawn = this.shipDist;
    this.maskDirty = false;
  }

  update(dt: number, time: number) {
    const camera = this.host.camera;
    this.seaUniforms.uTime.value = time;
    this.fogUniforms.uTime.value = time;
    (this.seaUniforms.uCam.value as THREE.Vector3).copy(camera.position);
    const reduced = this.host.reducedMotion;

    // Le bateau avance vers la fin de la route connue (ou recule si le lecteur remonte le temps).
    const gap = this.targetDist - this.shipDist;
    if (Math.abs(gap) > 0.01) {
      // Sans animation, le bateau saute directement à l'étape ; sinon il avance à vitesse bornée.
      const reach = Math.abs(gap);
      const step = reduced ? reach : Math.min(reach, Math.max(70, reach * 1.6) * dt);
      this.shipDist += Math.sign(gap) * step;
    }
    for (const u of this.routeUniforms) {
      // La route s'arrête à la poupe : elle ne traverse pas la coque.
      u.uShip.value = Math.max(0, this.shipDist - this.shipLength * 0.42);
      u.uTime.value = time;
    }
    if (this.maskDirty || Math.abs(this.shipDist - this.maskDrawn) > 0.4) this.drawMask();

    // Bateau et anneaux de position.
    const stops = this.route.stops;
    const ship = this.shipPosition();
    this.shipGroup.visible = !!ship;
    if (ship) {
      const tangent = new THREE.Vector3(1, 0, 0);
      if (this.route.curve) this.route.curve.getTangentAt(clamp(this.shipDist / this.route.length, 0, 1), tangent);
      const yaw = Math.atan2(-tangent.z, tangent.x);
      if (Math.abs(gap) > 0.5 || stops.length < 2) {
        let diff = yaw - this.shipYaw;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        this.shipYaw += diff * (1 - Math.exp(-8 * dt));
      }
      const bob = reduced ? 0 : Math.sin(time * 1.6) * 0.12;
      this.shipGroup.position.set(ship.x, 0.2 + bob, ship.z);
      this.shipGroup.rotation.set(reduced ? 0 : Math.sin(time * 1.1) * 0.03, this.shipYaw, reduced ? 0 : Math.sin(time * 1.4) * 0.04);
      this.shipPop = reduced ? 1 : damp(this.shipPop, 1, 7, dt);
      this.shipGroup.scale.setScalar(Math.max(0.001, this.shipPop));
      const ringBase = this.shipLength / 9.2;
      this.shipRings.forEach((ring, i) => {
        const phase = reduced ? 0.4 : (time * 0.45 + i * 0.5) % 1;
        ring.visible = true;
        ring.position.set(ship.x, 0.12, ship.z);
        ring.scale.setScalar((1 + phase * 1.6) * ringBase);
        (ring.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - phase);
      });
    } else {
      for (const ring of this.shipRings) ring.visible = false;
    }

    // Camera : suit le bateau tant que le lecteur ne l'a pas déplacée.
    if (this.follow && ship) {
      const controls = this.host.controls;
      const before = controls.target.clone();
      controls.target.x = damp(controls.target.x, ship.x, 3.2, dt);
      controls.target.z = damp(controls.target.z, ship.z, 3.2, dt);
      camera.position.add(controls.target.clone().sub(before));
    }
    const target = this.host.controls.target;
    target.x = clamp(target.x, TARGET_MIN.x, TARGET_MAX.x);
    target.z = clamp(target.z, TARGET_MIN.z, TARGET_MAX.z);
    target.y = 0;

    // Îles : apparition à l'arrivée du bateau, disparition quand le lecteur remonte le temps.
    const selected = this.placeOf(this.selection);
    const highlighted = this.placeOf(this.highlight);
    for (const entry of [...this.islands.values()]) {
      const wanted = entry.alive ? easeOutBack(smoothstep(entry.firstDist - 14, entry.firstDist - 1, this.shipDist)) : 0;
      entry.scale = entry.alive ? wanted : damp(entry.scale, 0, 9, dt);
      if (!entry.alive && entry.scale < 0.01) {
        this.removeIsland(entry);
        continue;
      }
      const s = Math.max(0.001, entry.scale) * entry.base;
      entry.root.visible = entry.scale > 0.004;
      entry.root.scale.setScalar(s);
      const hoverTarget = entry.place.id === this.hovered || entry.place.id === highlighted ? 1 : 0;
      entry.hover = damp(entry.hover, hoverTarget, 14, dt);
      entry.select = damp(entry.select, entry.place.id === selected ? 1 : 0, 10, dt);
      const pulse = reduced ? 0 : Math.sin(time * 2.2) * 0.05;
      entry.ringMaterial.color.copy(entry.select > 0.5 ? GOLD : FOAM);
      entry.ringMaterial.opacity = 0.14 + 0.4 * entry.hover + (0.55 + pulse) * entry.select;
      entry.ring.scale.setScalar(1 + 0.04 * entry.hover + 0.07 * entry.select);
      entry.halo.visible = entry.root.visible;
      entry.label.visible = entry.scale > 0.6;
      entry.slot.wanted = entry.label.visible;
    }

    // Noms des régions : près des lieux visités de chaque région.
    for (const [region, { obj, el }] of this.regionLabels) {
      const visited = [...this.islands.values()].filter((e) => e.alive && e.scale > 0.6 && e.place.region === region);
      el.dataset.on = String(visited.length > 0);
      obj.visible = visited.length > 0;
      if (visited.length) {
        const x = visited.reduce((sum, e) => sum + e.place.x, 0) / visited.length;
        const z = Math.max(...visited.map((e) => e.place.z)) + 16;
        obj.position.set(x, 0, z);
      }
    }

    // Les étiquettes ne se chevauchent pas : on n'y touche que dix fois par seconde.
    if (time - this.lastDeclutter > 0.1) {
      this.lastDeclutter = time;
      declutter([...this.islands.values()].map((e) => e.slot), camera, this.width, this.height);
    }
  }

  render(renderer: THREE.WebGLRenderer) {
    renderer.render(this.scene, this.host.camera);
    this.labels.render(this.scene, this.host.camera);
  }

  dispose() {
    this.disposed = true;
    this.host.controls.removeEventListener("start", this.onUserStart);
    for (const hull of this.hulls.values()) disposeHull(hull);
    for (const entry of [...this.islands.values()]) this.removeIsland(entry);
    this.routeGeometry?.dispose();
    this.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (mesh.geometry !== this.routeGeometry) mesh.geometry.dispose();
      const material = mesh.material;
      for (const m of Array.isArray(material) ? material : [material]) {
        if (m !== islandMaterials.lit && m !== islandMaterials.glow && m !== islandMaterials.glass) m.dispose();
      }
    });
    this.mask.texture.dispose();
    for (const texture of this.textures) texture.dispose();
    this.overlay.remove();
  }
}
