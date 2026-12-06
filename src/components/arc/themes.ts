/**
 * Ambiance visuelle de chaque arc (fond Three.js).
 * Données pures : aucune dépendance à Three, utilisables côté serveur.
 */

/** Forme des particules : point lumineux, bulle, pétale, trait (pluie). */
export type ParticleKind = "dot" | "bubble" | "petal" | "streak";

export interface ArcTheme {
  /** Poids (0 à 1) des trois décors du shader. */
  ocean: number;
  dunes: number;
  clouds: number;
  /** Dégradé du ciel : bas puis haut. */
  sky: readonly [string, string];
  /** Couleur de lumière (horizon, nuages, dunes, reflets). */
  glow: string;
  /** Luminosité globale (0 à 1) : garde le texte lisible par-dessus. */
  dark: number;
  /** Vitesse d'animation du décor. */
  speed: number;
  particles: {
    kind: ParticleKind;
    color: string;
    /** Taille en pixels (pour un écran de 900 px de haut). */
    size: number;
    /** Part des 1400 particules affichées (0 à 1). */
    density: number;
    /** Vitesse et direction (en hauteurs d'écran par unité de temps). */
    vel: readonly [number, number];
    /** Ondulation latérale. */
    wobble: number;
    /** Scintillement (0 à 1). */
    twinkle: number;
  };
}

type P = ArcTheme["particles"];
const dot = (color: string, p: Partial<P> = {}): P => ({
  kind: "dot", color, size: 7, density: 0.35, vel: [0.02, 0.05], wobble: 0.4, twinkle: 0.6, ...p,
});

/** Ambiance par défaut (arc inconnu). */
export const DEFAULT_THEME: ArcTheme = {
  ocean: 1, dunes: 0, clouds: 0.4, sky: ["#ffd29a", "#1f5f9e"], glow: "#ffe2b0", dark: 0.83, speed: 1,
  particles: dot("#fff3d6"),
};

