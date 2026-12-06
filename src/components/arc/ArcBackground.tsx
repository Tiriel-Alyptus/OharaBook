"use client";

import { useEffect, useRef } from "react";
import type * as ThreeNS from "three";
import { themeOfArc, type ArcTheme, type ParticleKind } from "./themes";

type Three = typeof ThreeNS;
type Rgb = [number, number, number];

/** Fond animé plein écran (Three.js) dont l'ambiance suit l'arc actif. */
export function ArcBackground({ arcId }: { arcId: string }) {
  const apiRef = useRef<{ setTheme: (theme: ArcTheme) => void } | null>(null);
  const themeRef = useRef<ArcTheme>(themeOfArc(arcId));

  // Changement d'arc : on vise la nouvelle ambiance (transition douce dans la boucle de rendu).
  useEffect(() => {
    themeRef.current = themeOfArc(arcId);
    apiRef.current?.setTheme(themeRef.current);
  }, [arcId]);

  useEffect(() => {
    // Le conteneur est ajouté directement au <body> : un ancêtre animé (transform)
    // casserait le `position: fixed`.
    const host = document.createElement("div");
    host.setAttribute("aria-hidden", "true");
    Object.assign(host.style, { position: "fixed", inset: "0", zIndex: "-1", pointerEvents: "none" });
    // Couche de secours sous le canvas : dégradé CSS affiché avant Three.js et sans WebGL.
    const fallback = document.createElement("div");
    Object.assign(fallback.style, { position: "absolute", inset: "0" });
    setFallback(fallback, themeRef.current);
    host.appendChild(fallback);
    document.body.appendChild(host);
    // Le fond opaque du <body> recouvrirait le canvas (z-index négatif) : <html> garde le fond de page.
    const previousBackground = document.body.style.background;
    document.body.style.background = "transparent";

    let disposed = false;
    let stop = () => {};
    import("three")
      .then((three) => {
        if (disposed) return;
        stop = start(three, host, fallback, themeRef.current, apiRef);
      })
      .catch(() => {
        /* Sans WebGL ou sans le module : le dégradé CSS reste affiché. */
      });

    return () => {
      disposed = true;
      stop();
      host.remove();
      document.body.style.background = previousBackground;
    };
  }, []);

  return null;
}

function setFallback(layer: HTMLElement, theme: ArcTheme) {
  layer.style.background = `linear-gradient(to top, ${theme.sky[0]}, ${theme.sky[1]})`;
  layer.style.filter = `brightness(${theme.dark})`;
}

