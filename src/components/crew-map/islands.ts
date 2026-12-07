/**
 * Décors low-poly des lieux. Chaque île est dessinée à partir de ce que le lecteur a vu à la première visite :
 * paysage, architecture, ambiance. Aucun personnage n'y figure.
 *
 * Les îles sont modelées une à une dans Blender (`tools/islands`) et chargées à la demande. Un lieu qui n'a pas
 * encore son modèle, ou dont le fichier n'arrive pas, garde le décor générique de son type, bâti ici.
 */
import * as THREE from "three";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { MapPlace, PlaceKind } from "@/data/crew-map";
import { ISLAND_MODELS } from "@/data/crew-map/island-models";
import { hash } from "./math";
import {
  Kit,
  PALETTE as P,
  disposeGroup,
  islandMaterials,
  boat,
  dock,
  house,
  palm,
  pine,
  rock,
  scatter,
  tower,
  tree,
  type Coast,
  type GroundSpec,
} from "./kit";

export interface Island {
  group: THREE.Group;
  /** Rive du sol, pour y faire lécher l'eau ; nulle quand le décor n'a pas de terre. */
  coast: Coast | null;
  /** Rayon approximatif de l'emprise au sol, en unités locales. */
  radius: number;
  /** Hauteur approximative, pour poser étiquettes et zones de survol. */
  top: number;
  /** Vrai tant que le modèle n'est pas arrivé : le groupe est encore vide. */
  pending: boolean;
  /** Abandonne le chargement en cours (île retirée avant l'arrivée de son modèle). */
  cancel(): void;
}

const ground = (r: number, h: number, top: string, shore: string): GroundSpec => ({ r, h, top, shore });
const TAU = Math.PI * 2;

