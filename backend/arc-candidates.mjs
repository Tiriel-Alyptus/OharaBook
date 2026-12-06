/**
 * Outil de curation des visuels d'arc : détecte les grandes cases larges des pages d'un arc
 * (découpe par gouttières blanches) et les assemble en planches-contact numérotées.
 * Les planches sont écrites dans %TEMP%/arcsheets/<arc>.jpg, la liste des cases dans
 * %TEMP%/arcsheets/<arc>.json. On choisit ensuite les cases (décors, paysages) à la main
 * dans `backend/arc-art-overrides.json`.
 *
 * Usage : node backend/arc-candidates.mjs <id-arc> [nombre-de-cases=30]
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import sharp from "sharp";
import { ARCS } from "../src/data/arcs.ts";

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(here, "..", "local-library", "ONE_PIECE_CHAPTERS");
const out = join(process.env.TEMP ?? tmpdir(), "arcsheets");
mkdirSync(out, { recursive: true });

const arc = ARCS.find((a) => a.id === process.argv[2]);
if (!arc) throw new Error("Arc inconnu : " + process.argv[2]);
const WANT = Number(process.argv[3] ?? 30);

const dirOf = (c) => join(src, `scan_OP${String(c).padStart(2, "0")}`);
const SW = 300; // largeur de travail
const WHITE = 232;

/** Découpe récursive par gouttières blanches ; renvoie les rectangles feuilles. */
function panels(g, W, H) {
  const leaves = [];
  const isWhiteRow = (x0, x1, y) => {
    let n = 0;
    for (let x = x0; x < x1; x++) if (g[y * W + x] > WHITE) n++;
    return n >= (x1 - x0) * 0.985;
  };
  const isWhiteCol = (y0, y1, x) => {
    let n = 0;
    for (let y = y0; y < y1; y++) if (g[y * W + x] > WHITE) n++;
    return n >= (y1 - y0) * 0.985;
  };
  const trim = (r) => {
    let { x0, y0, x1, y1 } = r;
    while (y0 < y1 && isWhiteRow(x0, x1, y0)) y0++;
    while (y1 > y0 && isWhiteRow(x0, x1, y1 - 1)) y1--;
    while (x0 < x1 && isWhiteCol(y0, y1, x0)) x0++;
    while (x1 > x0 && isWhiteCol(y0, y1, x1 - 1)) x1--;
    return { x0, y0, x1, y1 };
  };
  const split = (r, depth) => {
    r = trim(r);
    const w = r.x1 - r.x0;
    const h = r.y1 - r.y0;
    if (w < 24 || h < 12) return;
    if (depth < 8) {
      for (const dir of ["h", "v"]) {
        const lo = dir === "h" ? r.y0 : r.x0;
        const hi = dir === "h" ? r.y1 : r.x1;
        const white = (i) => (dir === "h" ? isWhiteRow(r.x0, r.x1, i) : isWhiteCol(r.y0, r.y1, i));
        for (let i = lo + 3; i < hi - 3; i++) {
          if (!white(i)) continue;
          let j = i;
          while (j < hi && white(j)) j++;
          if (j - i >= 1) {
            const a = dir === "h" ? { ...r, y1: i } : { ...r, x1: i };
            const b = dir === "h" ? { ...r, y0: j } : { ...r, x0: j };
            split(a, depth + 1);
            split(b, depth + 1);
            return;
          }
        }
      }
    }
    leaves.push(r);
  };
  split({ x0: 0, y0: 0, x1: W, y1: H }, 0);
  return leaves;
}

const cands = [];
const to = arc.to ?? 1201;
for (let ch = arc.from; ch <= to; ch++) {
  if (!existsSync(dirOf(ch))) continue;
  const files = readdirSync(dirOf(ch))
    .filter((f) => /^\d+_\d+\.(webp|png)$/.test(f))
    .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  for (let i = 0; i < files.length; i++) {
    const file = join(dirOf(ch), files[i]);
    const meta = await sharp(file).metadata();
    const H = Math.round((SW * meta.height) / meta.width);
    const { data } = await sharp(file).resize(SW, H, { fit: "fill" }).greyscale().raw().toBuffer({ resolveWithObject: true });
    const k = meta.width / SW;
    for (const r of panels(data, SW, H)) {
      const w = r.x1 - r.x0;
      const h = r.y1 - r.y0;
      if (w < SW * (process.env.MINW ?? 0.5) || w / h < (process.env.MINAR ?? 1.7) || h < H * 0.1) continue;
      // Écarte les cases quasi blanches ou uniformes (marges, texte seul).
      let sum = 0;
      let sum2 = 0;
      for (let y = r.y0; y < r.y1; y += 2) for (let x = r.x0; x < r.x1; x += 2) {
        const v = data[y * SW + x];
        sum += v;
        sum2 += v * v;
      }
      const n = Math.ceil(h / 2) * Math.ceil(w / 2);
      const mean = sum / n;
      const sd = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
      if (mean > 215 || sd < 22) continue;
      cands.push({
        chapter: ch,
        page: i + 1,
        file,
        rect: (() => {
          const left = Math.min(meta.width - 2, Math.round(r.x0 * k));
          const top = Math.min(meta.height - 2, Math.round(r.y0 * k));
          return {
            left,
            top,
            width: Math.max(1, Math.min(meta.width - left, Math.round(w * k))),
            height: Math.max(1, Math.min(meta.height - top, Math.round(h * k))),
          };
        })(),
        area: w * h,
      });
    }
  }
}

// On garde les plus grandes cases, réparties sur toute la durée de l'arc.
cands.sort((a, b) => b.area - a.area);
const pool = cands.slice(0, WANT * 4);
const span = Math.max(1, to - arc.from + 1);
const buckets = new Map();
for (const c of pool) {
  const b = Math.floor(((c.chapter - arc.from) / span) * WANT);
  if (!buckets.has(b)) buckets.set(b, c);
}
const picked = [...buckets.values()].sort((a, b) => a.chapter - b.chapter || a.page - b.page).slice(0, WANT);
for (const c of cands.slice(0, WANT * 4)) {
  if (picked.length >= WANT) break;
  if (!picked.includes(c)) picked.push(c);
}

const cols = 5;
const cw = 240;
const ch = 125;
const rows = Math.ceil(picked.length / cols);
const comp = [];
for (let i = 0; i < picked.length; i++) {
  const c = picked[i];
  const buf = await sharp(c.file).extract(c.rect).resize(cw, ch, { fit: "cover" }).toBuffer();
  const svg = Buffer.from(
    `<svg width="${cw}" height="${ch}"><rect width="62" height="20" fill="black"/><text x="4" y="15" font-size="15" fill="yellow">#${i} ${c.chapter}p${c.page}</text></svg>`,
  );
  comp.push({ input: await sharp(buf).composite([{ input: svg }]).toBuffer(), left: (i % cols) * cw, top: Math.floor(i / cols) * ch });
}
await sharp({ create: { width: cw * cols, height: ch * rows, channels: 3, background: "#000" } })
  .composite(comp)
  .jpeg({ quality: 75 })
  .toFile(join(out, `${arc.id}.jpg`));
writeFileSync(join(out, `${arc.id}.json`), JSON.stringify(picked.map(({ chapter, page, rect }) => ({ chapter, page, rect }))));
console.log(arc.id, picked.length, "cases candidates sur", cands.length);