const hex = (h: string): Rgb => {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const SHAPES: Record<ParticleKind, number> = { dot: 0, bubble: 1, petal: 2, streak: 3 };

/** Valeurs interpolées d'une ambiance à l'autre. */
interface State {
  ocean: number;
  dunes: number;
  clouds: number;
  dark: number;
  speed: number;
  size: number;
  density: number;
  vx: number;
  vy: number;
  wobble: number;
  twinkle: number;
  bottom: Rgb;
  top: Rgb;
  glow: Rgb;
  pcolor: Rgb;
}

const NUM_KEYS = ["ocean", "dunes", "clouds", "dark", "speed", "size", "density", "vx", "vy", "wobble", "twinkle"] as const;
const COLOR_KEYS = ["bottom", "top", "glow", "pcolor"] as const;

const toState = (t: ArcTheme): State => ({
  ocean: t.ocean,
  dunes: t.dunes,
  clouds: t.clouds,
  dark: t.dark,
  speed: t.speed,
  size: t.particles.size,
  density: t.particles.density,
  vx: t.particles.vel[0],
  vy: t.particles.vel[1],
  wobble: t.particles.wobble,
  twinkle: t.particles.twinkle,
  bottom: hex(t.sky[0]),
  top: hex(t.sky[1]),
  glow: hex(t.glow),
  pcolor: hex(t.particles.color),
});

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

/** Ciel + nuages + océan + dunes : trois décors dosés par des poids. */
const BG_FRAG = /* glsl */ `
varying vec2 vUv;
uniform float uTime;
uniform vec2 uRes;
uniform vec3 uBottom;
uniform vec3 uTop;
uniform vec3 uGlow;
uniform float uOcean;
uniform float uDunes;
uniform float uClouds;
uniform float uDark;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.02; a *= 0.5; }
  return v;
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  float t = uTime;

  vec3 col = mix(uBottom, uTop, smoothstep(0.0, 1.0, uv.y));

  // Nuages
  float c = fbm(p * vec2(1.6, 2.6) + vec2(t * 0.05, 0.0) + fbm(p * 2.0 + t * 0.03) * 0.6);
  float cm = smoothstep(0.42, 0.85, c) * uClouds * (0.25 + 0.75 * smoothstep(0.05, 0.9, uv.y));
  col = mix(col, uGlow, cm * 0.55);

  // Lueur d'horizon
  col += uGlow * 0.18 * exp(-abs(uv.y - 0.36) * 6.0);

  // Océan
  float horizon = 0.34;
  float wave = sin(p.x * 9.0 + t * 0.9 + sin(p.y * 30.0) * 0.5) * 0.004
             + sin(p.x * 23.0 - t * 1.3) * 0.002
             + (fbm(vec2(p.x * 6.0, p.y * 40.0 + t * 0.4)) - 0.5) * 0.012;
  float om = smoothstep(horizon + wave + 0.004, horizon + wave - 0.004, uv.y) * uOcean;
  float depth = smoothstep(0.0, horizon, uv.y);
  vec3 sea = mix(uBottom * 0.35, mix(uBottom, uTop, 0.35) * 0.8, depth);
  float sparkle = pow(fbm(vec2(p.x * 20.0 + t * 0.4, uv.y * 90.0)), 3.0) * depth * 0.9;
  sea += uGlow * sparkle;
  sea += uGlow * 0.22 * exp(-pow((p.x - aspect * 0.5) * 2.5, 2.0)) * depth;
  col = mix(col, sea, om);

  // Dunes : trois crêtes, de la plus lointaine à la plus proche
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float h = 0.31 - fi * 0.055
            + (fbm(vec2(p.x * (1.1 + fi * 0.5) + fi * 7.0 + t * 0.012 * (1.0 + fi), fi * 3.0)) - 0.5) * (0.24 - fi * 0.05);
    float m = smoothstep(h + 0.003, h - 0.003, uv.y);
    vec3 dc = mix(uGlow * 0.9, uBottom * 0.5, fi / 2.0);
    col = mix(col, dc, m * uDunes);
  }

  float vig = smoothstep(1.15, 0.25, length((uv - 0.5) * vec2(aspect * 0.7, 1.0)));
  col *= uDark * (0.6 + 0.4 * vig);
  gl_FragColor = vec4(col, 1.0);
}`;

const P_VERT = /* glsl */ `
attribute vec4 aSeed;
attribute float aAng;
uniform float uTime;
uniform vec2 uOffset;
uniform float uSize;
uniform float uDensity;
uniform float uWobble;
uniform float uTwinkle;
varying float vAlpha;
varying float vAng;
void main() {
  float s = 0.35 + aSeed.z * 0.9;
  vec2 pos = fract(aSeed.xy + uOffset * s);
  pos.x += sin(uTime * (0.6 + aSeed.z * 1.4) + aSeed.x * 30.0) * uWobble * 0.03;
  float tw = mix(1.0, 0.5 + 0.5 * sin(uTime * (1.0 + aSeed.z * 3.0) + aSeed.y * 40.0), uTwinkle);
  // Fondu aux bords pour éviter l'apparition brutale lors du bouclage.
  float edge = smoothstep(0.0, 0.06, pos.y) * smoothstep(1.0, 0.94, pos.y);
  vAlpha = tw * edge * (0.35 + aSeed.z * 0.65);
  vAng = aAng;
  gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = aSeed.w > uDensity ? 0.0 : uSize * (0.45 + aSeed.z);
}`;

const P_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uShape;
uniform float uAlpha;
varying float vAlpha;
varying float vAng;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  float a;
  if (uShape < 0.5) {
    a = smoothstep(0.5, 0.0, length(q));
    a *= a;
  } else if (uShape < 1.5) {
    float r = length(q) * 2.0;
    a = smoothstep(1.0, 0.85, r) * (0.12 + 0.88 * smoothstep(0.55, 0.95, r));
  } else if (uShape < 2.5) {
    float cs = cos(vAng), sn = sin(vAng);
    vec2 r = vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y);
    a = smoothstep(1.0, 0.8, length(r * vec2(1.0, 2.4)) * 2.0);
  } else {
    a = smoothstep(0.5, 0.35, abs(q.x) * 10.0) * smoothstep(0.5, 0.0, abs(q.y));
  }
  gl_FragColor = vec4(uColor, a * vAlpha * uAlpha);
}`;

const PARTICLE_COUNT = 1400;

type Api = { setTheme: (theme: ArcTheme) => void };

function start(
  THREE: Three,
  host: HTMLElement,
  fallback: HTMLElement,
  initial: ArcTheme,
  apiRef: { current: Api | null },
): () => void {
  let renderer: ThreeNS.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "low-power" });
  } catch {
    return () => {};
  }
  const canvas = renderer.domElement;
  canvas.style.cssText = "width:100%;height:100%;display:block;opacity:0;transition:opacity 0.8s ease";
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const bgMat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: BG_FRAG,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uBottom: { value: new THREE.Vector3() },
      uTop: { value: new THREE.Vector3() },
      uGlow: { value: new THREE.Vector3() },
      uOcean: { value: 0 },
      uDunes: { value: 0 },
      uClouds: { value: 0 },
      uDark: { value: 0.5 },
    },
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
  scene.add(quad);

  const seeds = new Float32Array(PARTICLE_COUNT * 4);
  const angles = new Float32Array(PARTICLE_COUNT);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    seeds.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    angles[i] = Math.random() * Math.PI * 2;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(PARTICLE_COUNT * 3), 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
  geometry.setAttribute("aAng", new THREE.BufferAttribute(angles, 1));
  const pMat = new THREE.ShaderMaterial({
    vertexShader: P_VERT,
    fragmentShader: P_FRAG,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uOffset: { value: new THREE.Vector2() },
      uSize: { value: 8 },
      uDensity: { value: 0.3 },
      uWobble: { value: 0 },
      uTwinkle: { value: 0 },
      uColor: { value: new THREE.Vector3() },
      uShape: { value: 0 },
      uAlpha: { value: 1 },
    },
  });
  const points = new THREE.Points(geometry, pMat);
  points.frustumCulled = false;
  scene.add(points);

  // --- État et transitions ---
  const cur = toState(initial);
  let tgt = cur;
  let shape = SHAPES[initial.particles.kind];
  let tgtShape = shape;
  let fade = 1;
  let time = 12.3;
  const offset = { x: 0, y: 0 };
  let pixelRatio = 1;
  let height = 900;
  let densityScale = 1;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /** Avance les transitions ; renvoie true quand tout est arrivé à destination. */
  function step(dt: number): boolean {
    const k = 1 - Math.exp(-dt * 2.4);
    let diff = 0;
    for (const key of NUM_KEYS) {
      diff = Math.max(diff, Math.abs(tgt[key] - cur[key]));
      cur[key] += (tgt[key] - cur[key]) * k;
    }
    for (const key of COLOR_KEYS) {
      for (let i = 0; i < 3; i++) {
        diff = Math.max(diff, Math.abs(tgt[key][i] - cur[key][i]));
        cur[key][i] += (tgt[key][i] - cur[key][i]) * k;
      }
    }
    // Les particules s'estompent avant de changer de forme, puis réapparaissent.
    if (shape !== tgtShape) {
      fade += (0 - fade) * Math.min(1, dt * 6);
      if (fade < 0.05) shape = tgtShape;
    } else {
      fade += (1 - fade) * Math.min(1, dt * 3);
    }
    return diff < 0.002 && shape === tgtShape && Math.abs(1 - fade) < 0.01;
  }

  function render() {
    const bg = bgMat.uniforms;
    bg.uTime.value = time * cur.speed;
    bg.uBottom.value.set(...cur.bottom);
    bg.uTop.value.set(...cur.top);
    bg.uGlow.value.set(...cur.glow);
    bg.uOcean.value = cur.ocean;
    bg.uDunes.value = cur.dunes;
    bg.uClouds.value = cur.clouds;
    bg.uDark.value = cur.dark;

    const p = pMat.uniforms;
    p.uTime.value = time;
    p.uOffset.value.set(offset.x, offset.y);
    p.uSize.value = cur.size * (height / 900) * pixelRatio;
    p.uDensity.value = cur.density * densityScale;
    p.uWobble.value = cur.wobble;
    p.uTwinkle.value = cur.twinkle;
    p.uColor.value.set(...cur.pcolor);
    p.uShape.value = shape;
    p.uAlpha.value = fade;
    renderer.render(scene, camera);
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Décor doux : on le calcule à résolution réduite, c'est invisible et bien plus léger.
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5) * 0.7;
    height = h;
    densityScale = w < 700 ? 0.6 : 1;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w, h, false);
    bgMat.uniforms.uRes.value.set(w, h);
    request();
  }

  // --- Boucle de rendu ---
  let raf = 0;
  let last = performance.now();
  let first = true;

  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const settled = step(dt);
    if (!reduceMotion.matches) {
      time += dt;
      offset.x = (offset.x + cur.vx * dt * 0.1) % 4096;
      offset.y = (offset.y + cur.vy * dt * 0.1) % 4096;
    }
    render();
    if (first) {
      first = false;
      canvas.style.opacity = "1";
    }
    // Mouvement réduit : on s'arrête dès que la transition est terminée.
    if (!document.hidden && (!reduceMotion.matches || !settled)) raf = requestAnimationFrame(frame);
  }

  function request() {
    if (raf || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  const onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else {
      request();
    }
  };

  apiRef.current = {
    setTheme(theme) {
      tgt = toState(theme);
      tgtShape = SHAPES[theme.particles.kind];
      setFallback(fallback, theme);
      request();
    },
  };

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", onVisibility);
  reduceMotion.addEventListener("change", request);
  resize();

  return () => {
    apiRef.current = null;
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", onVisibility);
    reduceMotion.removeEventListener("change", request);
    quad.geometry.dispose();
    bgMat.dispose();
    geometry.dispose();
    pMat.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}