export const ARC_THEMES: Record<string, ArcTheme> = {
  "romance-dawn": {
    ocean: 1, dunes: 0, clouds: 0.35, sky: ["#ff9f5a", "#27437f"], glow: "#ffd9a0", dark: 0.83, speed: 0.8,
    particles: dot("#ffe6b8", { density: 0.25 }),
  },
  "orange-town": {
    ocean: 0.6, dunes: 0, clouds: 0.6, sky: ["#ffb36b", "#c2436f"], glow: "#ffd0a0", dark: 0.83, speed: 1,
    particles: dot("#ffd9b0", { density: 0.3 }),
  },
  "syrup-village": {
    ocean: 0.8, dunes: 0, clouds: 0.45, sky: ["#bfe3ff", "#3d8bd6"], glow: "#ffffff", dark: 0.75, speed: 0.9,
    particles: dot("#ffffff", { size: 6, density: 0.3, vel: [0.04, 0.03] }),
  },
  baratie: {
    ocean: 1, dunes: 0, clouds: 0.3, sky: ["#ffd29a", "#1f5f9e"], glow: "#ffe2b0", dark: 0.83, speed: 1,
    particles: dot("#fff0cf", { density: 0.3 }),
  },
  "arlong-park": {
    ocean: 1, dunes: 0, clouds: 0.5, sky: ["#7fb7d6", "#0f3f66"], glow: "#bfe6f5", dark: 0.75, speed: 1.1,
    particles: { kind: "bubble", color: "#d6f1ff", size: 12, density: 0.25, vel: [0.01, 0.12], wobble: 0.8, twinkle: 0.2 },
  },
  loguetown: {
    ocean: 0.7, dunes: 0, clouds: 0.9, sky: ["#8a97a8", "#2a3342"], glow: "#c5cfdb", dark: 0.75, speed: 1.6,
    particles: { kind: "streak", color: "#cfe0f5", size: 26, density: 0.45, vel: [-0.15, -1.5], wobble: 0, twinkle: 0.2 },
  },
  "reverse-mountain": {
    ocean: 0.5, dunes: 0, clouds: 0.85, sky: ["#6fa8dc", "#1d2f6b"], glow: "#dcecff", dark: 0.75, speed: 1.3,
    particles: dot("#e8f3ff", { size: 6, density: 0.3, vel: [0.1, 0.1] }),
  },
  "whisky-peak": {
    ocean: 0, dunes: 1, clouds: 0.3, sky: ["#ffb877", "#5b3b8c"], glow: "#ffd2a0", dark: 0.83, speed: 0.8,
    particles: dot("#ffd9a8", { size: 5, density: 0.35, vel: [0.35, 0.0] }),
  },
  "little-garden": {
    ocean: 0, dunes: 0, clouds: 0.8, sky: ["#9fe0a0", "#1f6b4a"], glow: "#d7ffc0", dark: 0.68, speed: 0.7,
    particles: dot("#f4ff9a", { size: 8, density: 0.3, vel: [0.01, 0.03], wobble: 1, twinkle: 1 }),
  },
  "drum-island": {
    ocean: 0, dunes: 0, clouds: 1, sky: ["#e6f2ff", "#8fb3da"], glow: "#ffffff", dark: 0.63, speed: 0.8,
    particles: dot("#ffffff", { size: 9, density: 0.7, vel: [-0.05, -0.35], wobble: 0.8, twinkle: 0.1 }),
  },
  alabasta: {
    ocean: 0, dunes: 1, clouds: 0.2, sky: ["#ffd08a", "#e0782f"], glow: "#ffe0a8", dark: 0.9, speed: 0.9,
    particles: dot("#f0c27a", { size: 5, density: 0.8, vel: [0.9, -0.03], wobble: 0.2, twinkle: 0.1 }),
  },
  jaya: {
    ocean: 0.3, dunes: 0, clouds: 0.75, sky: ["#ffe7a8", "#5d3a7a"], glow: "#fff0c0", dark: 0.75, speed: 0.9,
    particles: dot("#fff1c9", { density: 0.3 }),
  },
  skypiea: {
    ocean: 0, dunes: 0, clouds: 1, sky: ["#fff1b8", "#4ea0ff"], glow: "#fff7d6", dark: 0.75, speed: 1,
    particles: dot("#ffe58a", { size: 9, density: 0.35, vel: [0.01, 0.08], wobble: 0.8, twinkle: 1 }),
  },
  "long-ring-long-land": {
    ocean: 1, dunes: 0, clouds: 0.4, sky: ["#a7e3d4", "#2e86ab"], glow: "#e6fff7", dark: 0.75, speed: 1,
    particles: dot("#e6fff7", { density: 0.25 }),
  },
  "water-seven": {
    ocean: 1, dunes: 0, clouds: 0.3, sky: ["#ffc8a2", "#1b4f8c"], glow: "#ffe6cf", dark: 0.83, speed: 1.1,
    particles: { kind: "bubble", color: "#d9f4ff", size: 11, density: 0.3, vel: [0.01, 0.1], wobble: 0.8, twinkle: 0.2 },
  },
  "enies-lobby": {
    ocean: 0.6, dunes: 0, clouds: 0.65, sky: ["#ff8a65", "#2b1b3d"], glow: "#ffb08a", dark: 0.83, speed: 1.2,
    particles: dot("#ffb06b", { size: 6, density: 0.5, vel: [0.04, 0.22], wobble: 0.8, twinkle: 0.8 }),
  },
  "post-enies-lobby": {
    ocean: 1, dunes: 0, clouds: 0.35, sky: ["#ffd1a1", "#27508b"], glow: "#ffe9cf", dark: 0.83, speed: 0.9,
    particles: dot("#fff0d9", { density: 0.25 }),
  },
  "thriller-bark": {
    ocean: 0, dunes: 0, clouds: 1, sky: ["#3a1f4d", "#07040d"], glow: "#8a5bb0", dark: 0.95, speed: 0.7,
    particles: { kind: "bubble", color: "#b58cff", size: 14, density: 0.25, vel: [0.02, 0.08], wobble: 1, twinkle: 0.7 },
  },
  sabaody: {
    ocean: 0.3, dunes: 0, clouds: 0.6, sky: ["#ffb3d1", "#4a5fb8"], glow: "#ffe6f2", dark: 0.75, speed: 0.9,
    particles: { kind: "bubble", color: "#ffd6f0", size: 20, density: 0.45, vel: [0.01, 0.1], wobble: 1, twinkle: 0.2 },
  },
  "amazon-lily": {
    ocean: 0.3, dunes: 0, clouds: 0.5, sky: ["#ff9ec0", "#7b2d6b"], glow: "#ffd0e0", dark: 0.75, speed: 0.8,
    particles: { kind: "petal", color: "#ffc2d9", size: 12, density: 0.4, vel: [-0.08, -0.14], wobble: 1, twinkle: 0 },
  },
  "impel-down": {
    ocean: 0, dunes: 0, clouds: 1, sky: ["#7a0f12", "#0b0305"], glow: "#ff5a3c", dark: 0.95, speed: 0.9,
    particles: dot("#ff6b3d", { size: 6, density: 0.5, vel: [0.03, 0.25], wobble: 0.6, twinkle: 0.8 }),
  },
  marineford: {
    ocean: 1, dunes: 0, clouds: 0.7, sky: ["#ff7a45", "#3a0d12"], glow: "#ffa066", dark: 0.9, speed: 1.2,
    particles: dot("#ff8a4a", { size: 6, density: 0.6, vel: [0.08, 0.3], wobble: 0.8, twinkle: 0.9 }),
  },
  "post-war": {
    ocean: 1, dunes: 0, clouds: 0.8, sky: ["#9aa7b5", "#3b4654"], glow: "#d6dde6", dark: 0.75, speed: 0.7,
    particles: dot("#c9d1db", { size: 6, density: 0.5, vel: [0.02, -0.12], wobble: 0.5, twinkle: 0 }),
  },
  "return-sabaody": {
    ocean: 0.4, dunes: 0, clouds: 0.6, sky: ["#a8d4ff", "#3d4fa8"], glow: "#e8f4ff", dark: 0.75, speed: 0.9,
    particles: { kind: "bubble", color: "#dff0ff", size: 18, density: 0.4, vel: [0.01, 0.1], wobble: 1, twinkle: 0.2 },
  },
  "fish-man-island": {
    ocean: 0, dunes: 0, clouds: 1, sky: ["#03153d", "#27b8ff"], glow: "#8fe8ff", dark: 0.9, speed: 0.8,
    particles: { kind: "bubble", color: "#bdf1ff", size: 14, density: 0.55, vel: [0.0, 0.18], wobble: 1, twinkle: 0.2 },
  },
  "punk-hazard": {
    ocean: 0, dunes: 0.3, clouds: 0.8, sky: ["#ff5a1f", "#3fa9f5"], glow: "#ffd2b0", dark: 0.83, speed: 1.2,
    particles: dot("#ff8a3d", { size: 6, density: 0.5, vel: [0.04, 0.28], wobble: 0.7, twinkle: 0.9 }),
  },
  dressrosa: {
    ocean: 0, dunes: 0.6, clouds: 0.4, sky: ["#ffb04a", "#d6285a"], glow: "#ffe08a", dark: 0.9, speed: 1,
    particles: { kind: "petal", color: "#ffd166", size: 10, density: 0.5, vel: [0.05, -0.2], wobble: 1, twinkle: 0 },
  },
  zou: {
    ocean: 0, dunes: 0, clouds: 0.8, sky: ["#a8e063", "#1b5e4a"], glow: "#eaffb0", dark: 0.68, speed: 0.8,
    particles: dot("#f4ff9a", { size: 8, density: 0.3, vel: [0.01, 0.03], wobble: 1, twinkle: 1 }),
  },
  "whole-cake-island": {
    ocean: 0, dunes: 0, clouds: 0.7, sky: ["#ffc2e2", "#9b6bd6"], glow: "#fff0fa", dark: 0.75, speed: 0.9,
    particles: { kind: "petal", color: "#ffffff", size: 9, density: 0.5, vel: [0.02, -0.15], wobble: 0.8, twinkle: 0 },
  },
  reverie: {
    ocean: 0, dunes: 0, clouds: 0.6, sky: ["#ffe9a8", "#5a3fa0"], glow: "#fff4cf", dark: 0.75, speed: 0.8,
    particles: dot("#ffe58a", { size: 8, density: 0.35, vel: [0.0, 0.05], wobble: 0.6, twinkle: 1 }),
  },
  wano: {
    ocean: 0.3, dunes: 0, clouds: 0.5, sky: ["#1b2a5e", "#07071a"], glow: "#5b6fd6", dark: 0.95, speed: 0.8,
    particles: { kind: "petal", color: "#ffc0d6", size: 12, density: 0.55, vel: [-0.22, -0.28], wobble: 1, twinkle: 0 },
  },
  egghead: {
    ocean: 0, dunes: 0, clouds: 0.4, sky: ["#4be3ff", "#06182e"], glow: "#9ff3ff", dark: 0.9, speed: 1.1,
    particles: dot("#7ff0ff", { size: 5, density: 0.5, vel: [0.0, 0.2], wobble: 0.1, twinkle: 1 }),
  },
  elbaf: {
    ocean: 0, dunes: 0, clouds: 1, sky: ["#cfe9ff", "#3c5a8e"], glow: "#fff1c9", dark: 0.75, speed: 0.9,
    particles: dot("#ffffff", { size: 8, density: 0.55, vel: [-0.04, -0.28], wobble: 0.8, twinkle: 0.1 }),
  },
};

export function themeOfArc(arcId: string): ArcTheme {
  return ARC_THEMES[arcId] ?? DEFAULT_THEME;
}
