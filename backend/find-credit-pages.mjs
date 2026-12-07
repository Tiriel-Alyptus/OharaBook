/**
 * Repère les pages de crédits « Manga Moins » dans le dossier local des chapitres.
 *
 * Usage : node backend/find-credit-pages.mjs [dossier-source] [sortie.json]
 * Écrit la liste { chapter, file, score, by } ; build-index.mjs l'exclut ensuite de l'API
 * (backend/credit-pages.json). Les fichiers eux-mêmes ne sont pas touchés.
 *
 * Deux critères, car la page change d'aspect selon l'époque (fond vert, rose, neige…) :
 *  - « vert »    : la page est en grande partie du vert uni des crédits ;
 *  - « doublon » : la même image revient (à peu de chose près) dans au moins 3 chapitres,
 *                  ce qu'aucune page de manga ne fait.
 * Variables : GREEN (seuil du vert, 0.25), DUP_DIFF (écart moyen max entre vignettes, 7),
 * DUP_MIN (nombre de chapitres minimum, 3).
 */
import { readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(process.argv[2] ?? join(here, "..", "local-library", "ONE_PIECE_CHAPTERS"));
const out = resolve(process.argv[3] ?? join(here, "credit-pages.json"));
const GREEN = Number(process.env.GREEN ?? 0.25);
const DUP_DIFF = Number(process.env.DUP_DIFF ?? 7);
const DUP_MIN = Number(process.env.DUP_MIN ?? 3);
const TW = 24;
const TH = 16;

/** Vignette grise (TW×TH) et part de vert « crédits » (rgb(57,155,67) ou rgb(35,148,102)). */
async function analyse(file) {
  const W = 96;
  const H = 64;
  const { data } = await sharp(file).resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let green = 0;
  const thumb = new Float32Array(TW * TH);
  const bx = W / TW;
  const by = H / TH;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (g > 100 && g < 210 && r < 120 && b < 135 && g - r > 50 && g - b > 25) green++;
      thumb[Math.floor(y / by) * TW + Math.floor(x / bx)] += (0.299 * r + 0.587 * g + 0.114 * b) / (bx * by);
    }
  }
  const mean = thumb.reduce((s, v) => s + v, 0) / thumb.length;
  const sd = Math.sqrt(thumb.reduce((s, v) => s + (v - mean) ** 2, 0) / thumb.length);
  return { green: green / (W * H), thumb, sd };
}

const folders = readdirSync(src, { withFileTypes: true })
  .filter((d) => d.isDirectory() && /^scan_OP\d+$/.test(d.name))
  .map((d) => ({ folder: d.name, number: Number(d.name.slice(7)) }))
  .sort((a, b) => a.number - b.number);

const pages = [];
for (const { folder, number } of folders) {
  for (const file of readdirSync(join(src, folder)).filter((f) => /^\d+_\d+\.(webp|png)$/.test(f)).sort()) {
    pages.push({ number, folder, file });
  }
}

let done = 0;
const queue = [...pages];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let p; (p = queue.shift()); ) {
      Object.assign(p, await analyse(join(src, p.folder, p.file)));
      if (++done % 2000 === 0) console.log(`${done}/${pages.length}`);
    }
  }),
);

/** Pages trop unies (blanches, noires) pour servir de signature. */
const textured = pages.filter((p) => p.sd > 18);
/** Écart moyen entre deux vignettes ; abandonne dès que le seuil est dépassé. */
const close = (a, b) => {
  const max = DUP_DIFF * a.length;
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    s += Math.abs(a[i] - b[i]);
    if (s >= max) return false;
  }
  return true;
};
const dupes = new Map();
for (const p of textured) {
  const chapters = new Set([p.number]);
  for (const q of textured) {
    if (q.number !== p.number && !chapters.has(q.number) && close(p.thumb, q.thumb)) chapters.add(q.number);
  }
  if (chapters.size >= DUP_MIN) dupes.set(p, chapters.size);
}

const found = [];
for (const p of pages) {
  const by = [];
  if (p.green >= GREEN) by.push("vert");
  if (dupes.has(p)) by.push("doublon");
  if (by.length) found.push({ chapter: p.number, file: p.file, score: Number(p.green.toFixed(3)), by: by.join("+"), copies: dupes.get(p) ?? 0 });
}
found.sort((a, b) => a.chapter - b.chapter || a.file.localeCompare(b.file));
writeFileSync(out, JSON.stringify(found, null, 1) + "\n");
console.log(`${found.length} pages de crédits sur ${pages.length} -> ${out}`);
