/**
 * Génère un visuel d'illustration par arc (`backend/dist/covers/arcs/<id>.webp`) à partir
 * des pages du dossier local : pour chaque arc, la page la plus colorée (de préférence une
 * double page) parmi les premières pages de ses premiers chapitres, recadrée en bandeau.
 *
 * Usage : node backend/build-arc-art.mjs [dossier-source] [dossier-sortie]
 * Le dossier `covers/arcs/` est à copier dans /var/www/ohara-api/covers/ sur le VPS.
 * Un fichier `backend/arc-art-overrides.json` ({ "<arc-id>": { "chapter": n, "page": p } })
 * permet d'imposer une page précise pour un arc.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { ARCS } from "../src/data/arcs.ts";

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(process.argv[2] ?? join(here, "..", "local-library", "ONE_PIECE_CHAPTERS"));
const out = resolve(process.argv[3] ?? join(here, "dist", "covers", "arcs"));
mkdirSync(out, { recursive: true });

const overridesPath = join(here, "arc-art-overrides.json");
const overrides = existsSync(overridesPath) ? JSON.parse(readFileSync(overridesPath, "utf8")) : {};

const WIDTH = 1200;
const HEIGHT = 520;
const CHAPTERS_SCANNED = 4;
const PAGES_SCANNED = 6;

const pagesOf = (chapter) => {
  const dir = join(src, `scan_OP${String(chapter).padStart(2, "0")}`);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => /^\d+_\d+\.(webp|png)$/.test(f))
    .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
    .map((f, i) => ({ file: join(dir, f), chapter, page: i + 1 }));
};

/** Score d'une page : couleurs saturées, peu de blanc (bulles, marges), bonus double page. */
async function score(file) {
  const img = sharp(file);
  const { width, height } = await img.metadata();
  const { data } = await img
    .resize(96, 96, { fit: "fill" })
    .toColourspace("srgb")
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sat = 0;
  let white = 0;
  const n = data.length / 3;
  for (let i = 0; i < data.length; i += 3) {
    const hi = Math.max(data[i], data[i + 1], data[i + 2]);
    const lo = Math.min(data[i], data[i + 1], data[i + 2]);
    sat += (hi - lo) / 255;
    if (lo > 225) white++;
  }
  const value = (sat / n) * (1 - 0.9 * (white / n)) + (width > height ? 0.12 : 0);
  return { sat: value, width, height };
}

for (const arc of ARCS) {
  let best = null;
  const forced = overrides[arc.id];
  if (forced) {
    best = pagesOf(forced.chapter)[forced.page - 1] ?? null;
  } else {
    const last = Math.min(arc.to ?? arc.from + CHAPTERS_SCANNED, arc.from + CHAPTERS_SCANNED - 1);
    for (let ch = arc.from; ch <= last; ch++) {
      for (const p of pagesOf(ch).slice(0, PAGES_SCANNED)) {
        const s = await score(p.file);
        if (!best || s.sat > best.sat) best = { ...p, ...s };
      }
    }
  }
  if (!best) {
    console.warn(`Aucune page pour ${arc.id}`);
    continue;
  }
  await sharp(best.file)
    .resize(WIDTH, HEIGHT, { fit: "cover", position: sharp.strategy.attention })
    .webp({ quality: 74 })
    .toFile(join(out, `${arc.id}.webp`));
  console.log(`${arc.id.padEnd(22)} chapitre ${best.chapter} page ${best.page}`);
}
