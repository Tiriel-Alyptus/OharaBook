/**
 * Le « plateau » : un seul moteur de rendu, une seule caméra et ses contrôles, partagés par les deux
 * scènes (voyage et relations). Il gère la boucle d'animation (en pause quand la carte n'est pas
 * visible), le survol et le clic, et le passage d'une scène à l'autre.
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Tweens, easeInOutCubic } from "./math";
import { RelationView } from "./RelationView";
import type { MapView, RelationFilters, Selection, StageHost, ViewInsets, ViewMode } from "./types";
import { WorldView } from "./WorldView";

export interface StageOptions {
  /** Appelé quand le lecteur choisit un élément (ou clique dans le vide : `null`). */
  onSelect(selection: Selection | null): void;
  /** Appelé si le contexte WebGL est perdu : la carte ne peut plus s'afficher. */
  onLost?(): void;
  reducedMotion: boolean;
}

export class Stage implements StageHost {
  readonly camera = new THREE.PerspectiveCamera(40, 1, 0.5, 2400);
  readonly controls: OrbitControls;
  readonly tweens = new Tweens();
  readonly reducedMotion: boolean;
  insets: ViewInsets = { top: 0, right: 0, bottom: 0, left: 0 };

  private readonly renderer: THREE.WebGLRenderer;
  private readonly canvas: HTMLCanvasElement;
  private readonly resizeObserver: ResizeObserver;
  private readonly intersectionObserver: IntersectionObserver;
  private readonly views: Partial<Record<ViewMode, MapView>> = {};
  private readonly applied = new Map<ViewMode, number>();

  private mode: ViewMode | null = null;
  private chapter = 0;
  private selection: Selection | null = null;
  private highlight: Selection | null = null;
  private filters: RelationFilters = { types: new Set(["crew", "ally", "family", "rival", "enemy"]) };
  private width = 1;
  private height = 1;
  private time = 0;
  private last = 0;
  private frame = 0;
  private inView = true;
  private pendingMove: { x: number; y: number } | null = null;
  private down: { x: number; y: number; t: number } | null = null;
  private cancelFly: (() => void) | null = null;