const BUILD: Record<PlaceKind, (k: Kit, id: string) => void> = {
  village(k, id) {
    k.ground(ground(8, 1.1, P.grass, P.sand));
    const walls = [P.wall, P.wallWarm, "#f4dcc0", P.wall, P.wallPink];
    const roofs = [P.roofRed, P.roofBlue, P.roofOrange, P.roofRed, P.roofTeal];
    const spots: Array<[number, number, number]> = [
      [-2.6, -1.4, 0.3],
      [0.4, -2.9, -0.2],
      [2.8, -1.1, 0.5],
      [-0.9, 1.5, 0.1],
      [2.1, 2.4, -0.4],
    ];
    if (id === "syrup") {
      k.cone(3.2, 2.3, P.grassLight, { x: -3.6, z: -3.6 }, 7);
      house(k, -3.6, -3.6, { w: 2.8, h: 1.6, d: 2.1, roof: P.roofBlue, y: 2.0 });
    }
    spots.forEach(([x, z, rot], i) => house(k, x, z, { rot, wall: walls[i], roof: roofs[i] }));
    scatter(k, 7, 4.6, 6.4, 1.5, (x, z) => tree(k, x, z, 0.9 + k.rand() * 0.45, id === "cocoyasi" ? "#4f9d4a" : P.leaf));
    if (id === "cocoyasi") scatter(k, 12, 3.6, 6.2, 0.7, (x, z) => k.ball(0.17, "#f28a1c", { x, y: 0.2, z }, 0));
    dock(k, 2.4, 8.2);
    boat(k, 4.1, 9.0, 0.4);
  },

  town(k, id) {
    k.ground(ground(8.4, 1.1, "#86b672", P.sand));
    const rings: Array<[number, number]> = id === "water7" ? [[2.9, 6], [5.5, 10]] : [[3.6, 6], [5.9, 9]];
    const walls = [P.wall, P.wallWarm, P.wallPink, "#f6e3c4"];
    const roofs = id === "jaya" ? [P.woodDark, P.roofDark, P.roofOrange] : [P.roofRed, P.roofBlue, P.roofOrange, P.roofTeal];
    rings.forEach(([radius, count], ri) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU + ri * 0.35;
        house(k, Math.cos(a) * radius, Math.sin(a) * radius, {
          rot: Math.PI / 2 - a,
          wall: walls[(i + ri) % walls.length],
          roof: roofs[(i * 2 + ri) % roofs.length],
          w: 1.5 + (i % 3) * 0.2,
          h: 1.0 + ((i + ri) % 3) * 0.28,
        });
      }
    });
    switch (id) {
      case "loguetown":
        tower(k, 0, 0, 0.8, 5.2, P.wall, P.roofRed);
        k.ball(0.38, P.gold, { x: 0, y: 4.2, z: 0.85 }, 0);
        break;
      case "shells":
        k.box(3.6, 1.7, 2.6, "#aab2bf");
        k.box(3.9, 0.3, 2.9, P.rockDark, { y: 1.7 });
        k.cyl(0.05, 0.05, 2.4, P.steel, { x: 1.5, y: 2.0, z: 1.0 }, 4);
        k.box(0.04, 0.5, 0.8, "#f4f7fb", { x: 1.5, y: 3.6, z: 1.4 });
        break;
      case "orange":
        k.cyl(2.2, 2.4, 0.18, "#e0d3ae", {}, 14);
        tower(k, 0, 0, 0.5, 3.2, P.wallWarm, P.roofOrange, 0.18);
        break;
      case "water7":
        k.cyl(1.5, 1.9, 3.6, "#e8f0f6", {}, 12);
        k.dome(1.6, "#6fa8dc", { y: 3.6 });
        k.ring(4.2, 0.26, P.water, { jitter: 0 });
        k.ring(7.0, 0.26, P.water, { jitter: 0 }, 30);
        k.cyl(0.35, 0.35, 6.2, "#bfe3f5", { x: -0.9, z: 1.0, bucket: "glass" }, 8);
        break;
      case "jaya":
        k.cone(2.6, 5.2, P.rock, { x: -4.6, z: -3.4 });
        k.cone(1.8, 3.6, P.rockDark, { x: -2.8, z: -5.0 }, 5);
        dock(k, 3.2, 8.4);
        break;
    }
    if (id !== "jaya") dock(k, -3.6, 8.2, 0.2);
  },

  ship(k) {
    // Pas de terre : un grand navire-restaurant en forme de poisson, posé sur la mer.
    const shape = new THREE.Shape();
    shape.moveTo(-3.6, -1.5);
    shape.lineTo(2.6, -1.5);
    shape.quadraticCurveTo(5.4, 0, 2.6, 1.5);
    shape.lineTo(-3.6, 1.5);
    shape.closePath();
    k.add(new THREE.ExtrudeGeometry(shape, { depth: 1.5, bevelEnabled: false }).rotateX(-Math.PI / 2), "#a8683f", { y: -0.4 });
    k.box(5.4, 1.4, 2.8, "#f3e2c0", { x: -0.8, y: 1.0 });
    k.pyramid(6.3, 1.2, 3.5, P.roofRed, { x: -0.8, y: 2.4 });
    k.box(2.6, 1.1, 2.3, "#f0d6a8", { x: -1.3, y: 3.5 });
    k.pyramid(3.2, 0.9, 2.9, P.roofOrange, { x: -1.3, y: 4.6 });
    for (let i = 0; i < 4; i++) k.box(0.5, 0.45, 0.05, "#ffd98a", { x: -2.6 + i * 1.3, y: 1.5, z: 1.42, bucket: "glow" });
    // Figure de proue : une tête de poisson.
    k.ball(1.15, "#f08a3c", { x: 4.5, y: 1.2, s: [1.4, 1, 0.9] }, 1);
    for (const z of [-0.55, 0.55]) {
      k.ball(0.28, "#ffffff", { x: 5.0, y: 1.6, z }, 0);
      k.ball(0.14, "#1a1a24", { x: 5.2, y: 1.6, z: z * 1.05 }, 0);
    }
    k.cone(1.0, 2.0, "#f08a3c", { x: -4.3, y: 1.0, rz: 1.1 }, 4);
    boat(k, -1.2, 3.6, 0.3);
    boat(k, 2.4, -3.6, -0.4);
  },

  mountain(k) {
    k.ground(ground(7.6, 0.9, "#8c8f7a", P.sandDeep));
    k.cone(4.6, 11, P.rock, {}, 7);
    k.cone(1.72, 4.0, "#dfe3ea", { y: 7 }, 7);
    for (let c = 0; c < 4; c++) {
      const a = (c / 4) * TAU + 0.4;
      for (let t = 0.04; t < 0.85; t += 0.09) {
        const r = 4.6 * (1 - t) * 0.96 + 0.15;
        k.ball(0.2, P.water, { x: Math.sin(a) * r, y: t * 11, z: Math.cos(a) * r }, 0);
      }
    }
    k.ring(5.7, 0.14, P.water, { jitter: 0 }, 30);
  },

  cactus(k) {
    k.ground(ground(8, 1.0, "#e4c88a", "#f3e2b4"));
    const spot = (x: number, z: number, s: number) => {
      k.cyl(0.38 * s, 0.46 * s, 3.2 * s, P.grassDeep, { x, z }, 6);
      k.ball(0.38 * s, P.grassDeep, { x, y: 3.2 * s, z }, 0);
      for (const dir of [-1, 1]) {
        k.cyl(0.26 * s, 0.26 * s, 1.0 * s, P.grassDeep, { x, y: 1.5 * s, z, rz: (dir * Math.PI) / 2 }, 6);
        k.cyl(0.26 * s, 0.26 * s, 1.1 * s, P.grassDeep, { x: x + dir * 1.0 * s, y: 1.5 * s, z }, 6);
      }
    };
    spot(-3.4, -2.4, 1.15);
    spot(3.6, -2.8, 0.95);
    spot(-4.6, 2.4, 0.85);
    spot(2.8, 3.6, 1.05);
    spot(0.4, -4.8, 0.8);
    house(k, -0.8, 0.2, { w: 2.2, h: 1.4, d: 1.8, wall: "#f6dcae", roof: P.roofOrange });
    house(k, 1.9, 1.0, { rot: 0.4, wall: "#f3cf9b", roof: P.roofRed });
    scatter(k, 4, 2, 6.5, 1.6, (x, z) => rock(k, x, z, 0.7, "#c9a878"));
  },

  jungle(k, id) {
    k.ground(ground(8.4, 1.3, "#3f9a5a", P.sand));
    const leaves = ["#2f8f56", "#3aa361", "#237a49", "#4bb36a"];
    scatter(k, id === "amazonlily" ? 12 : 17, 0.8, 6.8, 1.35, (x, z, i) => tree(k, x, z, 1 + k.rand() * 0.9, leaves[i % 4]));
    const capColor = id === "amazonlily" ? "#e86aa0" : "#d2503f";
    scatter(k, 5, 1, 6, 2.1, (x, z) => {
      k.cyl(0.25, 0.3, 1.8, "#e9dcc3", { x, z }, 6);
      k.dome(1.1, capColor, { x, y: 1.8, z });
    });
    if (id === "littlegarden") {
      k.cone(2.2, 3.6, "#6f5a52", { x: -4.2, z: -3 }, 7);
      k.ball(0.55, "#ff7a3c", { x: -4.2, y: 3.4, z: -3 }, 0);
    }
    if (id === "longring") k.ring(6.4, 0.5, "#ffffff", { bucket: "glass", y: 0.6 }, 26);
    if (id === "amazonlily") {
      k.cyl(1.6, 1.9, 2.2, "#f4d3e2", {}, 10);
      k.dome(1.7, "#f3a6c8", { y: 2.2 });
    }
  },

  snow(k) {
    k.ground(ground(8, 1.2, P.snow, "#dcebf7"));
    k.cyl(1.1, 4.4, 7, "#c9d4e2", { x: -0.7, z: -1.0 }, 7);
    k.cyl(1.1, 2.25, 2.4, P.snow, { x: -0.7, y: 4.6, z: -1.0 }, 7);
    k.box(2.0, 1.1, 1.6, "#f6eee6", { x: -0.7, y: 7, z: -1.0 });
    k.pyramid(2.4, 1.0, 1.9, "#e3a0b4", { x: -0.7, y: 8.1, z: -1.0 });
    tower(k, 0.7, -0.4, 0.4, 1.8, "#f6eee6", "#e3a0b4", 7);
    scatter(k, 8, 4.4, 6.6, 1.5, (x, z) => pine(k, x, z, 0.9 + k.rand() * 0.4, true));
  },

  desert(k) {
    k.ground(ground(9, 1.0, "#e8c98a", "#f3e0b0"));
    scatter(k, 6, 3.6, 7.6, 2.5, (x, z) => k.ball(1.5 + k.rand(), "#efd49b", { x, y: -0.2, z, s: [1.6, 0.4, 1.2], ry: k.rand() * 3 }, 1));
    k.cyl(2.3, 2.5, 1.6, "#f3e6c8", {}, 12);
    k.dome(1.9, "#e8b85a", { y: 1.6 });
    k.cone(0.12, 0.9, P.gold, { y: 3.4 }, 5);
    for (const [x, z] of [[-2.9, -2.9], [2.9, -2.9], [-2.9, 2.9], [2.9, 2.9]]) tower(k, x, z, 0.38, 2.6, "#f3e6c8", P.gold);
    k.cyl(1.4, 1.4, 0.12, P.water, { x: 5.0, z: 2.8 }, 12);
    palm(k, 4.2, 3.9, 1, 0.8);
    palm(k, 5.9, 3.2, 0.9, 2.4);
    palm(k, 5.2, 1.6, 1.05, 4.0);
  },

  sky(k) {
    // Île nuage flottant haut au-dessus de la mer.
    const Y = 5.2;
    k.ball(5.4, "#f7fbff", { y: Y - 0.4, s: [1, 0.32, 1] }, 1);
    scatter(k, 9, 0.4, 5.0, 2.2, (x, z, i) =>
      k.ball(1.7 + k.rand() * 1.1, i % 2 ? "#f7fbff" : "#e6f0fb", { x, y: Y + k.rand() * 0.8, z, s: [1.3, 0.62, 1.15] }, 1),
    );
    k.cyl(0.6, 0.7, 2.6, "#fff6dc", { y: Y + 0.7 }, 8);
    k.dome(0.8, P.gold, { y: Y + 3.3 });
    k.cyl(0.3, 0.5, 3.4, P.wood, { x: -2.6, y: Y + 0.5, z: 1.0 }, 6);
    k.ball(1.5, "#79c77a", { x: -2.6, y: Y + 4.4, z: 1.0 }, 0);
    k.ball(0.9, "#8fd78a", { x: -1.7, y: Y + 3.9, z: 1.6 }, 0);
  },

  tower(k) {
    k.ground(ground(7.6, 1.3, "#aab3c2", "#cdd3dc"));
    k.cyl(5.6, 6.0, 1.6, "#e9e2d4", {}, 14);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      k.box(0.8, 0.5, 0.5, "#e9e2d4", { x: Math.cos(a) * 5.6, y: 1.6, z: Math.sin(a) * 5.6, ry: -a + Math.PI / 2 });
    }
    k.cyl(1.7, 2.0, 6.5, "#f1ece0", { y: 1.6 }, 10);
    k.cone(2.3, 2.6, "#2f5d8a", { y: 8.1 }, 10);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      k.box(0.3, 0.6, 0.06, "#ffd98a", { x: Math.cos(a) * 1.85, y: 5.4, z: Math.sin(a) * 1.85, ry: -a + Math.PI / 2, bucket: "glow" });
    }
    for (const [x, z] of [[-3.6, -3.0], [3.6, -3.0], [-3.6, 2.2], [3.6, 2.2]]) tower(k, x, z, 0.7, 3.0, "#e9e2d4", "#2f5d8a", 1.6);
    k.box(0.6, 3.8, 0.6, "#cfa76a", { x: -1.5, z: 6.6 });
    k.box(0.6, 3.8, 0.6, "#cfa76a", { x: 1.5, z: 6.6 });
    k.box(3.6, 0.5, 0.8, P.gold, { y: 3.6, z: 6.6 });
  },

  ghost(k) {
    k.ground(ground(8.6, 1.2, "#3b3752", "#55506d"));
    const spire = (x: number, z: number, r: number, h: number) => {
      k.cyl(r * 0.9, r, h, "#2a2740", { x, z }, 7);
      k.cone(r * 1.25, h * 0.6, "#1f1c33", { x, y: h, z }, 7);
      k.box(r * 0.5, r * 0.8, 0.06, "#a4ff7a", { x, y: h * 0.62, z: z + r * 0.92, bucket: "glow" });
    };
    spire(0, -1, 1.7, 5.2);
    spire(-3.6, -2.2, 1.0, 3.6);
    spire(3.4, -2.6, 1.1, 4.0);
    spire(-2.2, 2.6, 0.8, 2.8);
    spire(2.6, 2.4, 0.9, 3.2);
    k.box(5.6, 1.8, 2.6, "#34304a", { x: 0, z: 1.2 });
    k.pyramid(6.2, 1.3, 3.2, "#1f1c33", { x: 0, y: 1.8, z: 1.2 });
    scatter(k, 7, 4.8, 7.4, 1.1, (x, z) => k.box(0.35, 0.7, 0.12, "#8a87a0", { x, z, ry: k.rand() * 3 }));
    scatter(k, 4, 3, 7, 2.6, (x, z) => k.cone(0.15, 2.2, "#2a2432", { x, z, rz: 0.2 }, 4));
    scatter(k, 5, 2, 7.2, 2, (x, z) => k.ball(1.7, "#cfd6ea", { x, y: 0.7, z, s: [1.6, 0.45, 1.4], bucket: "glass" }, 1));
  },

  mangrove(k) {
    k.ground(ground(5.2, 0.7, "#5a9a6a", "#d9c694"));
    const trees: Array<[number, number, number]> = [
      [-3.2, -1.5, 1.0],
      [0.2, 2.2, 1.25],
      [3.4, -1.0, 0.9],
      [0.6, -3.6, 1.1],
      [-2.6, 3.2, 0.85],
    ];
    for (const [x, z, s] of trees) {
      k.cyl(0.45 * s, 0.7 * s, 6.2 * s, "#8a5a3c", { x, z }, 6);
      for (let j = 0; j < 5; j++) {
        const a = (j / 5) * TAU;
        k.cone(0.24 * s, 1.8 * s, "#7a4e34", { x: x + Math.sin(a) * 0.5 * s, z: z + Math.cos(a) * 0.5 * s, ry: a, rx: 0.55 }, 5);
      }
      k.ball(2.0 * s, "#3f9a5a", { x, y: 6.4 * s, z, s: [1.3, 0.7, 1.3] }, 1);
      k.ball(0.9 * s, "#d6f1ff", { x: x + 1.2 * s, y: 7.4 * s, z, bucket: "glass" }, 1);
    }
    scatter(k, 9, 2, 6.4, 1.5, (x, z) => k.ball(0.4 + k.rand() * 0.55, "#d6f1ff", { x, y: 1 + k.rand() * 5, z, bucket: "glass" }, 1));
  },

  prison(k) {
    k.ground(ground(6.6, 0.8, "#2e3340", "#444b5c"));
    k.cyl(4.2, 4.6, 3.2, "#3a404f", {}, 14);
    k.cyl(3.4, 3.6, 1.8, "#2d3240", { y: 3.2 }, 14);
    k.ring(3.9, 0.12, "#ff4d5e", { y: 2.9, bucket: "glow" }, 28);
    k.ring(3.3, 0.1, "#ff4d5e", { y: 4.9, bucket: "glow" }, 28);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.8;
      tower(k, Math.cos(a) * 5.2, Math.sin(a) * 5.2, 0.55, 3.6, "#2d3240", "#1a1d26");
      k.ball(0.18, "#ff4d5e", { x: Math.cos(a) * 5.2, y: 4.2, z: Math.sin(a) * 5.2, bucket: "glow" }, 0);
    }
    k.box(1.8, 2.2, 0.5, "#14161d", { z: 4.6 });
    k.box(0.2, 1.4, 0.1, "#ff4d5e", { y: 0.4, z: 4.9, bucket: "glow" });
  },

  fortress(k) {
    k.ground(ground(8.5, 1.1, "#c7d1dc", "#e3e9f0"));
    k.box(6.6, 2.2, 3.2, "#f3f6fa", { z: -2.2 });
    k.dome(2.2, "#3f6ab0", { y: 2.2, z: -2.2 });
    for (let i = 0; i < 6; i++) k.cyl(0.18, 0.18, 2.2, "#e6ebf2", { x: -2.5 + i, z: -0.4 }, 6);
    tower(k, -4.4, -2.2, 0.9, 3.8, "#f3f6fa", "#3f6ab0");
    tower(k, 4.4, -2.2, 0.9, 3.8, "#f3f6fa", "#3f6ab0");
    k.box(9.8, 0.9, 0.5, "#dfe6ee", { z: 3.2 });
    k.cyl(3.2, 3.4, 0.12, "#e8edf3", { z: 1.4 }, 14);
    for (const x of [-3.5, 3.5]) {
      k.cyl(0.05, 0.05, 2.6, P.steel, { x, y: 0.9, z: 3.2 }, 4);
      k.box(0.04, 0.8, 1.1, "#4a74c4", { x, y: 2.5, z: 3.7 });
    }
  },

  bubble(k) {
    k.ground(ground(7.4, 0.7, "#2b6f93", "#3f95b8"));
    scatter(k, 9, 1.4, 6, 1.1, (x, z, i) =>
      k.cone(0.5 + k.rand() * 0.4, 1.2 + k.rand() * 1.8, ["#ff8fa3", "#ffb36b", "#c78cff", "#ff6f91"][i % 4], { x, z }, 5),
    );
    k.cyl(0.35, 0.5, 3.2, "#a56b86", {}, 6);
    k.ball(1.4, "#ffd1e0", { y: 3.9 }, 1);
    k.cyl(0.8, 0.9, 1.1, "#ffe0ec", { x: 3, z: 2 }, 8);
    k.dome(1.3, "#ff9cc1", { x: 3, y: 1.1, z: 2 });
    k.dome(7.2, "#8fe4ff", { bucket: "glass", y: -0.1 });
    scatter(k, 12, 1, 6, 0.9, (x, z) => k.ball(0.14, "#9fffff", { x, y: 1.6 + k.rand() * 3.4, z, bucket: "glow" }, 0));
  },

  fireice(k) {
    k.ground({ r: 8.4, h: 1.2, top: "#4a3330", shore: "#6b3d2a", top2: "#e4f1fa", shore2: "#b9dcef" });
    // Versant brûlé (ouest) : volcan et lave.
    k.cone(2.8, 3.8, "#3d2a28", { x: -3.4, z: -0.6 }, 7);
    k.ball(0.7, "#ff6a2b", { x: -3.4, y: 3.7, z: -0.6, bucket: "glow" }, 1);
    for (let i = 0; i < 5; i++) {
      const a = 0.6 + i * 1.1;
      k.box(0.3, 0.1, 1.6 + k.rand(), "#ff7a3c", { x: -3.4 + Math.sin(a) * 1.7, y: 1.1 + k.rand() * 0.6, z: -0.6 + Math.cos(a) * 1.7, ry: a, rx: -0.5, bucket: "glow" });
    }
    scatter(k, 5, 2.2, 6.2, 1.6, (x, z) => (x < -0.8 ? k.ball(0.6, "#2e2423", { x, y: 0.2, z, s: [1, 0.6, 1] }, 0) : undefined));
    // Versant gelé (est) : pointes de glace et sapins givrés.
    scatter(k, 7, 1.8, 6.4, 1.2, (x, z) => {
      if (x > 1.2) k.cone(0.45 + k.rand() * 0.35, 1.8 + k.rand() * 2.4, P.ice, { x, z, rz: (k.rand() - 0.5) * 0.4 }, 5);
    });
    scatter(k, 5, 3.2, 6.6, 1.5, (x, z) => (x > 1.5 ? pine(k, x, z, 0.8, true) : undefined));
    // Laboratoire au centre.
    k.box(2.2, 1.6, 2.2, "#cfd6df", { x: 0.2, z: 0.6 });
    k.cyl(0.4, 0.4, 2.2, "#aab3c2", { x: 1.0, z: 0.4 }, 8);
    k.box(0.6, 0.12, 0.04, "#ffd166", { x: 0.2, y: 1.2, z: 1.72, bucket: "glow" });
    scatter(k, 4, 0.5, 2.6, 1.8, (x, z) => k.ball(0.8, "#6b6b78", { x: x - 1.5, y: 3.4 + k.rand(), z, bucket: "glass" }, 1));
  },

  toy(k) {
    k.ground(ground(8.6, 1.1, "#8bd88f", P.sand));
    k.cyl(2.6, 2.8, 0.9, "#e8d3a8", { x: -1.2, z: 1.0 }, 16);
    k.cyl(2.1, 2.1, 0.1, "#c9a56a", { x: -1.2, y: 0.9, z: 1.0 }, 16);
    k.ring(2.45, 0.22, "#f1e1c0", { x: -1.2, y: 0.9, z: 1.0 }, 20);
    k.cone(2.6, 1.8, "#7fc47a", { x: 3.0, z: -2.8 }, 7);
    k.box(2.4, 1.8, 1.9, "#fff3df", { x: 3, y: 1.8, z: -2.8 });
    k.dome(0.95, P.roofOrange, { x: 3, y: 3.6, z: -2.8 });
    tower(k, 4.3, -2.8, 0.35, 2.0, "#fff3df", P.roofOrange, 1.8);
    const walls = ["#ffd166", "#ef476f", "#06d6a0", "#118ab2"];
    scatter(k, 7, 4.8, 7.2, 1.8, (x, z, i) => house(k, x, z, { rot: k.rand() * TAU, wall: walls[i % 4], roof: P.roofOrange }));
    k.box(0.9, 0.9, 0.9, "#ef476f", { x: -4.6, z: -3.2, ry: 0.4 });
    k.box(0.9, 0.9, 0.9, "#ffd166", { x: -4.6, y: 0.9, z: -3.2, ry: 1.0 });
    k.box(0.9, 0.9, 0.9, "#118ab2", { x: -5.6, z: -2.6, ry: 0.2 });
    scatter(k, 14, 1, 7.4, 0.8, (x, z, i) => k.ball(0.22, ["#ff6f91", "#ffd166", "#ffffff", "#c77dff"][i % 4], { x, y: 0.25, z }, 0));
  },

  elephant(k) {
    const gray = "#8c8f9a";
    k.ball(4.4, gray, { y: 4.6, s: [1.25, 0.95, 0.95] }, 1);
    for (const [x, z] of [[-3, -1.8], [-3, 1.8], [3, -1.8], [3, 1.8]]) k.cyl(1.1, 1.0, 3.8, "#80838e", { x, z }, 7);
    k.ball(2.2, gray, { x: 5.4, y: 5.2, s: [1.1, 1, 0.95] }, 1);
    for (const z of [-2.2, 2.2]) k.ball(1.5, "#7d808b", { x: 4.6, y: 5.6, z, s: [1, 1.1, 0.3] }, 1);
    for (let i = 0; i < 5; i++) k.cyl(0.55 - i * 0.07, 0.62 - i * 0.07, 1.1, gray, { x: 7.2 + i * 0.18, y: 4.5 - i * 1.0 }, 7);
    for (const z of [-0.9, 0.9]) k.cone(0.28, 1.9, "#f4efe2", { x: 6.7, y: 4.3, z, rz: -1.15 }, 5);
    k.cone(0.2, 2.2, gray, { x: -5.4, y: 5.4, rz: 2.2 }, 4);
    // Forêt et village sur le dos.
    k.base = 8.4;
    scatter(k, 9, 0.3, 3.2, 1.2, (x, z, i) => tree(k, x * 1.1 - 0.4, z * 0.8, 0.8 + k.rand() * 0.4, i % 2 ? P.leafDark : P.leaf));
    house(k, 0.6, 0.2, { w: 1.4, h: 0.9, d: 1.2, roof: P.roofTeal });
    k.base = 0;
  },

  cake(k) {
    k.ground(ground(8, 0.8, "#fbe3ec", "#fff3d6"));
    k.cyl(4.4, 4.6, 2.0, "#f7b6cf", {}, 16);
    k.cyl(3.2, 3.4, 1.8, "#fff1d6", { y: 2.0 }, 16);
    k.cyl(2.2, 2.3, 1.6, "#7a4a32", { y: 3.8 }, 16);
    k.ring(4.4, 0.34, "#ffffff", { y: 2.0 }, 28);
    k.ring(3.2, 0.3, "#ffd7e6", { y: 3.8 }, 26);
    k.ring(2.2, 0.26, "#ffffff", { y: 5.4 }, 22);
    k.ball(0.55, "#e0223c", { y: 6.0 }, 1);
    k.cyl(0.04, 0.04, 0.7, "#3b6b2f", { y: 6.3 }, 4);
    scatter(k, 6, 5.2, 7.2, 1.3, (x, z, i) => {
      k.cyl(0.08, 0.08, 1.6, "#ffffff", { x, z }, 5);
      k.cyl(0.6, 0.6, 0.16, ["#ff6f91", "#ffd166", "#7bdff2", "#b8f2a8"][i % 4], { x, y: 1.6, z, rx: Math.PI / 2 }, 12);
    });
    house(k, -6.0, 1.2, { wall: "#e8b27a", roof: "#7a4a32", rot: 0.6 });
  },

  ring(k) {
    k.ground(ground(8, 1.0, "#5fa86a", P.sand));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      const r = 6.6 + (k.rand() - 0.5) * 0.8;
      k.cone(1.5 + k.rand() * 0.5, 3.4 + k.rand() * 2.6, ["#7a8a82", "#6a7a74", "#8a9a92"][i % 3], { x: Math.cos(a) * r, z: Math.sin(a) * r }, 6);
      k.box(0.5, 1.8, 0.12, "#e8f6ff", { x: Math.cos(a) * (r + 1.2), y: 0.3, z: Math.sin(a) * (r + 1.2), ry: -a + Math.PI / 2, bucket: "glow" });
    }
    for (let t = 0; t < 4; t++) {
      k.box(2.6 - t * 0.5, 0.8, 2.6 - t * 0.5, "#f1e8d6", { y: t * 1.3 });
      k.pyramid(3.5 - t * 0.6, 0.6, 3.5 - t * 0.6, "#2d3b52", { y: t * 1.3 + 0.8 });
    }
    scatter(k, 7, 2.6, 5.0, 1.6, (x, z) => {
      k.cyl(0.1, 0.16, 1.2, P.woodDark, { x, z }, 5);
      k.ball(0.95, "#ffb7c9", { x, y: 1.6, z }, 1);
    });
    for (const x of [-0.7, 0.7]) k.cyl(0.14, 0.14, 2.0, "#d13a3a", { x, z: 4.8 }, 6);
    k.box(2.2, 0.18, 0.24, "#d13a3a", { y: 1.9, z: 4.8 });
    k.box(2.6, 0.14, 0.34, "#2b2b34", { y: 2.12, z: 4.8 });
  },

  dome(k) {
    k.ground(ground(8.2, 1.0, "#d9e3ec", "#eef3f7"));
    k.ball(4.2, "#f4f8fb", { y: 4.4, s: [1, 1.1, 1] }, 2);
    k.ring(4.05, 0.1, "#4fe3ff", { y: 3.0, bucket: "glow" }, 34);
    k.ring(4.2, 0.1, "#4fe3ff", { y: 5.0, bucket: "glow" }, 34);
    k.ring(3.72, 0.1, "#4fe3ff", { y: 6.6, bucket: "glow" }, 34);
    k.cyl(0.08, 0.08, 2.4, "#cfd6df", { y: 9.0 }, 5);
    k.ball(0.22, "#4fe3ff", { y: 11.5, bucket: "glow" }, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      k.box(1.6, 0.08, 1.0, "#1f3b66", { x: Math.cos(a) * 6.6, y: 0.2, z: Math.sin(a) * 6.6, ry: -a + Math.PI / 2, rx: 0.35 });
    }
    for (const a of [0.8, 2.9, 5.0]) {
      k.cyl(0.35, 0.4, 2.4, "#e8eef4", { x: Math.cos(a) * 5.2, z: Math.sin(a) * 5.2 }, 8);
      k.ball(0.2, "#4fe3ff", { x: Math.cos(a) * 5.2, y: 2.6, z: Math.sin(a) * 5.2, bucket: "glow" }, 0);
    }
  },

  worldtree(k) {
    k.ground(ground(9, 1.3, "#4f9a58", P.sand));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      k.cone(0.9, 3.4, "#6a4a32", { x: Math.sin(a) * 1.3, z: Math.cos(a) * 1.3, ry: a, rx: 1.1 }, 5);
    }
    k.cyl(1.4, 2.4, 11, "#7a5236", {}, 9);
    const canopy: Array<[number, number, number, number, string]> = [
      [0, 12.5, 0, 4.6, "#3f9a58"],
      [-3.2, 11.2, 1.0, 3.2, "#4fb064"],
      [3.4, 11.6, -0.8, 3.4, "#2f8a4c"],
      [1, 14.3, 1.2, 3.0, "#4fb064"],
      [-1.5, 13.8, -1.6, 2.8, "#3f9a58"],
    ];
    for (const [x, y, z, r, c] of canopy) k.ball(r, c, { x, y, z }, 1);
    for (const [x, y, z] of [[2.4, 14.2, 2.2], [-3.4, 12.4, -1.2], [0.4, 15.6, -0.6]]) k.ball(0.5, P.gold, { x, y, z }, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.5;
      house(k, Math.cos(a) * 5.6, Math.sin(a) * 5.6, { rot: Math.PI / 2 - a, w: 3.4, h: 2.4, d: 2.8, wall: "#d9c19a", roof: P.woodDark });
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.2;
      k.box(0.5, 2.6, 0.3, "#8f98a6", { x: Math.cos(a) * 7.8, z: Math.sin(a) * 7.8, ry: -a });
    }
  },

  islet(k) {
    k.ground(ground(5, 0.8, "#7a9b6a", P.sand));
    rock(k, -1.4, 0.6, 1.5);
    rock(k, 1.6, -0.8, 1.1, P.rockDark);
    rock(k, 0.4, 1.8, 0.8);
    palm(k, -0.6, -1.2, 1.1, 0.4);
    palm(k, 1.2, 0.8, 0.9, 2.0);
    tree(k, -2.2, -1.0, 0.7);
  },
};

