/**
 * Scène « Voyage » : la carte du monde à plat, vue en perspective. La mer couvre tout l'écran et la Red Line s'y
 * dresse dès le départ ; les îles, elles, n'apparaissent qu'une à une, à mesure que le bateau avance le long de sa route
 * (ou que le lecteur les découvre de loin).
 */
import * as THREE from "three";
import { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import {
  CALM_BELT,
  CHARACTERS,
  CHARACTER_BY_ID,
  PLACES,
  PLACE_BY_ID,
  RED_LINE_X,
  STANCES,
  WORLD_HALF,
  firstVisit,
  nameAt,
  placeStateAt,
  portraitUrl,
  shipAt,
  stancesAt,
  visitsAt,
  type MapPlace,
  type PlaceState,
  type Region,
  type ShipId,
  type Visit,
} from "@/data/crew-map";
import { buildIsland, hasIslandModel, islandRadius, type Island } from "./islands";
import { Kit, PALETTE, islandMaterials } from "./kit";
import { clamp, damp, easeOutBack, hash, smoothstep } from "./math";
import { HULLS, disposeHull, hasHull, loadHullModel } from "./ships";
import { declutter, disposeTree, glowTexture, initials, type LabelSlot } from "./three-utils";
import type { MapView, RelationFilters, Selection, StageHost } from "./types";

const TAU = Math.PI * 2;
/** Étendue de la Red Line du nord au sud. */
const RED_LINE_Z = [-204, 162] as const;
/** Hauteur du replat de la Red Line où se pose un lieu perché (`level: "ridge"`). */
const RIDGE_LIFT = 4.5;
/** Rayon de la fenêtre d'eau translucide ouverte au-dessus d'un lieu englouti, en rayons de l'île. */
const WELL_RADIUS = 1.4;
/** Échelle d'une île engloutie : plus petite, elle repose moins profond et reste visible sous tous les angles. */
const SUNK_SCALE = 0.6;
/** Teintes de la roche de la Red Line, de la plus sombre à la plus claire, et celle de son plateau. */
const RED_ROCK = ["#8f2d22", "#b03a28", "#c94a2e"] as const;
const RED_PLATEAU = "#e8804f";
/** Durée, en secondes, d'une boucle complète de l'animation de l'eau. */
const WATER_PERIOD = 120;
/** Instant de l'animation à l'ouverture de la carte. */
const WATER_START = 37;
/** Vitesse de l'eau quand le visiteur a demandé moins de mouvement : elle ralentit sans s'arrêter (c'est un décor, sans clignotement). */
const WATER_CALM = 0.6;
/** Largeur de mer, au-delà de la rive, où l'écume d'une île peut s'étendre (unités locales de l'île). */
const SHORE_REACH = 3.4;
const DEFAULT_DISTANCE = 82;
/** Inclinaison de la vue d'ensemble (0 = à la verticale). */
const OVERVIEW_POLAR = 0.5;
const OVERVIEW_DIRECTION = new THREE.Vector3(0, Math.cos(OVERVIEW_POLAR), Math.sin(OVERVIEW_POLAR));
/** Recul maximal de la caméra, quelle que soit la forme de l'écran (voir `mapDistance`). */
const MAX_DISTANCE = 960;
const POLAR = 0.95;
/** Hauteur des falaises de la Red Line : un cadrage les garde entières à l'écran. */
const WALL_TOP = 16;
/** La carte s'arrête aux Red Lines des bords et, du nord au sud, à leurs extrémités : la mer ne va pas plus loin. */
const MAP_MIN = new THREE.Vector3(-WORLD_HALF, 0, RED_LINE_Z[0]);
const MAP_MAX = new THREE.Vector3(WORLD_HALF, 0, RED_LINE_Z[1]);
/** Marge visible autour de la carte quand la caméra bute sur ses bords : la largeur d'une Red Line. */
const MAP_MARGIN = 16;

const GOLD = new THREE.Color("#f6c453");
const FOAM = new THREE.Color("#cfeaff");

/**
 * Noms des mers. Chacun se pose près des lieux déjà visités de sa mer : au nord (`side` -1) ou au sud (1) du groupe,
 * et entre deux abscisses pour ne pas tomber sur une île voisine. Les deux moitiés de Grand Line, bordées d'îles sur
 * toute leur largeur, portent leur nom en tête, au-dessus de la Calm Belt du nord.
 *
 * Une mer qui donne `at` s'écrit plutôt à ces endroits fixes : les Calm Belts, chacune dans sa bande.
 */
const REGION_LABELS: Record<Region, { name: string; side: -1 | 1; x: readonly [number, number]; at?: ReadonlyArray<readonly [number, number]> }> = {
  "east-blue": { name: "East Blue", side: -1, x: [-216, -51] },
  paradise: { name: "Paradis", side: -1, x: [-168, -60] },
  "calm-belt": { name: "Calm Belt", side: 1, x: [-111, -60], at: [[-222, -CALM_BELT.z], [-171, CALM_BELT.z]] },
  "new-world": { name: "Nouveau Monde", side: -1, x: [45, 210] },
  "south-blue": { name: "South Blue", side: 1, x: [-207, -147] },
  "west-blue": { name: "West Blue", side: 1, x: [54, 99] },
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

/**
 * Horloge de l'eau : `uWater` va de 0 à `PERIOD` puis repart de 0. Toutes les vagues y font un nombre entier de cycles,
 * si bien que le retour à zéro ne se voit pas, et que les sinus ne travaillent jamais sur de grands nombres
 * (les GPU de téléphone y perdent vite en précision).
 */
const WATER = /* glsl */ `
const float TAU = 6.28318530718;
const float PERIOD = ${WATER_PERIOD.toFixed(1)};
`;

const SEA_FRAGMENT = /* glsl */ `
uniform float uWater;
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uShallow;
uniform vec3 uLine;
uniform vec3 uGlint;
uniform vec3 uSun;
uniform vec3 uSky;
uniform vec3 uBg;
uniform vec3 uOuter;
uniform vec2 uEdge;
uniform vec3 uCam;
uniform vec2 uCalm;
uniform vec3 uBelt;
uniform vec3 uWell;
varying vec3 vWorld;
${NOISE}
${WATER}

// Une vague : crête serrée, creux large. Renvoie sa hauteur, ajoute sa pente à g, son poids à w et sa crête à c.
// « cycles » est le nombre de crêtes qui passent en un point pendant une boucle d'animation : plus la vague est
// longue, plus elle court vite, comme en mer. Elle s'efface quand ses crêtes se resserrent à quelques pixels :
// au dézoom, seules les grandes houles restent, au lieu d'un scintillement.
float wave(vec2 p, vec2 dir, float len, float cycles, float amp, float px, inout vec2 g, inout float w, inout float c){
  float a = amp * (1.0 - smoothstep(0.04, 0.12, px / len));
  float ph = TAU * (dot(p, dir) / len - cycles * uWater / PERIOD);
  float s = 0.5 + 0.5 * sin(ph);
  float e = pow(max(s, 1e-4), 0.6);
  g += a * 1.6 * e * cos(ph) * dir;
  w += a;
  c += a * smoothstep(0.84, 1.0, s);
  return a * (2.0 * s * e - 1.0);
}

// Réseau d'écume : cellules de Voronoï dont chaque germe tourne sur lui-même un nombre entier de fois par boucle.
// Renvoie l'écart entre les deux germes les plus proches : il s'annule sur les arêtes du réseau.
float foamNet(vec2 p){
  vec2 i = floor(p);
  vec2 f = fract(p);
  float d1 = 8.0;
  float d2 = 8.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      float h = hash21(i + g);
      float ph = TAU * (h + (4.0 + floor(hash21(i + g + 57.3) * 5.0)) * uWater / PERIOD);
      float d = length(g + 0.5 + 0.36 * vec2(cos(ph), sin(ph + h * 4.0)) - f);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
    }
  }
  return d2 - d1;
}

void main(){
  vec2 p = vWorld.xz;
  // Les dérivées d'écran ne sont définies qu'en dehors des branches : on les prend d'abord.
  vec2 fw = fwidth(p);
  // Surface d'eau couverte par un pixel, dans la direction où elle est la plus grande.
  float px = max(fw.x, fw.y);
  // Au-dessus d'un lieu englouti, la mer s'ouvre : une eau translucide (posée par createIsland) laisse voir le fond.
  if (distance(p, uWell.xy) < uWell.z) discard;

  vec3 col;
  {
    float lap = TAU * uWater / PERIOD;
    vec2 turn = vec2(cos(lap), sin(lap));

    // Grand Line : la bande d'eau profonde qui traverse la carte d'un bord à l'autre et croise la Red Line au centre.
    // Elle est bordée par les deux Calm Belts ; au-delà, les quatre mers sont plus claires.
    float beltDist = abs(abs(p.y) - uCalm.x);
    float belt = 1.0 - smoothstep(uCalm.y - 0.5, uCalm.y + 0.5, beltDist);
    float grand = 1.0 - smoothstep(uCalm.x - uCalm.y - 0.5, uCalm.x - uCalm.y + 0.5, abs(p.y));
    // Calm Belts : deux bandes sans vent ni courant, où la houle retombe.
    float still = 1.0 - 0.9 * belt;

    // Mise en couleurs par aplats, comme une planche de manga : la profondeur se lit en cinq tons francs, de
    // l'outremer au turquoise, séparés par un liseré clair. Les aplats dérivent très lentement.
    float deep = 0.62 * vnoise(p * 0.021 + turn * 0.25) + 0.38 * vnoise(p * 0.056 - turn.yx * 0.3 + 7.0);
    float steps = clamp(0.3 - 0.27 * grand + 0.52 * deep, 0.0, 1.0) * 5.0;
    float soft = clamp(fwidth(steps) * 1.5, 0.03, 0.5);
    float tone = (floor(steps) + smoothstep(0.5 - soft, 0.5 + soft, fract(steps))) / 5.0;
    col = mix(mix(uDeep, uMid, clamp(tone * 2.0, 0.0, 1.0)), uShallow, clamp(tone * 2.0 - 1.0, 0.0, 1.0));
    float contour = (1.0 - smoothstep(0.0, soft * 1.6, abs(fract(steps) - 0.5))) * (1.0 - smoothstep(0.2, 0.5, soft));
    col = mix(col, uLine, contour * 0.1 * still);

    // Chaque mer a sa teinte : East Blue azur, North Blue indigo, South Blue turquoise, West Blue violette ; et sur
    // Grand Line, le Nouveau Monde tire à peine vers le violet. La Red Line et les Calm Belts cachent les coutures.
    vec3 blue = p.y < 0.0 ? (p.x < 0.0 ? vec3(1.0, 1.04, 1.06) : vec3(0.98, 0.9, 1.2)) : (p.x < 0.0 ? vec3(0.72, 1.2, 0.98) : vec3(1.16, 0.88, 1.14));
    vec3 line = p.x < 0.0 ? vec3(1.0) : vec3(1.08, 0.93, 1.08);
    col *= mix(blue, line, grand);

    // Surface : sept vagues qui se croisent. Deux longues houles traversent la carte et se voient de très haut ; le
    // clapot, plus court, n'apparaît que de près. Deux bruits lents infléchissent les crêtes : jamais de grille.
    vec2 bend = vec2(vnoise(p * 0.07 + turn * 1.3), vnoise(p * 0.07 + 31.7 - turn.yx * 1.3)) - 0.5;
    vec2 q = p + bend * 6.0;
    vec2 sway = vec2(vnoise(p * 0.013 + turn * 0.35 + 3.0), vnoise(p * 0.013 + 53.1 - turn.yx * 0.35)) - 0.5;
    vec2 far = p + sway * 34.0;
    // Par séries : de larges bandes plus actives glissent sur la mer, et le clapot se lève par plaques.
    float surge = 0.55 + 0.45 * sin(TAU * (dot(p, vec2(0.62, 0.78)) / 43.0 - 3.0 * uWater / PERIOD));
    float chop = 0.55 + 0.9 * vnoise(p * 0.03 + turn * 0.5 + 11.0);

    vec2 slopeFar = vec2(0.0);
    float weightFar = 0.0;
    float crestFar = 0.0;
    float hFar = wave(far, vec2( 0.342,  0.940), 70.0, 11.0, 0.55, px, slopeFar, weightFar, crestFar)
               + wave(far, vec2(-0.423,  0.906), 34.0, 16.0, 0.60, px, slopeFar, weightFar, crestFar);
    vec2 slopeNear = vec2(0.0);
    float weightNear = 0.0;
    float crestNear = 0.0;
    // La première vague du clapot domine : ses crêtes, presque parallèles à l'horizon, roulent vers le bas de l'écran.
    float hNear = wave(q, vec2( 0.259,  0.966), 9.0, 30.0, 1.00, px, slopeNear, weightNear, crestNear)
                + wave(q, vec2(-0.643,  0.766), 5.6, 39.0, 0.55, px, slopeNear, weightNear, crestNear)
                + wave(q, vec2( 0.848,  0.530), 3.3, 50.0, 0.30, px, slopeNear, weightNear, crestNear)
                + wave(q, vec2(-0.342,  0.940), 2.0, 64.0, 0.16, px, slopeNear, weightNear, crestNear)
                + wave(q, vec2( 0.600,  0.800), 1.25, 80.0, 0.10, px, slopeNear, weightNear, crestNear);
    // Tant qu'il reste des vagues à l'écran, le relief garde tout son contraste.
    float norm = max(weightFar + weightNear, 0.9);
    float hn = (hFar + hNear * chop) / norm;
    vec2 lean = (slopeFar + slopeNear * chop) / norm;
    vec3 nrm = normalize(vec3(-lean.x * 1.1, 1.0, -lean.y * 1.1));
    vec3 view = normalize(uCam - vWorld);

    // Relief : le versant tourné vers le soleil s'éclaire, l'autre fonce ; la lumière traverse les crêtes, qui
    // virent au turquoise, et les creux s'assombrissent.
    vec3 sunDir = normalize(vec3(-0.63, 0.6, 0.49));
    col *= 1.0 + clamp((dot(nrm, sunDir) - sunDir.y) * 0.9, -0.3, 0.4) * still;
    col = mix(col, uShallow * 1.08, smoothstep(0.1, 0.8, hn) * 0.3 * still);
    col *= 1.0 - 0.2 * smoothstep(0.15, 0.8, -hn) * still;

    // Reflet du ciel : il gagne les versants qui fuient le regard.
    float fresnel = pow(1.0 - clamp(dot(nrm, view), 0.0, 1.0), 3.0);
    col = mix(col, uSky, fresnel * 0.42 * (0.25 + 0.75 * still));

    // Réseau de lumière qui se fait et se défait sous la surface, par plaques, déformé par la houle ; il s'efface au dézoom.
    float cell = px / 4.2;
    float net = (1.0 - smoothstep(0.03 + cell, 0.09 + cell * 2.0, foamNet((q + lean * 1.4) / 4.2))) * (1.0 - smoothstep(0.07, 0.22, cell));
    float patches = smoothstep(0.38, 0.66, vnoise(p * 0.035 + turn * 0.6 + 11.0));
    col = mix(col, uLine, net * patches * 0.14 * still);

    // Traits de crête : un coup de pinceau clair au sommet de chaque vague, coupé en tronçons par un bruit lent.
    // De loin, la mer se calme : les traits s'estompent et l'écume disparaît, il ne reste que les longues houles.
    float crest = clamp((crestFar + crestNear * chop) / norm * 2.2, 0.0, 1.0) * (1.0 - 0.65 * smoothstep(0.3, 0.9, px));
    float cut = smoothstep(0.34, 0.64, vnoise(q * 0.21 + turn * 1.1 + 5.0));
    col = mix(col, uLine, crest * cut * 0.45 * still);

    // Moutons : l'écume blanche coiffe les vagues là où leurs crêtes se rejoignent, et se déchire en lambeaux.
    float capNear = smoothstep(0.47, 0.74, hNear * chop / 2.11 + 0.35 * (vnoise(q * 0.9 + turn * 3.0) - 0.5));
    col = mix(col, uGlint, clamp(capNear * surge, 0.0, 1.0) * 0.8 * still * (1.0 - smoothstep(0.2, 0.55, px)));

    // Éclats de soleil, nets : ils naissent et meurent sur les pentes qui font face au soleil, en scintillant.
    float twinkle = smoothstep(0.35, 0.7, vnoise(q * 2.3 + turn * 9.0));
    float glint = smoothstep(0.9955, 0.9985, dot(nrm, normalize(vec3(-0.32, 1.0, 0.3)))) * (1.0 - smoothstep(0.12, 0.4, px));
    col += uGlint * glint * twinkle * 0.9 * still;

    // Reflet du soleil : une traînée dorée, large et douce, qui suit le regard et que la houle hache.
    float sheen = pow(max(dot(reflect(-normalize(vec3(-0.3, 0.55, -0.78)), nrm), view), 0.0), 22.0);
    col += uSun * sheen * 0.6;
    // Chaleur d'ensemble : la mer garde son bleu, réchauffé d'une pointe d'or ; puis couleurs et contrastes sont relevés.
    col = col * vec3(1.06, 1.01, 0.93) + uSun * 0.025;
    col = clamp(mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, 1.22), 0.0, 1.0);
    col = mix(col, col * col * (3.0 - 2.0 * col), 0.3);

    // Méridiens et parallèles de la carte, vus à travers l'eau : ils ondulent avec la houle.
    vec2 gp = p + lean * 0.5;
    vec2 g50 = abs(fract(gp / 50.0 - 0.5) - 0.5) / (fw / 50.0);
    col = mix(col, uLine, (1.0 - min(min(g50.x, g50.y), 1.0)) * 0.12);

    // Calm Belts : une eau pâle et plate, cernée d'un trait, de chaque côté de Grand Line.
    col = mix(col, uBelt, 0.8 * belt);
    float rim = 1.0 - smoothstep(0.0, max(0.3, px * 1.4), abs(beltDist - uCalm.y));
    col = mix(col, uLine, rim * 0.6);
  }

  // Au nord et au sud, aucune falaise ne ferme la carte : la mer s'y fond dans l'océan du dehors (voir OUTER_FRAGMENT).
  col = mix(uOuter, col, smoothstep(0.0, 34.0, min(p.y - uEdge.x, uEdge.y - p.y)));

  // La mer s'efface dans le lointain ; plus la caméra est haute, plus ce lointain recule.
  float dist = distance(p, uCam.xz);
  col = mix(col, uBg, smoothstep(150.0 + uCam.y * 1.1, 340.0 + uCam.y * 2.0, dist));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

/**
 * Océan du dehors : autour de la carte, une eau sombre et sans vagues qui s'assombrit en s'éloignant jusqu'à la
 * couleur du fond. La carte ne flotte plus dans le noir, et rien n'invite à sortir de ses limites.
 */
const OUTER_FRAGMENT = /* glsl */ `
uniform vec3 uOuter;
uniform vec3 uBg;
uniform vec3 uCam;
uniform vec4 uRect;
varying vec3 vWorld;
void main(){
  vec2 p = vWorld.xz;
  // Distance au rectangle de la carte.
  float away = length(max(max(uRect.xy - p, p - uRect.zw), 0.0));
  vec3 col = mix(uOuter, uBg, smoothstep(0.0, 380.0, away));
  // Même fondu dans le lointain que la mer.
  col = mix(col, uBg, smoothstep(150.0 + uCam.y * 1.1, 340.0 + uCam.y * 2.0, distance(p, uCam.xz)));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

const SHORE_VERTEX = /* glsl */ `
varying vec2 vLocal;
void main(){
  vLocal = position.xz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/**
 * Écume d'une île, dessinée dans son repère : la rive est retracée avec les mêmes sinusoïdes que le sol (voir `Kit.ground`),
 * puis la mer vient lécher la grève et envoie quelques rides vers le large.
 */
const SHORE_FRAGMENT = /* glsl */ `
uniform float uWater;
uniform float uShore;
uniform float uBoost;
uniform float uSeed;
uniform vec3 uAmp;
uniform vec3 uPhase;
uniform vec3 uFoam;
varying vec2 vLocal;
${NOISE}
${WATER}
void main(){
  float a = atan(vLocal.x, vLocal.y + 1e-4);
  float shore = uShore * (1.0 + uAmp.x * sin(2.0 * a + uPhase.x) + uAmp.y * sin(3.0 * a + uPhase.y) + uAmp.z * sin(5.0 * a + uPhase.z));
  // Distance à la rive, vers le large.
  float d = length(vLocal) - shore;
  float t = uWater / PERIOD;
  vec2 turn = vec2(cos(TAU * t), sin(TAU * t));
  // L'écume se déchire en plaques qui dérivent lentement le long de la rive.
  float torn = vnoise(vLocal * 0.8 + turn * 1.6 + uSeed * 40.0);

  // La mer avance et recule sur la grève.
  float tide = 0.5 + 0.5 * sin(TAU * (5.0 * t + uSeed) + 2.0 * a);
  float rim = (1.0 - smoothstep(0.0, 0.25 + 0.55 * tide, d)) * smoothstep(-0.3, 0.0, d);

  // Rides qui s'éloignent de la rive en s'estompant.
  float ph = d / 1.15 - 30.0 * t + uSeed;
  float aa = fwidth(ph);
  float ring = (1.0 - smoothstep(0.05, 0.16 + aa, abs(fract(ph + 0.5) - 0.5))) * (1.0 - smoothstep(0.25, 0.6, aa));
  float reach = smoothstep(0.15, 0.7, d) * (1.0 - smoothstep(0.6, 3.2, d));

  float alpha = rim * (0.3 + 0.45 * torn) + ring * reach * 0.55 * smoothstep(0.25, 0.65, torn);
  gl_FragColor = vec4(uFoam, clamp(alpha * (1.0 + 0.8 * uBoost), 0.0, 1.0));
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
// Les îles modelées sont plus ramassées et plus hautes que les décors génériques : elles peuvent grossir davantage
// (jusqu'à la même emprise, 8,6 unités de rayon), mais gardent un peu plus de mer entre elles.
const islandScale = (id: string, radius: number) => {
  const nearest = NEAREST.get(id) ?? 30;
  return hasIslandModel(id)
    ? clamp((0.42 * nearest) / radius, 0.5, Math.min(1.3, 8.6 / radius))
    : clamp((0.46 * nearest) / radius, 0.5, 1.05);
};

/**
 * Point de la route à un lieu : son centre (le bateau passe sous l'île) ; pour un lieu perché sur la Red Line, la mer à
 * son pied, du côté de la carte.
 */
function routePoint(place: MapPlace): THREE.Vector3 {
  const foot = place.level === "ridge" ? -Math.sign(place.x) * 19 : 0;
  return new THREE.Vector3(place.x + foot, 0.55, place.z);
}

/** Point d'amarrage : sur la rive, du côté d'où vient le bateau (à défaut, côté sud, face à la caméra). */
function dockPoint(place: MapPlace, from?: MapPlace): THREE.Vector3 {
  // Un lieu perché ou englouti n'a pas de rive : le bateau mouille à son pied, ou juste au-dessus.
  if (place.level) return routePoint(place);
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
  const radius = islandRadius(place);
  const reach = radius * islandScale(place.id, radius) * 1.3 + 1.2;
  return new THREE.Vector3(place.x + dx * reach, 0.55, place.z + dz * reach);
}

/**
 * Courbe passant par chaque étape, avec un léger détour entre deux lieux pour éviter les lignes droites.
 * Le bateau passe sous les îles traversées, mais s'arrête sur la rive de la dernière.
 */
function buildRoute(visits: readonly Visit[]): RouteData {
  const stops: RouteStop[] = visits.map((visit) => ({ place: PLACE_BY_ID.get(visit.place)!, chapter: visit.chapter, dist: 0 }));
  if (stops.length < 2) return { curve: null, length: 0, stops };
  const points: THREE.Vector3[] = [];
  stops.forEach((stop, i) => {
    const p = i === stops.length - 1 ? dockPoint(stop.place, stops[i - 1]?.place) : routePoint(stop.place);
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
  /** Écume qui lèche la rive ; absente des décors sans terre. */
  foam: THREE.ShaderMaterial | null;
  halo: THREE.Mesh;
  label: CSS2DObject;
  chip: HTMLElement;
  count: HTMLElement;
  sub: HTMLElement;
  slot: LabelSlot;
  hover: number;
  select: number;
  /** Éclosion du décor quand son modèle arrive après l'île (0 = pas encore là, 1 = en place). */
  grow: number;
  /** État du lieu au chapitre affiché (détruit, ravagé…), et l'aspect déjà appliqué au décor (voir `update`). */
  state: PlaceState | undefined;
  look: string;
  smoke: THREE.Group | null;
}

/**
 * Teinte d'un décor selon l'état du lieu : un voile de cendre, très clair, quand il est détruit (c'est surtout la
 * fumée noire qui le dit, le décor ne doit pas s'assombrir). Un lieu ravagé garde ses couleurs
 * (seule la fumée le signale : voir `makeSmoke`). Ce sont des copies des matériaux communs des îles, faites une fois
 * par état et jamais libérées île par île.
 */
const STATE_TINT: Partial<Record<PlaceState, { lit: string; glow: string }>> = {
  destroyed: { lit: "#ebe3dc", glow: "#c9bcb2" },
};

/** Fumée d'un lieu détruit ou ravagé : nombre de volutes et teinte. */
const SMOKE: Partial<Record<PlaceState, { puffs: number; color: string }>> = {
  destroyed: { puffs: 7, color: "#4d4744" },
  ravaged: { puffs: 4, color: "#8d8782" },
};
const smokeGeometry = new THREE.IcosahedronGeometry(1, 0);
const smokeMaterials = new Map<PlaceState, THREE.Material>();

/**
 * Volutes de fumée au-dessus d'une île (dans son repère) : elles partent de deux ou trois foyers, montent en
 * grossissant puis se dissipent, en boucle (voir `update`).
 */
function makeSmoke(island: Island, id: string, state: PlaceState): THREE.Group | null {
  const spec = SMOKE[state];
  if (!spec) return null;
  let material = smokeMaterials.get(state);
  if (!material) {
    material = new THREE.MeshBasicMaterial({ color: spec.color, transparent: true, opacity: 0.72, depthWrite: false });
    material.userData.shared = true;
    smokeMaterials.set(state, material);
  }
  const group = new THREE.Group();
  const seed = hash(id);
  for (let i = 0; i < spec.puffs; i++) {
    // Un foyer pour deux ou trois volutes, réparti autour du centre de l'île.
    const hearth = i % 3;
    const angle = ((seed % 628) / 100 + hearth * 2.3) % TAU;
    const puff = new THREE.Mesh(smokeGeometry, material);
    puff.userData = { shared: true, x: Math.cos(angle) * island.radius * 0.32, z: Math.sin(angle) * island.radius * 0.32, phase: i / spec.puffs + hearth * 0.13 };
    puff.renderOrder = 5;
    group.add(puff);
  }
  return group;
}
type Bucket = keyof typeof islandMaterials;
const BUCKETS = Object.keys(islandMaterials) as Bucket[];
const stateMaterials = new Map<PlaceState, Record<Bucket, THREE.Material>>();
function materialsFor(state: PlaceState | undefined): Record<Bucket, THREE.Material> {
  const tint = state && STATE_TINT[state];
  if (!state || !tint) return islandMaterials;
  let set = stateMaterials.get(state);
  if (!set) {
    const lit = islandMaterials.lit.clone();
    // La copie d'un matériau ne reprend pas son shader retouché (couleurs relevées, voir kit.ts).
    lit.onBeforeCompile = islandMaterials.lit.onBeforeCompile;
    lit.color.set(tint.lit);
    const glow = islandMaterials.glow.clone();
    glow.color.set(tint.glow);
    const glass = islandMaterials.glass.clone();
    glass.color.set(tint.lit);
    set = { lit, glow, glass };
    for (const material of Object.values(set)) material.userData.shared = true;
    stateMaterials.set(state, set);
  }
  return set;
}
/** Famille (éclairé, lumineux, verre) d'un matériau d'île, quel que soit l'état dont il porte la teinte. */
function bucketOf(material: THREE.Material): Bucket | undefined {
  for (const set of [islandMaterials, ...stateMaterials.values()] as Array<Record<Bucket, THREE.Material>>) {
    const bucket = BUCKETS.find((b) => set[b] === material);
    if (bucket) return bucket;
  }
  return undefined;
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

/**
 * La Red Line : un continent de roche rouge, haut comme une muraille, qui coupe la carte du nord au sud sans la moindre
 * brèche. Il se dresse au centre (Mary Geoise) et sur les deux bords (son autre versant). Là où un lieu s'y perche
 * (Reverse Mountain), il s'abaisse en un replat qui lui sert de socle.
 */
function makeRedLine(): THREE.Group {
  const k = new Kit(42);
  const ridges = PLACES.filter((place) => place.level === "ridge");
  const wells = PLACES.filter((place) => place.level === "deep");
  const rock = () => RED_ROCK[Math.floor(k.rand() * RED_ROCK.length)];
  RED_LINE_X.forEach((x, wall) => {
    // Le versant du centre, que la route longe des deux côtés, est le plus large.
    const half = x === 0 ? 13 : 11;
    for (let z = RED_LINE_Z[0]; z <= RED_LINE_Z[1]; z += 4.5) {
      // Rivage irrégulier : la largeur du massif ondule le long de la ligne.
      const w = half * (1 + 0.16 * Math.sin(z * 0.09 + wall * 2.1) + 0.1 * Math.sin(z * 0.27 + wall));
      const h = 10 + k.rand() * 4.5;
      const cx = x + (k.rand() - 0.5) * 2;
      // Des blocs taillés à pans (troncs de pyramide), tournés chacun un peu autrement.
      const turn = () => Math.PI / 4 + (k.rand() - 0.5) * 0.6;
      if (ridges.some((place) => Math.abs(place.x - x) < 6 && Math.abs(z - place.z) < 11)) {
        // Le socle d'un lieu perché : un replat large, à sa hauteur.
        k.cyl(w * 1.25, w * 1.5, RIDGE_LIFT + 0.6, rock(), { x, y: -0.6, z, ry: turn(), jitter: 0.1 }, 4);
        continue;
      }
      // Un socle large, un étage plus étroit coiffé d'un plateau clair, et des contreforts qui tombent dans la mer.
      const ux = cx + (k.rand() - 0.5) * w * 0.3;
      k.cyl(w, w * 1.41, 4.5 + k.rand() * 3, rock(), { x: cx, y: -0.6, z, ry: turn(), jitter: 0.1 }, 4);
      k.cyl(w * 0.62, w * 0.92, h, rock(), { x: ux, y: -0.6, z, ry: turn(), jitter: 0.1 }, 4);
      k.cyl(w * 0.52, w * 0.6, 1, RED_PLATEAU, { x: ux, y: h - 0.85, z, ry: turn() }, 4);
      for (const side of [-1, 1]) {
        // Les Red Lines des bords sont les limites de la carte : rien ne déborde au-delà.
        if (side === Math.sign(x)) continue;
        const r = 2.8 + k.rand() * 2.4;
        const at = { x: cx + side * (w * 0.95 + k.rand() * 1.5), y: -0.6, z: z + (k.rand() - 0.5) * 4, ry: k.rand() * TAU, jitter: 0.1 };
        const height = 2.5 + k.rand() * 4;
        // Pas de contrefort au-dessus d'un lieu englouti : on verrait son dessous à travers l'eau.
        if (wells.some((place) => Math.hypot(place.x - at.x, place.z - at.z) < r + 12)) continue;
        k.cyl(r * 0.5, r, height, rock(), at, 5);
      }
    }
  });
  return k.build();
}

export class WorldView implements MapView {
  readonly scene = new THREE.Scene();
  readonly overlay: HTMLElement;

  private readonly host: StageHost;
  private readonly labels = new CSS2DRenderer();
  private readonly raycaster = new THREE.Raycaster();
  private readonly seaUniforms: Record<string, THREE.IUniform>;
  /** Horloge de l'eau, partagée par la mer et l'écume des îles (voir `WATER_PERIOD`). */
  private readonly waterTime: THREE.IUniform<number> = { value: WATER_START };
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
  private readonly regionLabels: Array<{ region: Region; obj: CSS2DObject; el: HTMLElement; fixed: boolean }> = [];
  private readonly islands = new Map<string, IslandEntry>();
  private readonly textures: THREE.Texture[] = [];
  private readonly haloTexture: THREE.CanvasTexture;
  private routeGeometry: THREE.TubeGeometry | null = null;
  private route: RouteData = { curve: null, length: 0, stops: [] };

  private chapter = 0;
  private shipDist = 0;
  private targetDist = 0;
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
  /** Recul qui montre toute la carte, pour la taille d'écran courante (0 = à recalculer). */
  /** Cadrage de la carte entière pour l'orientation courante de la caméra (voir `mapFit`). */
  private fitted: { key: string; center: THREE.Vector3; distance: number } | null = null;
  private readonly probe = new THREE.PerspectiveCamera();
  /** De 0 (vue rapprochée) à 1 (carte entière) : les étiquettes s'allègent avec le recul. */
  private zoomOut = 0;
  private shipYaw = 0;
  private width = 1;
  private height = 1;

  constructor(host: StageHost) {
    this.host = host;
    this.overlay = this.labels.domElement;
    this.overlay.className = "cm-overlay";

    // Fond : le bleu nuit vers lequel l'océan du dehors s'assombrit, plutôt qu'un noir qui découperait la carte.
    const bg = new THREE.Color("#04102a");
    this.scene.background = bg;

    // Plein soleil, en lumière blanche : les îles, la Red Line et les navires gardent leurs vraies couleurs (pas de
    // filtre chaud sur les décors). La chaleur du soleil ne se lit que sur la mer, dans son shader.
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x7f9cc4, 1.5));
    const sun = new THREE.DirectionalLight(0xffffff, 2.5);
    sun.position.set(-90, 85, 70);
    this.scene.add(sun);
    const rim = new THREE.DirectionalLight(0xffffff, 0.45);
    rim.position.set(60, 40, -90);
    this.scene.add(rim);

    // Mer.
    this.seaUniforms = {
      uWater: this.waterTime,
      uDeep: { value: new THREE.Color("#0a38a6") },
      uMid: { value: new THREE.Color("#0b82ea") },
      uShallow: { value: new THREE.Color("#2bdfe6") },
      uLine: { value: new THREE.Color("#c9f3ff") },
      uGlint: { value: new THREE.Color("#fff6dc") },
      uSun: { value: new THREE.Color("#ffc878") },
      uSky: { value: new THREE.Color("#b5e2ff") },
      uBg: { value: bg },
      uOuter: { value: new THREE.Color("#0a2f7c") },
      uEdge: { value: new THREE.Vector2(MAP_MIN.z, MAP_MAX.z) },
      uCam: { value: new THREE.Vector3() },
      uCalm: { value: new THREE.Vector2(CALM_BELT.z, CALM_BELT.half) },
      uBelt: { value: new THREE.Color("#1cc4ae") },
      uWell: { value: new THREE.Vector3() },
    };
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(MAP_MAX.x - MAP_MIN.x, MAP_MAX.z - MAP_MIN.z).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({ uniforms: this.seaUniforms, vertexShader: WORLD_VERTEX, fragmentShader: SEA_FRAGMENT }),
    );
    sea.position.set((MAP_MIN.x + MAP_MAX.x) / 2, 0, (MAP_MIN.z + MAP_MAX.z) / 2);
    this.scene.add(sea);

    // Océan du dehors : une grande nappe trouée à l'emplacement de la carte (rien ne passe sous la mer, qui s'ouvre
    // au-dessus de l'île des Hommes-Poissons). ShapeGeometry se dessine dans le plan XY : y vaut ici -z.
    const reach = 3000;
    const outline = new THREE.Shape([new THREE.Vector2(-reach, -reach), new THREE.Vector2(reach, -reach), new THREE.Vector2(reach, reach), new THREE.Vector2(-reach, reach)]);
    outline.holes.push(
      new THREE.Path([
        new THREE.Vector2(MAP_MIN.x + 1, -MAP_MAX.z + 1),
        new THREE.Vector2(MAP_MIN.x + 1, -MAP_MIN.z - 1),
        new THREE.Vector2(MAP_MAX.x - 1, -MAP_MIN.z - 1),
        new THREE.Vector2(MAP_MAX.x - 1, -MAP_MAX.z + 1),
      ]),
    );
    const outer = new THREE.Mesh(
      new THREE.ShapeGeometry(outline).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms: {
          uOuter: this.seaUniforms.uOuter,
          uBg: this.seaUniforms.uBg,
          uCam: this.seaUniforms.uCam,
          uRect: { value: new THREE.Vector4(MAP_MIN.x, MAP_MIN.z, MAP_MAX.x, MAP_MAX.z) },
        },
        vertexShader: WORLD_VERTEX,
        fragmentShader: OUTER_FRAGMENT,
      }),
    );
    outer.position.y = -0.08;
    this.scene.add(outer);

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
      const material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: ROUTE_VERTEX,
        fragmentShader: ROUTE_FRAGMENT,
        transparent: true,
        depthWrite: false,
        depthTest: !overIslands,
        blending: THREE.AdditiveBlending,
      });
      this.routeUniforms.push(uniforms);
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
      mesh.visible = false;
      mesh.frustumCulled = false;
      mesh.renderOrder = 3;
      this.routeMeshes.push(mesh);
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
    for (const region of Object.keys(REGION_LABELS) as Region[]) {
      const { name, at } = REGION_LABELS[region];
      for (const fixed of at ?? [undefined]) {
        const el = document.createElement("div");
        el.className = "cm-region";
        el.textContent = name;
        el.dataset.on = "false";
        const obj = new CSS2DObject(el);
        if (fixed) obj.position.set(fixed[0], 0, fixed[1]);
        this.scene.add(obj);
        this.regionLabels.push({ region, obj, el, fixed: fixed !== undefined });
      }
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
    c.maxDistance = this.mapFit().distance;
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
    this.fitted = null;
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
    // Lieux hors de la route : ils apparaissent quand le navire atteint l'escale où le lecteur les découvre.
    for (const place of PLACES) {
      if (place.seen === undefined || place.seen > chapter || wanted.has(place.id)) continue;
      let dist = 0;
      for (const stop of stops) if (stop.chapter <= place.seen) dist = stop.dist;
      wanted.set(place.id, dist);
    }
    for (const [id, dist] of wanted) {
      const entry = this.islands.get(id) ?? this.createIsland(PLACE_BY_ID.get(id)!);
      entry.alive = true;
      entry.firstDist = dist;
    }
    for (const entry of this.islands.values()) if (!wanted.has(entry.place.id)) entry.alive = false;

    this.currentId = stops.length ? stops[stops.length - 1].place.id : null;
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
    // Un lieu perché sur la Red Line se regarde d'un peu plus loin : il dépasse de toute la hauteur de son socle.
    this.host.flyTo(new THREE.Vector3(place.x, 0, place.z), place.level === "ridge" ? 66 : 46);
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
    // Vue plus verticale que la vue de voyage : les lieux visités, cadrés au plus près dans la place libre.
    const pad = 24;
    const min = new THREE.Vector3(Math.max(minX - pad, MAP_MIN.x - MAP_MARGIN), 0, Math.max(minZ - pad, MAP_MIN.z - MAP_MARGIN));
    const max = new THREE.Vector3(Math.min(maxX + pad, MAP_MAX.x + MAP_MARGIN), 0, Math.min(maxZ + pad, MAP_MAX.z + MAP_MARGIN));
    const { center, distance } = this.fit(min, max, OVERVIEW_DIRECTION);
    this.follow = false;
    this.host.flyTo(center, distance, 1.1, undefined, OVERVIEW_DIRECTION);
  }

  /**
   * Cadrage du rectangle de mer entre `min` et `max`, vu depuis `direction` : le recul minimal qui le garde dans la
   * zone libre de l'écran (`viewBox`), et le point à viser pour qu'il s'y trouve centré : la perspective allonge
   * le premier plan, viser le milieu du rectangle le ferait glisser vers le bas. Avec `depthOnly`, seule sa
   * hauteur à l'écran compte.
   */
  private frame(min: THREE.Vector3, max: THREE.Vector3, direction: THREE.Vector3, depthOnly = false): { center: THREE.Vector3; distance: number } {
    const corners: THREE.Vector3[] = [];
    for (const y of [0, WALL_TOP]) for (const x of [min.x, max.x]) for (const z of [min.z, max.z]) corners.push(new THREE.Vector3(x, y, z));
    const probe = this.probe;
    probe.fov = this.host.camera.fov;
    probe.aspect = this.width / Math.max(1, this.height);
    // Même décalage d'axe que la caméra (voir Stage.applyInsets).
    const view = this.host.camera.view;
    probe.view = view && { ...view };
    const box = this.viewBox();
    probe.near = 1;
    probe.far = 4000;
    probe.updateProjectionMatrix();
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(probe.fov) / 2);
    const center = new THREE.Vector3();
    const point = new THREE.Vector3();
    const right = new THREE.Vector3();
    // « Vers le haut de l'écran », au sol.
    const ahead = new THREE.Vector3(-direction.x, 0, -direction.z);
    if (ahead.lengthSq() < 1e-6) ahead.set(0, 0, -1);
    ahead.normalize();
    const fits = (distance: number) => {
      center.copy(min).add(max).multiplyScalar(0.5).setY(0);
      for (let pass = 0; ; pass++) {
        probe.position.copy(center).addScaledVector(direction, distance);
        probe.lookAt(center);
        probe.updateMatrixWorld();
        let left = Infinity;
        let rightmost = -Infinity;
        let bottom = Infinity;
        let top = -Infinity;
        for (const corner of corners) {
          point.copy(corner).project(probe);
          left = Math.min(left, point.x);
          rightmost = Math.max(rightmost, point.x);
          bottom = Math.min(bottom, point.y);
          top = Math.max(top, point.y);
        }
        if (pass === 3) {
          return (depthOnly || (left >= box.left && rightmost <= box.right)) && bottom >= box.bottom && top <= box.top;
        }
        // Recentre : le point visé glisse au sol jusqu'à ce que le rectangle soit au milieu de la zone libre.
        right.setFromMatrixColumn(probe.matrixWorld, 0).setY(0).normalize();
        const dx = depthOnly ? 0 : ((left + rightmost) / 2 - (box.left + box.right) / 2) * tanHalf * distance * probe.aspect;
        const dy = (((bottom + top) / 2 - (box.bottom + box.top) / 2) * tanHalf * distance) / Math.max(0.3, direction.y);
        center.addScaledVector(right, dx).addScaledVector(ahead, dy);
      }
    };
    let near = 60;
    let far = MAX_DISTANCE;
    if (!fits(near)) {
      for (let i = 0; i < 16; i++) {
        const mid = (near + far) / 2;
        if (fits(mid)) far = mid;
        else near = mid;
      }
    } else far = near;
    // Le dernier essai n'est pas forcément celui retenu : on recale le point visé sur le recul final.
    fits(far);
    return { center: center.clone(), distance: far };
  }

  /** Zone de l'écran que l'interface laisse libre, moins une marge, en coordonnées normalisées (de -1 à 1). */
  private viewBox() {
    const { top, right, bottom, left } = this.host.insets;
    const width = Math.max(1, this.width);
    const height = Math.max(1, this.height);
    return { left: -0.95 + (2 * left) / width, right: 0.95 - (2 * right) / width, bottom: -0.94 + (2 * bottom) / height, top: 0.94 - (2 * top) / height };
  }

  /** Cadrage entier ; sur un écran trop étroit pour cela, cadrage du nord au sud : on parcourt alors d'ouest en est. */
  private fit(min: THREE.Vector3, max: THREE.Vector3, direction: THREE.Vector3) {
    const whole = this.frame(min, max, direction);
    return whole.distance < MAX_DISTANCE - 1 ? whole : this.frame(min, max, direction, true);
  }

  /**
   * Cadrage de la carte entière, d'une Red Line à l'autre, pour l'orientation courante de la caméra : son recul est
   * le recul maximal permis. Recalculé seulement quand la caméra tourne ou que l'écran change de forme.
   */
  private mapFit() {
    const direction = this.host.camera.position.clone().sub(this.host.controls.target);
    if (direction.lengthSq() < 1e-6) direction.copy(OVERVIEW_DIRECTION);
    // Orientation arrondie : le cadrage ne tremble pas pendant que la caméra tourne.
    direction.normalize().multiplyScalar(200).round();
    const key = `${direction.x}|${direction.y}|${direction.z}`;
    if (this.fitted?.key !== key) {
      const margin = new THREE.Vector3(MAP_MARGIN, 0, MAP_MARGIN);
      this.fitted = { key, ...this.fit(MAP_MIN.clone().sub(margin), MAP_MAX.clone().add(margin), direction.normalize()) };
    }
    return this.fitted;
  }

  /* --- Îles --------------------------------------------------------------- */

  private createIsland(place: MapPlace): IslandEntry {
    const island = buildIsland(place);
    const base = islandScale(place.id, island.radius);
    const root = new THREE.Group();
    // Un lieu perché se pose sur le replat de la Red Line ; un lieu englouti repose sous la surface, que l'on voit à
    // travers une fenêtre d'eau translucide (la mer s'y efface : voir `uWell`).
    const lift = place.level === "ridge" ? RIDGE_LIFT : 0;
    root.position.set(place.x, lift, place.z);
    if (place.level === "deep") {
      // Vu de biais, le fond paraît décalé vers le sud : l'île, réduite, est posée un peu au nord pour rester dans la fenêtre.
      const sunk = new THREE.Group();
      sunk.scale.setScalar(SUNK_SCALE);
      sunk.position.set(0, -(island.top * SUNK_SCALE + 0.4), -island.radius * 0.45);
      sunk.add(island.group);
      root.add(sunk);
      const lid = new THREE.Mesh(
        new THREE.CircleGeometry(island.radius * WELL_RADIUS * 1.02, 48).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: "#1263bd", transparent: true, opacity: 0.42, depthWrite: false }),
      );
      lid.position.y = 0.02;
      lid.renderOrder = 2;
      root.add(lid);
    } else {
      root.add(island.group);
    }

    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: this.haloTexture,
        // Un lagon turquoise autour de chaque île.
        color: "#2fe6c2",
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    halo.scale.setScalar(island.radius * 3.4);
    halo.position.y = 0.05;
    root.add(halo);

    // Écume : la mer lèche la rive et envoie quelques rides vers le large. La terre la recouvre côté île (test de profondeur).
    let foam: THREE.ShaderMaterial | null = null;
    const coast = place.level ? null : island.coast;
    if (coast) {
      foam = new THREE.ShaderMaterial({
        uniforms: {
          uWater: this.waterTime,
          uShore: { value: coast.radius },
          uAmp: { value: new THREE.Vector3(...coast.amp) },
          uPhase: { value: new THREE.Vector3(...coast.phase) },
          uFoam: { value: FOAM },
          // Chaque île a son propre rythme : les rides ne partent pas toutes en même temps.
          uSeed: { value: (hash(place.id) % 997) / 997 },
          uBoost: { value: 0 },
        },
        vertexShader: SHORE_VERTEX,
        fragmentShader: SHORE_FRAGMENT,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const band = new THREE.Mesh(
        new THREE.RingGeometry(
          coast.radius * 0.7,
          coast.radius * (1 + coast.amp[0] + coast.amp[1] + coast.amp[2]) + SHORE_REACH,
          72,
          1,
        ).rotateX(-Math.PI / 2),
        foam,
      );
      band.position.y = 0.06;
      band.renderOrder = 1;
      root.add(band);
    }

    const ringMaterial = new THREE.MeshBasicMaterial({ color: "#cfeaff", transparent: true, opacity: 0.16, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(island.radius * 1.08, island.radius * 1.22, 56).rotateX(-Math.PI / 2), ringMaterial);
    ring.position.y = 0.08;
    ring.renderOrder = 4;
    root.add(ring);

    const height = place.level === "deep" ? 2 : (island.top + 1.5) * base;
    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(island.radius * base * 1.05, island.radius * base * 1.05, height, 12),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hit.position.set(place.x, lift + height / 2, place.z);
    hit.userData.id = place.id;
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
      foam,
      halo,
      label,
      chip,
      count,
      sub,
      slot: { el: chip, world: label.position, priority: 0, wanted: false },
      hover: 0,
      select: 0,
      grow: island.pending ? 0 : 1,
      state: undefined,
      look: "",
      smoke: null,
    };
    this.islands.set(place.id, entry);
    return entry;
  }

  private removeIsland(entry: IslandEntry) {
    entry.island.cancel();
    this.scene.remove(entry.root, entry.hit, entry.label);
    disposeTree(entry.root);
    entry.hit.geometry.dispose();
    (entry.hit.material as THREE.Material).dispose();
    this.islands.delete(entry.place.id);
    if (entry.place.level === "deep") (this.seaUniforms.uWell.value as THREE.Vector3).setZ(0);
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
      entry.sub.textContent = `Ch. ${firstVisit(id)}`;
      entry.state = placeStateAt(id, chapter);
      entry.chip.dataset.state = entry.state ?? "";
      // À égalité, les escales où l'on a rencontré le plus de monde gardent leur nom : ce sont les grandes étapes.
      entry.slot.priority = (active ? 1000 : 0) + (hover ? 800 : 0) + (id === this.currentId ? 600 : 0) + met * 10 + entry.firstDist * 0.002;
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
      // Portrait du personnage ; ses initiales prennent le relais si l'image est introuvable.
      const portrait = new Image(96, 96);
      portrait.alt = "";
      portrait.decoding = "async";
      portrait.draggable = false;
      portrait.addEventListener("error", () => {
        portrait.remove();
        chip.textContent = initials(name);
      });
      portrait.src = portraitUrl(character.id);
      chip.append(portrait);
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
    return hit ? (this.islands.get(hit.object.userData.id) ?? null) : null;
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

  update(dt: number, time: number) {
    const camera = this.host.camera;
    const reduced = this.host.reducedMotion;
    // L'horloge de l'eau reboucle (voir WATER_PERIOD). Elle avance de dt et non de `time` : changer de vitesse ne fait pas sauter la mer.
    this.waterTime.value = (this.waterTime.value + dt * (reduced ? WATER_CALM : 1)) % WATER_PERIOD;
    (this.seaUniforms.uCam.value as THREE.Vector3).copy(camera.position);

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
    // La vue ne sort pas de la carte : le point visé s'arrête là où le bord de l'écran atteint celui de la carte
    // (plus la caméra recule, moins il a de champ), et la caméra le suit.
    const controls = this.host.controls;
    const target = controls.target;
    const fit = this.mapFit();
    controls.maxDistance = fit.distance;
    const reach = camera.position.distanceTo(target);
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * reach;
    // Seule compte la zone que l'interface laisse libre : le point visé en occupe le milieu.
    const { top, right, bottom, left } = this.host.insets;
    const halfX = half * camera.aspect * Math.max(0.2, 1 - (left + right) / Math.max(1, this.width));
    const halfZ = (half / Math.max(0.3, (camera.position.y - target.y) / Math.max(reach, 1e-3))) * Math.max(0.2, 1 - (top + bottom) / Math.max(1, this.height));
    const before = target.clone();
    const span = (low: number, high: number, value: number, view: number) =>
      high - low + 2 * MAP_MARGIN <= 2 * view ? (low + high) / 2 : clamp(value, low - MAP_MARGIN + view, high + MAP_MARGIN - view);
    target.set(span(MAP_MIN.x, MAP_MAX.x, target.x, halfX), 0, span(MAP_MIN.z, MAP_MAX.z, target.z, halfZ));
    // Au recul maximal, c'est la carte entière qui est cadrée : le point visé rejoint celui de ce cadrage.
    const whole = smoothstep(0.8, 1, reach / fit.distance);
    target.x += (fit.center.x - target.x) * whole;
    target.z += (fit.center.z - target.z) * whole;
    this.zoomOut = smoothstep(0.35, 0.8, reach / fit.distance);
    camera.position.x += target.x - before.x;
    camera.position.z += target.z - before.z;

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
      // La fenêtre d'eau d'un lieu englouti s'ouvre avec lui.
      if (entry.place.level === "deep") {
        (this.seaUniforms.uWell.value as THREE.Vector3).set(entry.place.x, entry.place.z, entry.root.visible ? entry.island.radius * WELL_RADIUS * s : 0);
      }
      // Le décor prend la teinte de l'état du lieu ; à refaire quand son modèle 3D arrive après coup.
      const look = `${entry.state ?? ""}|${entry.island.pending}`;
      if (look !== entry.look) {
        entry.look = look;
        const materials = materialsFor(entry.state);
        entry.island.group.traverse((object) => {
          const mesh = object as THREE.Mesh;
          const bucket = mesh.isMesh && !Array.isArray(mesh.material) ? bucketOf(mesh.material) : undefined;
          if (bucket) mesh.material = materials[bucket];
        });
        if (entry.smoke) entry.root.remove(entry.smoke);
        entry.smoke = entry.state && !entry.place.level ? makeSmoke(entry.island, entry.place.id, entry.state) : null;
        if (entry.smoke) entry.root.add(entry.smoke);
      }
      if (entry.smoke) {
        const top = entry.island.top;
        for (const puff of entry.smoke.children) {
          // Chaque volute monte, grossit puis se dissipe ; sans mouvement demandé, elle reste figée à mi-course.
          const t = reduced ? puff.userData.phase % 1 : (time * 0.16 + puff.userData.phase) % 1;
          puff.position.set(puff.userData.x + t * 1.6, top * (0.55 + 0.75 * t), puff.userData.z - t * 0.8);
          puff.scale.setScalar(Math.sin(Math.PI * t) ** 0.6 * (0.5 + 0.9 * t));
        }
      }
      if (entry.grow < 1 && !entry.island.pending) {
        entry.grow = Math.min(1, entry.grow + dt * 2.6);
        entry.island.group.scale.setScalar(Math.max(0.001, easeOutBack(entry.grow)));
      }
      const hoverTarget = entry.place.id === this.hovered || entry.place.id === highlighted ? 1 : 0;
      entry.hover = damp(entry.hover, hoverTarget, 14, dt);
      entry.select = damp(entry.select, entry.place.id === selected ? 1 : 0, 10, dt);
      const pulse = reduced ? 0 : Math.sin(time * 2.2) * 0.05;
      entry.ringMaterial.color.copy(entry.select > 0.5 ? GOLD : FOAM);
      entry.ringMaterial.opacity = 0.14 + 0.4 * entry.hover + (0.55 + pulse) * entry.select;
      entry.ring.scale.setScalar(1 + 0.04 * entry.hover + 0.07 * entry.select);
      // L'écume s'avive quand l'île est survolée ou sélectionnée.
      if (entry.foam) entry.foam.uniforms.uBoost.value = 0.5 * entry.hover + 0.8 * entry.select;
      entry.halo.visible = entry.root.visible;
      entry.label.visible = entry.scale > 0.6;
      entry.slot.wanted = entry.label.visible;
    }

    // Noms des régions : près des lieux visités de chaque région.
    for (const { region, obj, el, fixed } of this.regionLabels) {
      const visited = [...this.islands.values()].filter((e) => e.alive && e.scale > 0.6 && e.place.region === region);
      el.dataset.on = String(visited.length > 0);
      obj.visible = visited.length > 0;
      if (visited.length && !fixed) {
        const { side, x: span } = REGION_LABELS[region];
        const x = clamp(visited.reduce((sum, e) => sum + e.place.x, 0) / visited.length, span[0], span[1]);
        const z = side * Math.max(...visited.map((e) => side * e.place.z)) + side * 17;
        obj.position.set(x, 0, z);
      }
    }

    // Les étiquettes ne se chevauchent pas : on n'y touche que dix fois par seconde. Une étiquette gênée se replie
    // en simple point, et plus la caméra recule, plus chaque nom réclame d'air : de loin, seuls restent écrits la
    // position de l'équipage et les grandes étapes.
    if (time - this.lastDeclutter > 0.1) {
      this.lastDeclutter = time;
      const far = String(this.zoomOut > 0.5);
      if (this.overlay.dataset.far !== far) this.overlay.dataset.far = far;
      declutter([...this.islands.values()].map((e) => e.slot), camera, this.width, this.height, {
        compact: true,
        pad: [4 + 18 * this.zoomOut, 3 + 9 * this.zoomOut],
      });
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
        if (!m.userData.shared) m.dispose();
      }
    });
    for (const texture of this.textures) texture.dispose();
    this.overlay.remove();
  }
}
