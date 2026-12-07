/**
 * Scène « Relations » : un graphe en 3D. Luffy est au centre, l'équipage forme une couronne autour de lui,
 * les autres personnages se rangent par camp. Chaque nœud est coloré selon sa position vis-à-vis de
 * l'équipage au chapitre choisi (allié, ennemi, rival…), chaque lien selon sa nature.
 * Seuls les personnages déjà rencontrés — et les liens connus à ce stade — sont affichés.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import {
  CHARACTERS,
  RELATIONS,
  STANCES,
  groupAt,
  nameAt,
  portraitUrl,
  relationsAt,
  roleAt,
  stancesAt,
  type GroupId,
  type MapCharacter,
  type RelationType,
  type Stance,
} from "@/data/crew-map";
import { computeLayout, nodeRadius } from "./layout";
import { clamp, damp, hash, rng } from "./math";
import { declutter, disposeTree, glowTexture, initials, type LabelSlot } from "./three-utils";
import type { MapView, RelationFilters, Selection, StageHost } from "./types";

const TAU = Math.PI * 2;
/** Diamètre de l'anneau de couleur, en rayons de portrait. */
const RING_SCALE = 2.3;
const TUBE_SEGMENTS = 14;
const TUBE_SIDES = 5;
const EDGE_RADIUS = 0.12;
const VERTS_PER_EDGE = (TUBE_SEGMENTS + 1) * (TUBE_SIDES + 1);

const SECTOR_NAMES: Record<GroupId, string> = {
  crew: "Équipage",
  marine: "Marine",
  government: "Gouvernement",
  revolution: "Révolutionnaires",
  pirate: "Pirates",
  baroque: "Baroque Works",
  civil: "Civils",
};

/** Intensité de base d'un lien selon sa nature. */
const EDGE_ALPHA: Record<RelationType, number> = { crew: 0.75, family: 0.6, ally: 0.5, rival: 0.55, enemy: 0.6 };

const EDGE_VERTEX = /* glsl */ `
attribute vec3 aColor;
attribute float aAlpha;
attribute float aScale;
attribute float aFlow;
uniform float uBase;
varying vec3 vColor;
varying float vAlpha;
varying float vFlow;
varying float vU;
varying float vRim;
void main(){
  vColor = aColor;
  vAlpha = aAlpha;
  vFlow = aFlow;
  vU = uv.x;
  vec3 p = position + normal * uBase * (aScale - 1.0);
  vec3 nv = normalize(normalMatrix * normal);
  vRim = 0.35 + 0.65 * pow(abs(nv.z), 1.2);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const EDGE_FRAGMENT = /* glsl */ `
