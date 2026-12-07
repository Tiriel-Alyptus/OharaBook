/**
 * Petits utilitaires numériques sans dépendance : aléatoire déterministe, courbes d'accélération
 * et interpolations animées. Partagés par le calcul de mise en page et par les scènes 3D.
 */

/** Générateur pseudo-aléatoire déterministe (mulberry32) : îles et graphe sont identiques à chaque visite. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hachage FNV-1a d'une chaîne. */
export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function smoothstep(a: number, b: number, v: number): number {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}

export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
}

/** Rapprochement exponentiel de `current` vers `target`, indépendant de la fréquence d'images. */
export const damp = (current: number, target: number, rate: number, dt: number) =>
  lerp(current, target, 1 - Math.exp(-rate * dt));

interface TweenItem {
  elapsed: number;
  duration: number;
  ease: (t: number) => number;
  update: (value: number) => void;
  done?: () => void;
}

/** Interpolations 0 → 1 pilotées par la boucle de rendu. */
export class Tweens {
  private items = new Set<TweenItem>();

  /** Lance une interpolation ; renvoie une fonction d'annulation. */
  run(
    duration: number,
    update: (value: number) => void,
    ease: (t: number) => number = easeInOutCubic,
    done?: () => void,
  ): () => void {
    if (duration <= 0) {
      update(1);
      done?.();
      return () => {};
    }
    const item: TweenItem = { elapsed: 0, duration, ease, update, done };
    this.items.add(item);
    return () => {
      this.items.delete(item);
    };
  }

  step(dt: number) {
    for (const item of [...this.items]) {
      item.elapsed += dt;
      const t = clamp(item.elapsed / item.duration);
      item.update(item.ease(t));
      if (t >= 1) {
        this.items.delete(item);
        item.done?.();
      }
    }
  }

  get busy() {
    return this.items.size > 0;
  }

  clear() {
    this.items.clear();
  }
}