  constructor(
    private readonly host: HTMLElement,
    private readonly options: StageOptions,
  ) {
    this.reducedMotion = options.reducedMotion;
    // Lève une exception si WebGL 2 est indisponible : l'appelant affiche alors une alternative.
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.canvas = this.renderer.domElement;
    this.canvas.className = "cm-canvas";
    host.append(this.canvas);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.listenToKeyEvents(host);
    this.controls.keyPanSpeed = 14;
    this.controls.addEventListener("start", this.onControlsStart);

    this.canvas.addEventListener("pointermove", this.onPointerMove);
    this.canvas.addEventListener("pointerleave", this.onPointerLeave);
    this.canvas.addEventListener("pointerdown", this.onPointerDown);
    this.canvas.addEventListener("pointerup", this.onPointerUp);
    this.canvas.addEventListener("webglcontextlost", this.onContextLost);
    document.addEventListener("visibilitychange", this.onVisibility);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.intersectionObserver = new IntersectionObserver(([entry]) => {
      this.inView = entry.isIntersecting;
    });
    this.intersectionObserver.observe(host);

    this.resize();
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  /* --- API publique ------------------------------------------------------- */

  setMode(mode: ViewMode) {
    if (this.mode === mode) return;
    this.cancelFly?.();
    if (this.mode) this.views[this.mode]?.deactivate();
    this.mode = mode;
    let view = this.views[mode];
    if (!view) {
      view = mode === "world" ? new WorldView(this) : new RelationView(this);
      this.views[mode] = view;
      this.host.append(view.overlay);
      view.resize(this.width, this.height);
    }
    view.activate();
    view.setFilters(this.filters);
    if (this.applied.get(mode) !== this.chapter) {
      view.setChapter(this.chapter);
      this.applied.set(mode, this.chapter);
    }
    view.setSelection(this.selection);
    view.setHighlight(this.highlight);
  }

  /** Déclare ce que l'interface recouvre du canevas : la caméra se recentre sur ce qui reste libre. */
  setInsets(insets: ViewInsets) {
    const now = this.insets;
    if (now.top === insets.top && now.right === insets.right && now.bottom === insets.bottom && now.left === insets.left) return;
    this.insets = { ...insets };
    this.applyInsets();
    for (const view of Object.values(this.views)) view?.resize(this.width, this.height);
  }

  setChapter(chapter: number) {
    this.chapter = chapter;
    const view = this.activeView;
    if (view && this.mode && this.applied.get(this.mode) !== chapter) {
      view.setChapter(chapter);
      this.applied.set(this.mode, chapter);
    }
  }

  setSelection(selection: Selection | null) {
    this.selection = selection;
    this.activeView?.setSelection(selection);
  }

  setHighlight(selection: Selection | null) {
    this.highlight = selection;
    this.activeView?.setHighlight(selection);
  }

  setFilters(filters: RelationFilters) {
    this.filters = filters;
    this.views.relations?.setFilters(filters);
  }

  focus(selection: Selection) {
    this.activeView?.focus(selection);
  }

  recenter() {
    this.activeView?.recenter();
  }

  overview() {
    this.activeView?.overview();
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.cancelFly?.();
    this.tweens.clear();
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.canvas.removeEventListener("pointermove", this.onPointerMove);
    this.canvas.removeEventListener("pointerleave", this.onPointerLeave);
    this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    this.canvas.removeEventListener("pointerup", this.onPointerUp);
    this.canvas.removeEventListener("webglcontextlost", this.onContextLost);
    this.controls.removeEventListener("start", this.onControlsStart);
    this.controls.stopListenToKeyEvents();
    this.controls.dispose();
    for (const view of Object.values(this.views)) view?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }

  /* --- StageHost ---------------------------------------------------------- */

  emitSelect(selection: Selection | null) {
    this.options.onSelect(selection);
    if (selection) this.activeView?.focus(selection);
  }

  flyTo(target: THREE.Vector3, distance?: number, duration = 0.9, done?: () => void, direction?: THREE.Vector3) {
    this.cancelFly?.();
    const { camera, controls } = this;
    const offset = camera.position.clone().sub(controls.target);
    const length = offset.length() || 1;
    if (direction) offset.copy(direction);
    offset.normalize();
    const fromTarget = controls.target.clone();
    const fromPosition = camera.position.clone();
    const toTarget = target.clone();
    const toPosition = toTarget.clone().addScaledVector(offset, distance ?? length);
    this.cancelFly = this.tweens.run(
      this.reducedMotion ? 0 : duration,
      (v) => {
        controls.target.lerpVectors(fromTarget, toTarget, v);
        camera.position.lerpVectors(fromPosition, toPosition, v);
      },
      easeInOutCubic,
      done,
    );
  }

  /* --- Interne ------------------------------------------------------------ */

  private get activeView(): MapView | undefined {
    return this.mode ? this.views[this.mode] : undefined;
  }

  private resize() {
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    if (!width || !height) return;
    this.width = width;
    this.height = height;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.applyInsets();
    for (const view of Object.values(this.views)) view?.resize(width, height);
  }

  /**
   * Décale l'axe de la caméra vers le milieu de la zone libre : ce qu'elle vise (un lieu, le navire, le cœur du
   * graphe) s'y affiche, et non derrière le panneau.
   */
  private applyInsets() {
    const { top, right, bottom, left } = this.insets;
    if (top || right || bottom || left) {
      this.camera.setViewOffset(this.width, this.height, (right - left) / 2, (bottom - top) / 2, this.width, this.height);
    } else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    if (document.hidden || !this.inView) {
      this.last = now;
      return;
    }
    // L'horodatage d'une image peut précéder de quelques ms celui pris à l'initialisation : jamais de dt négatif.
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.time += dt;
    const view = this.activeView;
    if (!view) return;
    this.tweens.step(dt);
    view.update(dt, this.time);
    this.controls.update(dt);
    if (this.pendingMove) {
      const hit = view.pointerMove(this.toNdc(this.pendingMove.x, this.pendingMove.y));
      this.canvas.style.cursor = hit ? "pointer" : "";
      this.pendingMove = null;
    }
    view.render(this.renderer);
  };

  private toNdc(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    return new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
  }

  private onControlsStart = () => {
    this.cancelFly?.();
    this.cancelFly = null;
  };

  private onPointerMove = (event: PointerEvent) => {
    if (event.buttons) return;
    this.pendingMove = { x: event.clientX, y: event.clientY };
  };

  private onPointerLeave = () => {
    this.pendingMove = null;
    this.canvas.style.cursor = "";
    this.activeView?.pointerMove(new THREE.Vector2(9, 9));
  };

  private onPointerDown = (event: PointerEvent) => {
    this.down = { x: event.clientX, y: event.clientY, t: performance.now() };
  };

  /** Un clic est un appui bref sans déplacement : sinon c'est un glissement de caméra. */
  private onPointerUp = (event: PointerEvent) => {
    const down = this.down;
    this.down = null;
    if (!down || event.button !== 0) return;
    if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > 6 || performance.now() - down.t > 600) return;
    const picked = this.activeView?.pick(this.toNdc(event.clientX, event.clientY)) ?? null;
    if (picked) this.emitSelect(picked);
    else if (this.selection) this.options.onSelect(null);
  };

  private onVisibility = () => {
    this.last = performance.now();
  };

  private onContextLost = (event: Event) => {
    event.preventDefault();
    cancelAnimationFrame(this.frame);
    this.options.onLost?.();
  };
}
