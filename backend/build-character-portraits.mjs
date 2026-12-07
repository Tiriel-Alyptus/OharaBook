/**
 * Génère les portraits des personnages de la carte de l'équipage (`backend/dist/covers/characters/<id>.webp`,
 * 192 × 192) à partir des illustrations de personnages d'AniList (API publique), recadrées sur la tête
 * et les épaules.
 *
 * Usage : node backend/build-character-portraits.mjs [dossier-sortie]
 * Le dossier `covers/characters/` est à copier dans /var/www/ohara-api/covers/ sur le VPS ; le site le sert
 * sous /portraits/<id>.webp (voir `rewrites` dans next.config.ts).
 * `backend/character-portraits.json` associe chaque personnage à sa fiche AniList et liste les recadrages
 * faits à la main. Les images téléchargées sont gardées dans `backend/dist/.cache/anilist/`.
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { CHARACTERS } from "../src/data/crew-map/characters.ts";

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.argv[2] ?? join(here, "dist", "covers", "characters"));
const cache = join(here, "dist", ".cache", "anilist");
mkdirSync(out, { recursive: true });
mkdirSync(cache, { recursive: true });

const SIZE = 192;
const BACKGROUND = "#10131c";
/** Recadrage par défaut : un carré presque aussi large que l'image, collé en haut (là où se trouve le visage). */
const DEFAULT_CROP = { y: 0.015, size: 0.88 };

const { anilist, crops = {} } = JSON.parse(readFileSync(join(here, "character-portraits.json"), "utf8"));
const known = new Set(CHARACTERS.map((c) => c.id));
for (const id of known) if (!anilist[id]) console.warn(`Pas de portrait prévu pour « ${id} » (ajouter sa fiche AniList dans character-portraits.json).`);
for (const id of Object.keys(anilist)) if (!known.has(id)) console.warn(`« ${id} » n'est pas un personnage de la carte.`);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Adresses des images (taille « large ») pour une liste de fiches AniList, 50 à la fois. */
async function imageUrls(aniListIds) {
  const urls = new Map();
  const query = "query ($ids: [Int]) { Page(perPage: 50) { characters(id_in: $ids) { id image { large } } } }";
  for (let i = 0; i < aniListIds.length; i += 50) {
    for (let attempt = 0; ; attempt++) {
      const res = await fetch("https://graphql.anilist.co", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ query, variables: { ids: aniListIds.slice(i, i + 50) } }),
      });
      if (res.status === 429 && attempt < 3) {
        await sleep(65_000);
        continue;
      }
      if (!res.ok) throw new Error(`AniList : HTTP ${res.status}`);
      const { data } = await res.json();
      for (const c of data.Page.characters) urls.set(c.id, c.image.large);
      break;
    }
    await sleep(1000);
  }
  return urls;
}

/** Image d'origine d'une fiche, téléchargée une seule fois. */
async function original(aniListId, url) {
  const file = join(cache, `${aniListId}${/\.jpe?g$/i.test(url) ? ".jpg" : ".png"}`);
  if (!existsSync(file) || statSync(file).size < 500) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`image ${url} : HTTP ${res.status}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    await sleep(100);
  }
  return file;
}

const urls = await imageUrls([...new Set(Object.values(anilist))]);
let written = 0;
let bytes = 0;
const failed = [];
for (const [id, aniListId] of Object.entries(anilist)) {
  const url = urls.get(aniListId);
  if (!url) {
    failed.push(id);
    continue;
  }
  const source = await original(aniListId, url);
  const { width, height } = await sharp(source).metadata();
  const crop = { ...DEFAULT_CROP, ...crops[id] };
  const side = Math.min(Math.round(width * crop.size), width, height);
  const left = Math.min(Math.round(width * (crop.x ?? (1 - crop.size) / 2)), width - side);
  const top = Math.min(Math.round(height * crop.y), height - side);
  const file = join(out, `${id}.webp`);
  await sharp(source)
    .flatten({ background: BACKGROUND })
    .extract({ left, top, width: side, height: side })
    .resize(SIZE, SIZE, { kernel: "lanczos3" })
    .webp({ quality: 82, effort: 5 })
    .toFile(file);
  written++;
  bytes += statSync(file).size;
}

console.log(`${written} portraits écrits dans ${out} (${(bytes / 1024).toFixed(0)} Ko au total).`);
if (failed.length) console.warn(`Sans image sur AniList : ${failed.join(", ")}.`);
