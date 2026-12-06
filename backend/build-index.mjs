/**
 * Construit l'index JSON de l'API chapitres à partir du dossier local
 * `local-library/ONE_PIECE_CHAPTERS` (un dossier `scan_OP<n>` par chapitre).
 *
 * Usage : node backend/build-index.mjs [dossier-source] [dossier-sortie]
 * Sortie (par défaut `backend/dist`) :
 *   v1/chapters.json        liste des chapitres (numéro, nombre de pages)
 *   v1/chapters/<n>.json    pages d'un chapitre (fichier, largeur, hauteur)
 *
 * Le dossier de sortie est à copier tel quel dans /var/www/ohara-api/ sur le VPS.
 */
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(process.argv[2] ?? join(here, "..", "local-library", "ONE_PIECE_CHAPTERS"));
const out = resolve(process.argv[3] ?? join(here, "dist"));

/** Largeur et hauteur lues dans l'en-tête du fichier (WebP ou PNG), sans le décoder. */
function imageSize(path) {
  const fd = openSync(path, "r");
  const b = Buffer.alloc(32);
  try {
    readSync(fd, b, 0, 32, 0);
  } finally {
    closeSync(fd);
  }
  if (b.toString("latin1", 1, 4) === "PNG") {
    return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  }
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") {
    const kind = b.toString("latin1", 12, 16);
    if (kind === "VP8 ") {
      return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    }
    if (kind === "VP8L") {
      const bits = b.readUInt32LE(21);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (kind === "VP8X") {
      return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
    }
  }
  throw new Error(`Format d'image non reconnu : ${path}`);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "v1", "chapters"), { recursive: true });

const folders = readdirSync(src, { withFileTypes: true })
  .filter((d) => d.isDirectory() && /^scan_OP\d+$/.test(d.name))
  .map((d) => ({ folder: d.name, number: Number(d.name.slice("scan_OP".length)) }))
  .sort((a, b) => a.number - b.number);

// Pages à ne pas servir (crédits de scanlation) : liste produite par find-credit-pages.mjs.
const creditFile = join(here, "credit-pages.json");
const excluded = new Set(
  existsSync(creditFile) ? JSON.parse(readFileSync(creditFile, "utf8")).map((c) => `${c.chapter}/${c.file}`) : [],
);

const summary = [];
for (const { folder, number } of folders) {
  const files = readdirSync(join(src, folder))
    .filter((f) => /^\d+_\d+\.(webp|png)$/.test(f))
    .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  const pages = files.filter((file) => !excluded.has(`${number}/${file}`)).map((file, i) => ({
    index: i + 1,
    file,
    ...imageSize(join(src, folder, file)),
  }));
  writeFileSync(
    join(out, "v1", "chapters", `${number}.json`),
    JSON.stringify({ number, folder, pageCount: pages.length, pages }),
  );
  summary.push({ number, pageCount: pages.length });
}
writeFileSync(join(out, "v1", "chapters.json"), JSON.stringify({ chapters: summary }));

const empty = summary.filter((c) => c.pageCount === 0).map((c) => c.number);
console.log(`${excluded.size} pages exclues (crédits).`);
console.log(`${summary.length} chapitres, ${summary.reduce((n, c) => n + c.pageCount, 0)} pages -> ${out}`);
if (empty.length) console.warn(`Chapitres sans page : ${empty.join(", ")}`);