uniform float uTime;
varying vec3 vColor;
varying float vAlpha;
varying float vFlow;
varying float vU;
varying float vRim;
void main(){
  if (vAlpha < 0.01) discard;
  float flow = fract(vU * 2.5 - uTime * 0.35);
  float pulse = smoothstep(0.0, 0.1, flow) * (1.0 - smoothstep(0.1, 0.45, flow));
  float a = vAlpha * vRim * (1.0 + vFlow * pulse * 1.2);
  gl_FragColor = vec4(vColor * (1.0 + vFlow * pulse * 0.9), a);
  #include <colorspace_fragment>
}
`;

interface NodeEntry {
  character: MapCharacter;
  group: THREE.Group;
  position: THREE.Vector3;
  radius: number;
  portrait: THREE.Sprite;
  portraitMaterial: THREE.SpriteMaterial;
  ring: THREE.Sprite;
  ringMaterial: THREE.SpriteMaterial;
  glow: THREE.Sprite;
  glowMaterial: THREE.SpriteMaterial;
  halo: THREE.Sprite | null;
  hit: THREE.Mesh;
  label: CSS2DObject;
  chip: HTMLElement;
  nameEl: HTMLElement;
  roleEl: HTMLElement;
  slot: LabelSlot;
  appear: number;
  visible: boolean;
  dim: number;
  /** Mise en avant (0 à 1) : le portrait grossit un peu. */
  focus: number;
  /** Chargement du portrait, à la première apparition du personnage. */
  portraitState: "idle" | "loading" | "ready";
  color: THREE.Color;
  target: THREE.Color;
  stance: Stance;
}

interface EdgeEntry {
  a: string;
  b: string;
  alpha: number;
  alphaTarget: number;
  scale: number;
  scaleTarget: number;
  flow: number;
  color: THREE.Color;
  colorTarget: THREE.Color;
  type: RelationType | null;
}

export class RelationView implements MapView {
  readonly scene = new THREE.Scene();
  readonly overlay: HTMLElement;

  private readonly host: StageHost;
  private readonly labels = new CSS2DRenderer();
  private readonly raycaster = new THREE.Raycaster();
  private readonly nodes = new Map<string, NodeEntry>();
  private readonly edges: EdgeEntry[] = [];
  private readonly edgeIndex = new Map<string, number>();
  private readonly edgeGeometry: THREE.BufferGeometry;
  private readonly edgeUniforms: Record<string, THREE.IUniform>;
  private readonly sectors = new Map<GroupId, { obj: CSS2DObject; el: HTMLElement }>();
  private readonly textures: THREE.Texture[] = [];
  private readonly portraits = new THREE.TextureLoader();
  private disposed = false;
  private readonly selectRing: THREE.Sprite;
  private readonly aColor: THREE.BufferAttribute;
  private readonly aAlpha: THREE.BufferAttribute;
  private readonly aScale: THREE.BufferAttribute;
  private readonly aFlow: THREE.BufferAttribute;

  private chapter = 0;
  private filters: RelationFilters = { types: new Set(["crew", "ally", "family", "rival", "enemy"]) };
  private selection: Selection | null = null;
  private highlight: Selection | null = null;
  private hovered: string | null = null;
  private neighbors = new Map<string, Set<string>>();
  private edgesDirty = true;
  private userMoved = false;
  private saved: { position: THREE.Vector3; target: THREE.Vector3 } | null = null;
  private lastDeclutter = 0;
  private lastFitChapter = -1;
  private width = 1;
  private height = 1;

  constructor(host: StageHost) {
    this.host = host;
    this.overlay = this.labels.domElement;
    this.overlay.className = "cm-overlay";
    this.scene.background = new THREE.Color("#05070d");
    this.scene.fog = new THREE.FogExp2(0x05070d, 0.0022);

    this.scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x1a1f2e, 1.6));
    const key = new THREE.DirectionalLight(0xfff0d6, 2.2);
    key.position.set(-60, 90, 120);
    this.scene.add(key);

    // Décor : étoiles lointaines et orbites discrètes.
    const random = rng(2024);
    const stars = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) {
      const r = 380 + random() * 520;
      const theta = random() * TAU;
      const phi = Math.acos(2 * random() - 1);
      stars[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      stars[i * 3 + 1] = r * Math.cos(phi);
      stars[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute("position", new THREE.BufferAttribute(stars, 3));
    const starTexture = glowTexture("rgba(255,255,255,1)", "rgba(255,255,255,0)", 32);
    this.textures.push(starTexture);
    const starField = new THREE.Points(
      starGeometry,
      new THREE.PointsMaterial({ size: 3.2, map: starTexture, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: false, fog: false }),
    );
    this.scene.add(starField);
    for (const radius of [24, 50, 78]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 96; i++) pts.push(new THREE.Vector3(Math.cos((i / 96) * TAU) * radius, Math.sin((i / 96) * TAU) * radius, 0));
      const orbit = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0x8fb4ff, transparent: true, opacity: 0.07, depthWrite: false }),
      );
      this.scene.add(orbit);
    }

    // Nœuds.
    const layout = computeLayout();
    const glowTex = glowTexture();
    const haloTex = this.makeRingTexture();
    const discMask = this.makeDiscMask();
    const badgeRing = this.makeBadgeRing();
    this.textures.push(glowTex, haloTex, discMask, badgeRing);
    for (const character of CHARACTERS) {
      const p = layout.get(character.id)!;
      const radius = nodeRadius(character);
      const labelDrop = radius * (RING_SCALE / 2) + 1.5;
      const group = new THREE.Group();
      group.position.set(p.x, p.y, p.z);
      // Lueur douce derrière le portrait, teintée comme son anneau.
      const glowMaterial = new THREE.SpriteMaterial({ map: glowTex, color: "#8b93a1", transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      const glow = new THREE.Sprite(glowMaterial);
      glow.scale.setScalar(radius * 3.6);
      group.add(glow);
      let halo: THREE.Sprite | null = null;
      if (character.weight === 3) {
        halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: "#f6c453", transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
        halo.scale.setScalar(radius * 3);
        group.add(halo);
      }
      // Portrait : un disque (la texture arrive à la première apparition du personnage) cerclé de la couleur de sa
      // position. Dessinés après les liens (renderOrder 2 > 1) : aucun lien ne passe sur un visage.
      const portraitMaterial = new THREE.SpriteMaterial({ alphaMap: discMask, color: "#1c2130", transparent: true, depthWrite: false });
      const portrait = new THREE.Sprite(portraitMaterial);
      portrait.scale.setScalar(radius * 2);
      portrait.renderOrder = 2;
      group.add(portrait);
      const ringMaterial = new THREE.SpriteMaterial({ map: badgeRing, color: "#8b93a1", transparent: true, depthWrite: false });
      const ring = new THREE.Sprite(ringMaterial);
      ring.scale.setScalar(radius * RING_SCALE);
      ring.renderOrder = 2;
      group.add(ring);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
      hit.scale.setScalar(Math.max(radius * 1.2, 1.6));
      hit.userData.characterId = character.id;
      group.add(hit);
      group.visible = false;
      this.scene.add(group);

      const anchor = document.createElement("div");
      anchor.className = "cm-anchor";
      const chip = document.createElement("button");
      chip.type = "button";
      chip.tabIndex = -1;
      chip.className = "cm-chip cm-node";
      chip.dataset.hidden = "true";
      chip.dataset.weight = String(character.weight);
      chip.setAttribute("aria-hidden", "true");
      const dot = document.createElement("span");
      dot.className = "cm-dot";
      const nameEl = document.createElement("span");
      nameEl.className = "cm-name";
      const roleEl = document.createElement("span");
      roleEl.className = "cm-sub";
      chip.append(dot, nameEl, roleEl);
      chip.addEventListener("click", (event) => {
        event.stopPropagation();
        this.host.emitSelect({ kind: "character", id: character.id });
      });
      chip.addEventListener("pointerenter", () => this.setHovered(character.id));
      chip.addEventListener("pointerleave", () => this.setHovered(null));
      anchor.append(chip);
      const label = new CSS2DObject(anchor);
      label.position.set(0, -labelDrop, 0);
      label.visible = false;
      group.add(label);

      const world = new THREE.Vector3(p.x, p.y - labelDrop, p.z);
      this.nodes.set(character.id, {
        character,
        group,
        position: new THREE.Vector3(p.x, p.y, p.z),
        radius,
        portrait,
        portraitMaterial,
        ring,
        ringMaterial,
        glow,
        glowMaterial,
        halo,
        hit,
        label,
        chip,
        nameEl,
        roleEl,
        slot: { el: chip, world, priority: 0, wanted: false },
        appear: 0,
        visible: false,
        dim: 0,
        focus: 0,
        portraitState: "idle",
        color: new THREE.Color("#8b93a1"),
        target: new THREE.Color("#8b93a1"),
        stance: "neutral",
      });
    }

    // Liens : un seul maillage, une courbe par relation (attributs mis à jour selon le chapitre).
    const centroid = new THREE.Vector3();
    const tubes: THREE.BufferGeometry[] = [];
    RELATIONS.forEach((relation, index) => {
      const a = this.nodes.get(relation.a)!.position;
      const b = this.nodes.get(relation.b)!.position;
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const outward = mid.clone().sub(centroid);
      const len = a.distanceTo(b);
      const bow = outward.lengthSq() > 1e-6 ? outward.normalize() : new THREE.Vector3(0, 1, 0);
      const jitter = ((hash(relation.a + relation.b) % 100) / 100 - 0.5) * 0.12;
      const control = mid.addScaledVector(bow, len * (0.16 + jitter));
      const curve = new THREE.QuadraticBezierCurve3(a, control, b);
      const tube = new THREE.TubeGeometry(curve, TUBE_SEGMENTS, EDGE_RADIUS, TUBE_SIDES, false);
      tube.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(VERTS_PER_EDGE * 3), 3));
      tube.setAttribute("aAlpha", new THREE.BufferAttribute(new Float32Array(VERTS_PER_EDGE), 1));
      tube.setAttribute("aScale", new THREE.BufferAttribute(new Float32Array(VERTS_PER_EDGE).fill(1), 1));
      tube.setAttribute("aFlow", new THREE.BufferAttribute(new Float32Array(VERTS_PER_EDGE), 1));
      tubes.push(tube);
      this.edges.push({
        a: relation.a,
        b: relation.b,
        alpha: 0,
        alphaTarget: 0,
        scale: 1,
        scaleTarget: 1,
        flow: 0,
        color: new THREE.Color("#ffffff"),
        colorTarget: new THREE.Color("#ffffff"),
        type: null,
      });
      this.edgeIndex.set(`${relation.a}|${relation.b}`, index);
    });
    this.edgeGeometry = mergeGeometries(tubes, false);
    for (const t of tubes) t.dispose();
    this.aColor = this.edgeGeometry.getAttribute("aColor") as THREE.BufferAttribute;
    this.aAlpha = this.edgeGeometry.getAttribute("aAlpha") as THREE.BufferAttribute;
    this.aScale = this.edgeGeometry.getAttribute("aScale") as THREE.BufferAttribute;
    this.aFlow = this.edgeGeometry.getAttribute("aFlow") as THREE.BufferAttribute;
    this.edgeUniforms = { uTime: { value: 0 }, uBase: { value: EDGE_RADIUS } };
    const edgeMesh = new THREE.Mesh(
      this.edgeGeometry,
      new THREE.ShaderMaterial({
        uniforms: this.edgeUniforms,
        vertexShader: EDGE_VERTEX,
        fragmentShader: EDGE_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    edgeMesh.frustumCulled = false;
    edgeMesh.renderOrder = 1;
    this.scene.add(edgeMesh);

    // Anneau de sélection (un seul, déplacé sur le nœud choisi).
    this.selectRing = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: haloTex, color: "#ffffff", transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false }),
    );
    this.selectRing.renderOrder = 5;
    this.scene.add(this.selectRing);

    // Noms des camps, posés près des personnages visibles de chaque camp.
    for (const group of Object.keys(SECTOR_NAMES) as GroupId[]) {
      const el = document.createElement("div");
      el.className = "cm-region cm-sector";
      el.textContent = SECTOR_NAMES[group];
      el.dataset.on = "false";
      const obj = new CSS2DObject(el);
      obj.visible = false;
      this.scene.add(obj);
      this.sectors.set(group, { obj, el });
    }
  }

  private makeRingTexture(): THREE.CanvasTexture {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const gradient = ctx.createRadialGradient(size / 2, size / 2, size * 0.36, size / 2, size / 2, size * 0.5);
    gradient.addColorStop(0, "rgba(255,255,255,0)");
    gradient.addColorStop(0.55, "rgba(255,255,255,1)");
    gradient.addColorStop(0.75, "rgba(255,255,255,0.35)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  /** Masque rond (bord adouci) qui découpe les portraits carrés en disques. */
  private makeDiscMask(): THREE.CanvasTexture {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 1.5, 0, TAU);
    ctx.fill();
    return new THREE.CanvasTexture(canvas);
  }

  /** Anneau net autour du portrait, blanc : chaque nœud le teinte de la couleur de sa position envers l'équipage. */
  private makeBadgeRing(): THREE.CanvasTexture {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    // Trait centré à 0,924 du demi-côté, épais de 0,134 : il couvre de 0,986 à 1,14 rayon de portrait (RING_SCALE).
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = size * 0.5 * 0.134;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.5 * 0.924, 0, TAU);
    ctx.stroke();
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  /** Charge le portrait d'un personnage à sa première apparition ; ses initiales sur fond sombre si l'image manque. */
  private loadPortrait(node: NodeEntry) {
    if (node.portraitState !== "idle") return;
    node.portraitState = "loading";
    this.portraits.load(
      portraitUrl(node.character.id),
      (texture) => {
        if (this.disposed) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        this.setPortrait(node, texture);
      },
      undefined,
      () => {
        if (!this.disposed) this.setPortrait(node, this.makeMonogram(nameAt(node.character, this.chapter)));
      },
    );
  }

  private setPortrait(node: NodeEntry, texture: THREE.Texture) {
    this.textures.push(texture);
    node.portraitMaterial.map = texture;
    node.portraitMaterial.needsUpdate = true;
    node.portraitState = "ready";
  }

  /** Disque aux initiales : repli quand un portrait est introuvable. */
  private makeMonogram(name: string): THREE.CanvasTexture {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#1c2130";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#e8ecf4";
    ctx.font = `700 ${size * 0.4}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initials(name), size / 2, size / 2 + 2);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  /* --- Cycle de vie ------------------------------------------------------- */

  private onUserStart = () => {
    this.userMoved = true;
  };

  activate() {
    const c = this.host.controls;
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    c.screenSpacePanning = true;
    c.zoomToCursor = false;
    c.minDistance = 14;
    c.maxDistance = 460;
    c.minPolarAngle = 0.15;
    c.maxPolarAngle = Math.PI - 0.15;
    c.minAzimuthAngle = -Infinity;
    c.maxAzimuthAngle = Infinity;
    c.autoRotateSpeed = 0.35;
    c.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    c.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    c.addEventListener("start", this.onUserStart);
    this.overlay.style.display = "";
    const camera = this.host.camera;
    camera.fov = 42;
    camera.near = 0.5;
    camera.far = 2600;
    camera.updateProjectionMatrix();
    if (this.saved) {
      camera.position.copy(this.saved.position);
      c.target.copy(this.saved.target);
    } else {
      c.target.set(0, 0, 0);
      camera.position.set(0, 10, 140);
      this.fit(false);
    }
    c.update();
  }

  deactivate() {
    this.host.controls.removeEventListener("start", this.onUserStart);
    this.host.controls.autoRotate = false;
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
    const relations = relationsAt(chapter);
    const stances = stancesAt(chapter, relations);
    const active = new Map<string, (typeof relations)[number]>();
    for (const r of relations) active.set(`${r.a}|${r.b}`, r);

    for (const node of this.nodes.values()) {
      const { character } = node;
      node.visible = character.first <= chapter;
      if (node.visible) {
        this.loadPortrait(node);
        node.stance = stances.get(character.id) ?? "neutral";
        node.target.set(STANCES[node.stance].color);
        node.nameEl.textContent = nameAt(character, chapter);
        node.roleEl.textContent = roleAt(character, chapter);
        node.slot.w = node.slot.h = undefined;
        node.chip.style.setProperty("--cm-color", STANCES[node.stance].color);
        node.chip.dataset.group = groupAt(character, chapter);
      }
    }

    for (const edge of this.edges) {
      const rel = active.get(`${edge.a}|${edge.b}`);
      edge.type = rel && this.filters.types.has(rel.type) ? rel.type : null;
    }
    this.updateNeighbors();
    this.applyFocus();
    this.updateSectors();
    if (!this.userMoved || this.lastFitChapter < 0) this.fit(this.lastFitChapter >= 0);
    this.lastFitChapter = chapter;
  }

  setFilters(filters: RelationFilters) {
    this.filters = filters;
    this.setChapter(this.chapter);
  }

  setSelection(selection: Selection | null) {
    this.selection = selection?.kind === "character" ? selection : null;
    this.applyFocus();
  }

  setHighlight(selection: Selection | null) {
    this.highlight = selection?.kind === "character" ? selection : null;
    this.applyFocus();
  }

  private setHovered(id: string | null) {
    if (this.hovered === id) return;
    this.hovered = id;
    this.applyFocus();
  }

  /** Personnage mis en avant : sélectionné, sinon survolé (souris ou liste). */
  private focusId(): string | null {
    return this.selection?.id ?? this.highlight?.id ?? this.hovered;
  }

  private updateNeighbors() {
    this.neighbors.clear();
    for (const edge of this.edges) {
      if (!edge.type) continue;
      for (const [x, y] of [[edge.a, edge.b], [edge.b, edge.a]] as const) {
        if (!this.neighbors.has(x)) this.neighbors.set(x, new Set());
        this.neighbors.get(x)!.add(y);
      }
    }
  }

  /** Recalcule les cibles d'animation (opacité des liens, atténuation des nœuds) selon la mise en avant. */
  private applyFocus() {
    const focus = this.focusId();
    const near = focus ? this.neighbors.get(focus) : undefined;
    for (const node of this.nodes.values()) {
      const id = node.character.id;
      const related = !focus || id === focus || !!near?.has(id);
      node.dim = related ? 0 : 0.84;
      node.chip.dataset.active = String(this.selection?.id === id);
      node.chip.dataset.hover = String(!!focus && (id === this.hovered || id === this.highlight?.id));
      // « none » : rien n'est mis en avant ; « false » : un autre personnage l'est, et celui-ci n'y est pas lié.
      node.chip.dataset.related = focus ? String(related) : "none";
      node.label.renderOrder = id === focus ? 10 : near?.has(id) ? 5 : 0;
    }
    for (const edge of this.edges) {
      const incident = !!focus && (edge.a === focus || edge.b === focus);
      const visible = !!edge.type && !!this.nodes.get(edge.a)?.visible && !!this.nodes.get(edge.b)?.visible;
      const base = edge.type ? EDGE_ALPHA[edge.type] : 0;
      edge.alphaTarget = !visible ? 0 : !focus ? base : incident ? Math.min(1, base * 1.45) : base * 0.1;
      edge.scaleTarget = incident ? 2.4 : 1;
      edge.flow = incident ? 1 : 0;
      if (edge.type) edge.colorTarget.set(STANCES[edge.type].color);
    }
    this.edgesDirty = true;
  }

  private updateSectors() {
    const sums = new Map<GroupId, { p: THREE.Vector3; n: number }>();
    for (const node of this.nodes.values()) {
      if (!node.visible) continue;
      const group = groupAt(node.character, this.chapter);
      if (group === "crew") continue;
      const sum = sums.get(group) ?? { p: new THREE.Vector3(), n: 0 };
      sum.p.add(node.position);
      sum.n++;
      sums.set(group, sum);
    }
    for (const [group, { obj, el }] of this.sectors) {
      const sum = sums.get(group);
      const on = !!sum && sum.n >= 2;
      el.dataset.on = String(on);
      obj.visible = on;
      if (sum && on) {
        const centre = sum.p.clone().multiplyScalar(1 / sum.n);
        const out = centre.clone().normalize();
        obj.position.copy(centre.addScaledVector(out, 12));
      }
    }
  }

  /* --- Caméra ------------------------------------------------------------- */

  /** Cadre les personnages visibles ; sans animation au premier affichage. */
  private fit(animate: boolean) {
    const points = [...this.nodes.values()].filter((n) => n.visible).map((n) => n.position);
    if (!points.length) points.push(new THREE.Vector3(0, 0, 0));
    const box = new THREE.Box3().setFromPoints(points);
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const camera = this.host.camera;
    const aspect = this.width / Math.max(1, this.height);
    const half = THREE.MathUtils.degToRad(camera.fov) / 2;
    const reach = Math.atan(Math.tan(half) * Math.min(1, aspect));
    const distance = clamp((sphere.radius + 6) / Math.sin(reach) * 0.92, 40, 380);
    this.userMoved = false;
    if (animate) this.host.flyTo(sphere.center, distance, 0.9);
    else {
      const dir = camera.position.clone().sub(this.host.controls.target).normalize();
      this.host.controls.target.copy(sphere.center);
      camera.position.copy(sphere.center).addScaledVector(dir, distance);
    }
  }

  focus(selection: Selection) {
    if (selection.kind !== "character") return;
    const node = this.nodes.get(selection.id);
    if (!node?.visible) return;
    // On cadre le personnage et ses liens, pas seulement lui.
    const points = [node.position];
    for (const id of this.neighbors.get(selection.id) ?? []) {
      const other = this.nodes.get(id);
      if (other?.visible) points.push(other.position);
    }
    const sphere = new THREE.Box3().setFromPoints(points).getBoundingSphere(new THREE.Sphere());
    const aspect = this.width / Math.max(1, this.height);
    const half = THREE.MathUtils.degToRad(this.host.camera.fov) / 2;
    const reach = Math.atan(Math.tan(half) * Math.min(1, aspect));
    this.userMoved = true;
    // Marge généreuse : les étiquettes dépassent des nœuds, surtout sur un écran étroit.
    this.host.flyTo(sphere.center, clamp((sphere.radius + 16) / Math.sin(reach) * 0.85, 52, 380), 0.9);
  }

  recenter() {
    this.fit(true);
  }

  overview() {
    this.fit(true);
  }

  /* --- Interaction -------------------------------------------------------- */

  private pickNode(ndc: THREE.Vector2): NodeEntry | null {
    this.raycaster.setFromCamera(ndc, this.host.camera);
    const targets = [...this.nodes.values()].filter((n) => n.visible && n.appear > 0.5).map((n) => n.hit);
    const hit = this.raycaster.intersectObjects(targets, false)[0];
    return hit ? (this.nodes.get(hit.object.userData.characterId) ?? null) : null;
  }

  pointerMove(ndc: THREE.Vector2): Selection | null {
    const node = this.pickNode(ndc);
    this.setHovered(node?.character.id ?? null);
    return node ? { kind: "character", id: node.character.id } : null;
  }

  pick(ndc: THREE.Vector2): Selection | null {
    const node = this.pickNode(ndc);
    return node ? { kind: "character", id: node.character.id } : null;
  }

  /* --- Animation ---------------------------------------------------------- */

  update(dt: number, time: number) {
    const reduced = this.host.reducedMotion;
    const camera = this.host.camera;
    const focus = this.focusId();
    this.edgeUniforms.uTime.value = time;

    const controls = this.host.controls;
    controls.autoRotate = !reduced && !focus && !this.userMoved;

    for (const node of this.nodes.values()) {
      node.appear = reduced ? (node.visible ? 1 : 0) : damp(node.appear, node.visible ? 1 : 0, 6.5, dt);
      const shown = node.appear > 0.01;
      node.group.visible = shown;
      node.label.visible = node.appear > 0.6;
      if (!shown) {
        node.slot.wanted = false;
        continue;
      }
      const pop = node.appear * (1 + 0.18 * Math.sin(node.appear * Math.PI));
      node.group.scale.setScalar(Math.max(0.001, pop));
      node.color.lerp(node.target, 1 - Math.exp(-7 * dt));
      const dimmed = 1 - node.dim;
      const focused = node.character.id === focus;
      node.focus = reduced ? (focused ? 1 : 0) : damp(node.focus, focused ? 1 : 0, 12, dt);
      // Portrait assombri et estompé quand un autre personnage est mis en avant, un peu plus grand quand c'est lui.
      node.portraitMaterial.color.setScalar((node.portraitState === "ready" ? 1 : 0.14) * (1 - 0.55 * node.dim));
      node.portraitMaterial.opacity = 1 - 0.7 * node.dim;
      node.portrait.scale.setScalar(node.radius * 2 * (1 + 0.14 * node.focus));
      node.ringMaterial.color.copy(node.color);
      node.ringMaterial.opacity = 1 - 0.6 * node.dim;
      node.ring.scale.setScalar(node.radius * RING_SCALE * (1 + 0.14 * node.focus));
      node.glowMaterial.color.copy(node.color);
      node.glowMaterial.opacity = 0.5 * dimmed * (1 + 0.5 * node.focus);
      if (node.halo) (node.halo.material as THREE.SpriteMaterial).opacity = 0.5 * dimmed;
      const near = this.neighbors.get(focus ?? "")?.has(node.character.id) ?? false;
      const distance = camera.position.distanceTo(node.position);
      const always = node.character.weight >= 2;
      node.slot.wanted = node.label.visible && (always || node.character.id === focus || near || distance < 78);
      node.slot.priority =
        node.character.weight * 10 +
        (node.character.id === focus ? 1000 : 0) +
        (near ? 120 : 0) +
        (node.dim > 0.5 ? -40 : 0) -
        distance * 0.02;
    }

    // Anneau de sélection.
    const selected = this.selection ? this.nodes.get(this.selection.id) : undefined;
    const ringMaterial = this.selectRing.material as THREE.SpriteMaterial;
    if (selected?.visible) {
      this.selectRing.position.copy(selected.position);
      const pulse = reduced ? 0 : Math.sin(time * 3) * 0.12;
      this.selectRing.scale.setScalar(selected.radius * (3.1 + pulse) * Math.max(0.2, selected.appear));
      ringMaterial.opacity = damp(ringMaterial.opacity, 0.95, 12, dt);
    } else {
      ringMaterial.opacity = damp(ringMaterial.opacity, 0, 12, dt);
    }

    // Liens : on n'écrit dans les tampons que si quelque chose bouge encore.
    let moving = this.edgesDirty;
    for (const edge of this.edges) {
      let a = reduced ? edge.alphaTarget : damp(edge.alpha, edge.alphaTarget, 8, dt);
      let s = reduced ? edge.scaleTarget : damp(edge.scale, edge.scaleTarget, 12, dt);
      if (Math.abs(a - edge.alphaTarget) < 0.002) a = edge.alphaTarget;
      if (Math.abs(s - edge.scaleTarget) < 0.002) s = edge.scaleTarget;
      if (a !== edge.alpha || s !== edge.scale) moving = true;
      edge.alpha = a;
      edge.scale = s;
      const before = edge.color.r + edge.color.g + edge.color.b;
      edge.color.lerp(edge.colorTarget, 1 - Math.exp(-9 * dt));
      if (Math.abs(edge.color.r + edge.color.g + edge.color.b - before) > 1e-4) moving = true;
    }
    if (moving) {
      this.edges.forEach((edge, index) => {
        const start = index * VERTS_PER_EDGE;
        for (let v = 0; v < VERTS_PER_EDGE; v++) {
          this.aColor.setXYZ(start + v, edge.color.r, edge.color.g, edge.color.b);
          this.aAlpha.setX(start + v, edge.alpha);
          this.aScale.setX(start + v, edge.scale);
          this.aFlow.setX(start + v, edge.flow);
        }
      });
      this.aColor.needsUpdate = this.aAlpha.needsUpdate = this.aScale.needsUpdate = this.aFlow.needsUpdate = true;
      this.edgesDirty = false;
    }

    if (time - this.lastDeclutter > 0.1) {
      this.lastDeclutter = time;
      declutter([...this.nodes.values()].map((n) => n.slot), camera, this.width, this.height);
    }
  }

  render(renderer: THREE.WebGLRenderer) {
    renderer.render(this.scene, this.host.camera);
    this.labels.render(this.scene, this.host.camera);
  }

  dispose() {
    this.disposed = true;
    this.host.controls.removeEventListener("start", this.onUserStart);
    disposeTree(this.scene);
    this.edgeGeometry.dispose();
    for (const texture of this.textures) texture.dispose();
    this.overlay.remove();
  }
}
