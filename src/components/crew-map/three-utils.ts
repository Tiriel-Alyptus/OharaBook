import * as THREE from "three";

/** Disque lumineux dégradé (lueur d'un nœud, halo d'une île) : une seule texture partagée par couleur. */
export function glowTexture(inner = "rgba(255,255,255,1)", outer = "rgba(255,255,255,0)", size = 128): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.35, inner.replace(/[\d.]+\)$/, "0.45)"));
  gradient.addColorStop(1, outer);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Libère géométries et matériaux d'un sous-arbre (sauf les ressources marquées `userData.shared`). */
export function disposeTree(root: THREE.Object3D) {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (mesh.userData?.shared) return;
    mesh.geometry?.dispose();
    const material = mesh.material;
    if (material) for (const m of Array.isArray(material) ? material : [material]) if (!m.userData.shared) m.dispose();
  });
}

export interface LabelSlot {
  /** Élément visuel de l'étiquette (le « chip »). */
  el: HTMLElement;
  /** Point d'ancrage dans le monde. */
  world: THREE.Vector3;
  /** Plus la priorité est haute, plus l'étiquette résiste aux chevauchements. */
  priority: number;
  /** `false` : étiquette absente de la scène (elle ne gêne personne). */
  wanted: boolean;
  /** Taille mesurée, mise en cache. */
  w?: number;
  h?: number;
}

const point = new THREE.Vector3();

export interface DeclutterOptions {
  /** Air gardé autour de chaque étiquette, en pixels (horizontal, vertical). */
  pad?: readonly [number, number];
  /**
   * Une étiquette gênée par une voisine, ou coupée par le bord du cadre, se replie en simple point (attribut
   * `data-compact`, géré en CSS) au lieu de disparaître.
   */
  compact?: boolean;
}

/**
 * Évite que les étiquettes se chevauchent à l'écran : les plus prioritaires restent,
 * les autres se fondent (attribut `data-hidden`, géré en CSS) ou se replient (`compact`).
 */
export function declutter(slots: readonly LabelSlot[], camera: THREE.Camera, width: number, height: number, { pad = [4, 3], compact = false }: DeclutterOptions = {}) {
  const placed: Array<[number, number, number, number]> = [];
  const order = slots.filter((s) => s.wanted).sort((a, b) => b.priority - a.priority);
  for (const slot of slots) if (!slot.wanted) setHidden(slot.el, true);
  for (const slot of order) {
    point.copy(slot.world).project(camera);
    if (point.z < -1 || point.z > 1) {
      setHidden(slot.el, true);
      continue;
    }
    // Une étiquette repliée n'a plus sa taille : on ne la mesure que dépliée.
    if ((!slot.w || !slot.h) && slot.el.dataset.compact !== "true") {
      slot.w = slot.el.offsetWidth;
      slot.h = slot.el.offsetHeight;
    }
    const w = slot.w || 90;
    const h = slot.h || 24;
    const cx = (point.x * 0.5 + 0.5) * width;
    const cy = (-point.y * 0.5 + 0.5) * height;
    const box: [number, number, number, number] = [cx - w / 2 - pad[0], cy - h / 2 - pad[1], cx + w / 2 + pad[0], cy + h / 2 + pad[1]];
    let clash = placed.some((p) => box[0] < p[2] && box[2] > p[0] && box[1] < p[3] && box[3] > p[1]);
    if (!compact) {
      setHidden(slot.el, clash);
      if (!clash) placed.push(box);
      continue;
    }
    clash ||= cx - w / 2 < 2 || cx + w / 2 > width - 2 || cy - h / 2 < 2 || cy + h / 2 > height - 2;
    const value = clash ? "true" : "false";
    if (slot.el.dataset.compact !== value) slot.el.dataset.compact = value;
    setHidden(slot.el, false);
    // Un point replié garde sa place : aucun nom ne vient l'écrire par-dessus.
    placed.push(clash ? [cx - 8, cy - 8, cx + 8, cy + 8] : box);
  }
}

function setHidden(el: HTMLElement, hidden: boolean) {
  const value = hidden ? "true" : "false";
  if (el.dataset.hidden !== value) el.dataset.hidden = value;
}

/** Initiales d'un nom pour les pastilles : « Monkey D. Luffy » → « ML ». */
export function initials(name: string): string {
  const words = name.replace(/[.'’]/g, " ").split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return name.slice(0, 1).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 1).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}