/** Emprise au sol et hauteur de chaque décor (unités locales), pour l'échelle et le survol. */
const SIZE: Partial<Record<PlaceKind, { radius: number; top: number }>> = {
  ship: { radius: 5.4, top: 5.4 },
  mountain: { radius: 7.4, top: 11.5 },
  snow: { radius: 7.6, top: 9.4 },
  sky: { radius: 6.4, top: 9 },
  tower: { radius: 7.4, top: 10.8 },
  ghost: { radius: 8, top: 7.6 },
  mangrove: { radius: 6.2, top: 9 },
  prison: { radius: 6.6, top: 5.6 },
  bubble: { radius: 7.4, top: 4.2 },
  elephant: { radius: 7.4, top: 12 },
  cake: { radius: 7.6, top: 7 },
  ring: { radius: 8, top: 6 },
  dome: { radius: 8, top: 11.8 },
  worldtree: { radius: 8.8, top: 16 },
  islet: { radius: 5, top: 3 },
  jungle: { radius: 8.2, top: 4 },
};

const DEFAULT_SIZE = { radius: 8.2, top: 4 };

/** Rayon au sol d'un décor, avant mise à l'échelle sur la carte. */
export const islandRadius = (place: MapPlace): number =>
  (ISLAND_MODELS[place.id] ?? SIZE[place.kind] ?? DEFAULT_SIZE).radius;

