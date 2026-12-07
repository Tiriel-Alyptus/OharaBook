import type * as THREE from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { RelationType } from "@/data/crew-map";
import type { Tweens } from "./math";

/** Élément de la carte choisi par le lecteur. */
export type Selection = { kind: "place" | "character"; id: string };

export type ViewMode = "world" | "relations";

export interface RelationFilters {
  /** Types de liens affichés ; les autres sont masqués. */
  types: ReadonlySet<RelationType>;
}

/** Bandes de l'écran, en pixels, que l'interface recouvre (barre du site, panneau, curseur de chapitre). */
export interface ViewInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Ce que le « plateau » (rendu, caméra, animations) met à la disposition de chaque vue. */
export interface StageHost {
  /**
   * Ce que l'interface recouvre du canevas, qui remplit toute la page. La caméra vise le milieu de ce qui reste
   * libre : une vue n'a à s'en soucier que pour cadrer ou borner ce qu'elle montre.
   */
  readonly insets: Readonly<ViewInsets>;
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  readonly tweens: Tweens;
  readonly reducedMotion: boolean;
  /** Prévient l'interface qu'un élément a été choisi (ou, avec `null`, qu'on a cliqué dans le vide). */
  emitSelect(selection: Selection | null): void;
  /**
   * Déplace la caméra en douceur vers `target`, à `distance` de lui. Elle garde son orientation, sauf si
   * `direction` (vecteur de la cible vers la caméra) en impose une autre. `done` n'est pas appelé si le lecteur reprend la main.
   */
  flyTo(target: THREE.Vector3, distance?: number, duration?: number, done?: () => void, direction?: THREE.Vector3): void;
}

/** Une scène complète (voyage ou relations) pilotée par le plateau. */
export interface MapView {
  readonly scene: THREE.Scene;
  /** Couche HTML des étiquettes, superposée au canevas. */
  readonly overlay: HTMLElement;
  activate(): void;
  deactivate(): void;
  resize(width: number, height: number): void;
  setChapter(chapter: number): void;
  setSelection(selection: Selection | null): void;
  /** Mise en avant temporaire (survol d'une ligne de la liste, par exemple). */
  setHighlight(selection: Selection | null): void;
  setFilters(filters: RelationFilters): void;
  /** Recadre la caméra sur un élément. */
  focus(selection: Selection): void;
  /** Recadre la caméra sur la position actuelle de l'équipage (ou le cœur du graphe). */
  recenter(): void;
  /** Recadre la caméra sur l'ensemble de ce que le lecteur connaît. */
  overview(): void;
  update(dt: number, time: number): void;
  render(renderer: THREE.WebGLRenderer): void;
  /** Survol : renvoie l'élément sous le pointeur, s'il y en a un. */
  pointerMove(ndc: THREE.Vector2): Selection | null;
  /** Clic : renvoie l'élément sous le pointeur, s'il y en a un. */
  pick(ndc: THREE.Vector2): Selection | null;
  dispose(): void;
}
