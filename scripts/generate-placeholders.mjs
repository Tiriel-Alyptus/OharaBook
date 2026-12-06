/**
 * Génère les images de remplacement (couverture, bannière, arcs, personnages,
 * pages, avatars) dans public/placeholders/, au format WebP, et les icônes de
 * l'application (PNG) dans public/icons/.
 * Illustrations abstraites, originales et déterministes.
 *
 *   node scripts/generate-placeholders.mjs
 */
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "public/placeholders");
const catalog = JSON.parse(await readFile(path.join(root, "src/data/catalog.json"), "utf8"));

/* Générateur pseudo-aléatoire déterministe (mulberry32). */
function rng(seedText) {
  let a = 0;
  for (const c of seedText) a = Math.imul(a ^ c.charCodeAt(0), 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/'/g, "&apos;");

/* Teinte de la série, puis une teinte par arc. */
const SERIES_HUE = 350;
const HUES = [350, 18, 200, 190, 28, 280, 40, 315, 165, 230, 95, 255];

/* Paysage abstrait : ciel en dégradé, astre, couches de relief, grain. */
function scene(w, h, hue, rand, { focusX }) {
  const sky = `hsl(${hue} 55% 22%)`;
  const deep = `hsl(${hue} 60% 6%)`;
  const glow = `hsl(${(hue + 20) % 360} 85% 62%)`;
  const sunX = w * focusX;
  const sunY = h * (0.3 + rand() * 0.15);
  const sunR = Math.min(w, h) * (0.12 + rand() * 0.08);

  const layers = [];
  for (let l = 0; l < 4; l++) {
    const base = h * (0.55 + l * 0.11);
    const amp = h * (0.08 - l * 0.012);
    let d = `M0 ${h} L0 ${base}`;
    const steps = 6 + Math.floor(rand() * 5);
    for (let i = 1; i <= steps; i++) {
      d += ` L${(w * i) / steps} ${base - rand() * amp * 2 + amp * 0.5}`;
    }
    d += ` L${w} ${h} Z`;
    layers.push(`<path d="${d}" fill="hsl(${hue} 45% ${14 - l * 3}%)"/>`);
  }

  const streaks = Array.from({ length: 14 }, () => {
    const y = rand() * h * 0.55;
    return `<rect x="${rand() * w}" y="${y}" width="${w * (0.05 + rand() * 0.2)}" height="1.5" fill="${glow}" opacity="${0.15 + rand() * 0.25}"/>`;
  }).join("");

  return `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${deep}"/><stop offset="0.65" stop-color="${sky}"/><stop offset="1" stop-color="${deep}"/>
    </linearGradient>
    <radialGradient id="halo" cx="${sunX / w}" cy="${sunY / h}" r="0.6">
      <stop offset="0" stop-color="${glow}" stop-opacity="0.55"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/>
    </radialGradient>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="${Math.floor(rand() * 999)}"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.07 0"/></filter>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#sky)"/>
  <rect width="${w}" height="${h}" fill="url(#halo)"/>
  ${streaks}
  <circle cx="${sunX}" cy="${sunY}" r="${sunR}" fill="${glow}" opacity="0.9"/>
  <circle cx="${sunX}" cy="${sunY}" r="${sunR * 1.25}" fill="none" stroke="${glow}" stroke-width="2" opacity="0.4"/>
  ${layers.join("")}
  <rect width="${w}" height="${h}" filter="url(#grain)"/>`;
}

/* Découpe un titre en lignes courtes pour la couverture. */
function wrap(title, max = 14) {
  const lines = [];
  let line = "";
  for (const word of title.toUpperCase().split(" ")) {
    if (line && (line + " " + word).length > max) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  return [...lines, line];
}

function cover(manga, hue) {
  const w = 600, h = 900;
  const rand = rng(manga.slug);
  const lines = wrap(manga.title);
  const size = lines.length > 2 ? 54 : 64;
  const top = h - 110 - lines.length * size;
  const text = lines
    .map((l, i) => `<text x="44" y="${top + (i + 1) * size}" font-family="Inter" font-weight="900" font-size="${size}" letter-spacing="-1.5" fill="#fff">${esc(l)}</text>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  ${scene(w, h, hue, rand, { focusX: 0.35 + rand() * 0.3 })}
  <rect y="${h * 0.5}" width="${w}" height="${h * 0.5}" fill="url(#fade)"/>
  <defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.85"/></linearGradient></defs>
  <rect x="44" y="${top - 18}" width="56" height="5" rx="2.5" fill="hsl(${(hue + 20) % 360} 85% 62%)"/>
  ${text}
  <text x="44" y="${h - 60}" font-family="Inter" font-weight="400" font-style="italic" font-size="22" fill="#D1D5DB">${esc(manga.author)}</text>
</svg>`;
}

function banner(manga, hue) {
  const w = 1920, h = 1080;
  /* Composition décalée à droite : le hero assombrit la gauche. */
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  ${scene(w, h, hue, rng(manga.slug + ":banner"), { focusX: 0.68 })}
</svg>`;
}

/* Page de manga : cases en noir et blanc, silhouettes, bulles. */
const LAYOUTS = [
  [[0, 0, 1, 0.33], [0, 0.33, 0.5, 0.33], [0.5, 0.33, 0.5, 0.33], [0, 0.66, 1, 0.34]],
  [[0, 0, 0.6, 0.5], [0.6, 0, 0.4, 0.5], [0, 0.5, 1, 0.5]],
  [[0, 0, 1, 0.5], [0, 0.5, 0.33, 0.5], [0.33, 0.5, 0.67, 0.5]],
  [[0, 0, 1, 0.25], [0, 0.25, 1, 0.25], [0, 0.5, 1, 0.25], [0, 0.75, 1, 0.25]],
  [[0, 0, 0.5, 1], [0.5, 0, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]],
  [[0, 0, 1, 1]],
  [[0, 0, 0.4, 0.35], [0.4, 0, 0.6, 0.35], [0, 0.35, 1, 0.3], [0, 0.65, 0.6, 0.35], [0.6, 0.65, 0.4, 0.35]],
  [[0, 0, 1, 0.6], [0, 0.6, 0.5, 0.4], [0.5, 0.6, 0.5, 0.4]],
  [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]],
  [[0, 0, 1, 0.4], [0, 0.4, 0.33, 0.3], [0.33, 0.4, 0.34, 0.3], [0.67, 0.4, 0.33, 0.3], [0, 0.7, 1, 0.3]],
  [[0, 0, 0.65, 0.55], [0.65, 0, 0.35, 0.55], [0, 0.55, 0.35, 0.45], [0.35, 0.55, 0.65, 0.45]],
  [[0, 0, 1, 0.45], [0, 0.45, 1, 0.55]],
];

function panel(x, y, w, h, rand, id) {
  const tone = 200 + Math.floor(rand() * 40);
  const parts = [`<clipPath id="c${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>`];
  const g = [`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgb(${tone},${tone},${tone})"/>`];
  const kind = Math.floor(rand() * 3);
  if (kind === 0) {
    /* Lignes de vitesse. */
    const cx = x + w * rand(), cy = y + h * rand();
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      g.push(`<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(a) * 900}" y2="${cy + Math.sin(a) * 900}" stroke="#222" stroke-width="${1 + rand() * 2}" opacity="0.5"/>`);
    }
  } else {
    /* Horizon et relief. */
    const base = y + h * (0.55 + rand() * 0.25);
    g.push(`<path d="M${x} ${base} Q${x + w * 0.3} ${base - h * 0.2} ${x + w * 0.6} ${base} T${x + w} ${base} V${y + h} H${x} Z" fill="#555"/>`);
  }
  /* Silhouette. */
  const sx = x + w * (0.25 + rand() * 0.5), sy = y + h * 0.45, sh = h * 0.5;
  g.push(`<circle cx="${sx}" cy="${sy}" r="${sh * 0.12}" fill="#111"/>`);
  g.push(`<path d="M${sx - sh * 0.18} ${y + h} Q${sx} ${sy + sh * 0.05} ${sx + sh * 0.18} ${y + h} Z" fill="#111"/>`);
  /* Bulle. */
  if (rand() > 0.35 && w > 200) {
    const bx = x + w * (0.15 + rand() * 0.3), by = y + h * 0.2, rx = Math.min(110, w * 0.22), ry = rx * 0.6;
    g.push(`<ellipse cx="${bx}" cy="${by}" rx="${rx}" ry="${ry}" fill="#fff" stroke="#111" stroke-width="3"/>`);
    for (let i = 0; i < 3; i++) {
      g.push(`<rect x="${bx - rx * 0.55}" y="${by - ry * 0.4 + i * ry * 0.35}" width="${rx * (0.7 + rand() * 0.4)}" height="5" rx="2.5" fill="#888"/>`);
    }
  }
  parts.push(`<g clip-path="url(#c${id})">${g.join("")}</g>`);
  parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#111" stroke-width="5"/>`);
  return parts.join("");
}

function page(n) {
  const W = 800, H = 1200, M = 40, G = 14;
  const rand = rng(`page-${n}`);
  const panels = LAYOUTS[(n - 1) % LAYOUTS.length]
    .map(([px, py, pw, ph], i) => {
      const x = M + px * (W - 2 * M) + (px > 0 ? G / 2 : 0);
      const y = M + py * (H - 2 * M) + (py > 0 ? G / 2 : 0);
      const w = pw * (W - 2 * M) - (px > 0 ? G / 2 : 0) - (px + pw < 1 ? G / 2 : 0);
      const h = ph * (H - 2 * M) - (py > 0 ? G / 2 : 0) - (py + ph < 1 ? G / 2 : 0);
      return panel(x, y, w, h, rand, i);
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#f4f1ea"/>${panels}</svg>`;
}

function avatar(n) {
  const hue = (n * 47 + 10) % 360;
  const rand = rng(`avatar-${n}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 60% 45%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360} 55% 18%)"/></linearGradient></defs>
  <rect width="128" height="128" fill="url(#g)"/>
  <circle cx="${44 + rand() * 40}" cy="${40 + rand() * 20}" r="${16 + rand() * 10}" fill="#fff" opacity="0.18"/>
  <circle cx="64" cy="52" r="20" fill="#0A0A0A" opacity="0.55"/>
  <path d="M28 128 Q64 70 100 128 Z" fill="#0A0A0A" opacity="0.55"/>
</svg>`;
}

/* Portrait de personnage : silhouette sur fond teinté, initiale discrète. */
function portrait(character, i) {
  const hue = (i * 67 + 340) % 360;
  const rand = rng(`character-${character.slug}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="600" viewBox="0 0 480 600">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="hsl(${hue} 45% 30%)"/><stop offset="1" stop-color="hsl(${hue} 50% 7%)"/></linearGradient>
  <radialGradient id="h" cx="${0.3 + rand() * 0.4}" cy="0.25" r="0.6"><stop offset="0" stop-color="hsl(${(hue + 20) % 360} 85% 62%)" stop-opacity="0.45"/><stop offset="1" stop-color="hsl(${hue} 85% 62%)" stop-opacity="0"/></radialGradient></defs>
  <rect width="480" height="600" fill="url(#g)"/><rect width="480" height="600" fill="url(#h)"/>
  <text x="440" y="560" text-anchor="end" font-family="Inter" font-weight="900" font-size="220" fill="#fff" opacity="0.06">${esc(character.name.charAt(0))}</text>
  <circle cx="240" cy="${230 + rand() * 20}" r="${70 + rand() * 12}" fill="#0A0A0A" opacity="0.8"/>
  <path d="M${90 - rand() * 30} 600 Q240 ${300 + rand() * 40} ${390 + rand() * 30} 600 Z" fill="#0A0A0A" opacity="0.8"/>
</svg>`;
}

/* Icône de l'application : carré rouge arrondi et initiale, comme le logo. */
function icon(size, { maskable = false } = {}) {
  const pad = maskable ? 0 : size * 0.08;
  const r = maskable ? 0 : size * 0.22;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  ${maskable ? `<rect width="${size}" height="${size}" fill="#0A0A0A"/>` : ""}
  <rect x="${pad}" y="${pad}" width="${size - 2 * pad}" height="${size - 2 * pad}" rx="${r}" fill="#E11D48"/>
  <text x="50%" y="50%" dy="0.35em" text-anchor="middle" font-family="Inter" font-weight="900" font-size="${size * 0.5}" fill="#fff">O</text>
</svg>`;
}

async function save(svg, file) {
  await sharp(Buffer.from(svg)).webp({ quality: 82 }).toFile(file);
}

const { series, arcs, characters } = catalog;
for (const dir of ["covers", "banners", "arcs", "characters", "pages", "avatars"]) {
  await mkdir(path.join(out, dir), { recursive: true });
}
await mkdir(path.join(root, "public/icons"), { recursive: true });

await save(cover(series, SERIES_HUE), path.join(out, "covers", `${series.slug}.webp`));
await save(banner(series, SERIES_HUE), path.join(out, "banners", `${series.slug}.webp`));
for (const [i, arc] of arcs.entries()) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">${scene(640, 360, HUES[i % HUES.length], rng(`arc-${arc.slug}`), { focusX: 0.7 })}</svg>`;
  await save(svg, path.join(out, "arcs", `${arc.slug}.webp`));
}
for (const [i, character] of characters.entries()) {
  await save(portrait(character, i), path.join(out, "characters", `${character.slug}.webp`));
}
for (let n = 1; n <= LAYOUTS.length; n++) {
  await save(page(n), path.join(out, "pages", `page-${String(n).padStart(2, "0")}.webp`));
}
for (let n = 1; n <= 8; n++) {
  await save(avatar(n), path.join(out, "avatars", `avatar-${String(n).padStart(2, "0")}.webp`));
}
for (const size of [192, 512]) {
  await sharp(Buffer.from(icon(size))).png().toFile(path.join(root, "public/icons", `icon-${size}.png`));
}
await sharp(Buffer.from(icon(512, { maskable: true }))).png().toFile(path.join(root, "public/icons/icon-maskable.png"));
await sharp(Buffer.from(icon(180, { maskable: true }))).png().toFile(path.join(root, "public/icons/apple-touch-icon.png"));
console.log("Images générées dans public/placeholders/ et public/icons/");