/** Vrai si le lieu a son île modelée dans Blender. */
export const hasIslandModel = (id: string): boolean => id in ISLAND_MODELS;

/** Décor générique du type de lieu, bâti sur place. */
function buildGeneric(place: MapPlace) {
  const kit = new Kit(hash(place.id));
  BUILD[place.kind](kit, place.id);
  return { group: kit.build(), coast: kit.coast, ...(SIZE[place.kind] ?? DEFAULT_SIZE) };
}

let loader: GLTFLoader | null = null;

/** Un seul chargeur pour toutes les îles : le décodeur Draco (public/draco) n'est téléchargé qu'une fois. */
function modelLoader() {
  if (!loader) {
    const draco = new DRACOLoader().setDecoderPath("/draco/");
    draco.setDecoderConfig({ type: "wasm" });
    loader = new GLTFLoader().setDRACOLoader(draco);
  }
  return loader;
}

type Bucket = keyof typeof islandMaterials;

/**
 * Charge le modèle d'une île : un maillage par matière (`lit`, `glow`, `glass`), coloré par sommet.
 * Le fichier ne porte ni normales ni textures : on lui rend les matériaux communs de la carte.
 */
async function loadModel(id: string, version: string): Promise<THREE.Mesh[]> {
  const gltf = await modelLoader().loadAsync(`/models/islands/${id}.glb?v=${version}`);
  const meshes: THREE.Mesh[] = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((object) => {
    const source = object as THREE.Mesh;
    if (!source.isMesh) return;
    const loaded = source.material as THREE.Material;
    const bucket: Bucket = loaded.name in islandMaterials ? (loaded.name as Bucket) : "lit";
    loaded.dispose();
    const geometry = source.geometry;
    geometry.applyMatrix4(source.matrixWorld);
    geometry.deleteAttribute("normal");
    geometry.deleteAttribute("uv");
    const mesh = new THREE.Mesh(geometry, islandMaterials[bucket]);
    if (bucket === "glass") mesh.renderOrder = 2;
    meshes.push(mesh);
  });
  return meshes;
}

export function buildIsland(place: MapPlace): Island {
  const model = ISLAND_MODELS[place.id];
  if (!model) return { ...buildGeneric(place), pending: false, cancel() {} };

  let cancelled = false;
  const island: Island = {
    group: new THREE.Group(),
    coast: model.coast,
    radius: model.radius,
    top: model.top,
    pending: true,
    cancel() {
      cancelled = true;
    },
  };
  loadModel(place.id, model.version)
    .catch(() => {
      // Fichier absent ou illisible : le décor générique, ramené au gabarit du modèle.
      const generic = buildGeneric(place);
      generic.group.scale.setScalar(model.radius / generic.radius);
      return [generic.group as THREE.Object3D];
    })
    .then((parts) => {
      if (cancelled) {
        for (const part of parts) disposeGroup(part);
        return;
      }
      island.group.add(...parts);
      island.pending = false;
    });
  return island;
}
