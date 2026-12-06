/**
 * Bibliothèque locale : des PDF lus directement sur le disque du serveur.
 *
 * Activée seulement si `LOCAL_LIBRARY_DIR` est définie (dans `.env.local`, jamais
 * versionné). Le dossier peut contenir :
 * - des PDF à sa racine : ils forment une série nommée d'après le dossier ;
 * - des sous-dossiers de PDF : chacun forme une série nommée d'après le sous-dossier.
 *
 * Chaque PDF est un tome. Son numéro vient du dernier nombre de son nom de fichier
 * (`Serie_12.pdf` → tome 12), sinon de sa place dans l'ordre alphabétique.
 * Aucun contenu n'est copié : les fichiers sont servis à la demande par
 * `/api/bibliotheque/[serie]/[tome]`. Côté serveur uniquement.
 */
import { promises as fs } from "node:fs";
import path from "node:path";

export interface LocalVolume {
  seriesSlug: string;
  number: number;
  /** Nom du fichier, sans le dossier. */
  fileName: string;
  /** Taille en octets. */
  size: number;
}

export interface LocalSeries {
  slug: string;
  title: string;
  /** Tomes triés par numéro croissant. */
  volumes: LocalVolume[];
}

/** Dossier de la bibliothèque, ou `null` si la fonctionnalité est désactivée. */
export function libraryRoot(): string | null {
  const dir = process.env.LOCAL_LIBRARY_DIR?.trim();
  return dir ? path.resolve(dir) : null;
}

export const isLibraryEnabled = () => libraryRoot() !== null;


function slugify(name: string) {
  return (
    name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "serie"
  );
}

const collator = new Intl.Collator("fr", { numeric: true, sensitivity: "base" });
const isPdf = (name: string) => name.toLowerCase().endsWith(".pdf");

type Entry = { name: string; path: string; size: number };

async function listPdfs(dir: string): Promise<Entry[]> {
  const items = await fs.readdir(dir, { withFileTypes: true });
  const pdfs = items.filter((d) => d.isFile() && isPdf(d.name));
  const entries = await Promise.all(
    pdfs.map(async (d) => {
      const p = path.join(dir, d.name);
      return { name: d.name, path: p, size: (await fs.stat(p)).size };
    }),
  );
  return entries.sort((a, b) => collator.compare(a.name, b.name));
}

/** Numéros de tome : dernier nombre du nom, ou rang si absent ou en double. */
function numberVolumes(entries: Entry[]): number[] {
  const parsed = entries.map((e) => {
    const match = /(\d+)(?!.*\d)/.exec(path.parse(e.name).name);
    return match ? Number(match[1]) : NaN;
  });
  const valid = parsed.every((n) => Number.isInteger(n) && n > 0);
  return valid && new Set(parsed).size === parsed.length ? parsed : entries.map((_, i) => i + 1);
}

type ScannedSeries = LocalSeries & { files: Map<number, string> };

async function scan(): Promise<ScannedSeries[]> {
  const root = libraryRoot();
  if (!root) return [];
  let items;
  try {
    items = await fs.readdir(root, { withFileTypes: true });
  } catch {
    return [];
  }

  const groups: { title: string; entries: Entry[] }[] = [];
  const rootPdfs = await listPdfs(root);
  if (rootPdfs.length) groups.push({ title: path.basename(root), entries: rootPdfs });
  for (const d of items.filter((i) => i.isDirectory() && !i.name.startsWith("."))) {
    const entries = await listPdfs(path.join(root, d.name)).catch(() => []);
    if (entries.length) groups.push({ title: d.name, entries });
  }
  groups.sort((a, b) => collator.compare(a.title, b.title));

  const used = new Set<string>();
  return groups.map(({ title, entries }) => {
    let slug = slugify(title);
    for (let i = 2; used.has(slug); i++) slug = `${slugify(title)}-${i}`;
    used.add(slug);
    const numbers = numberVolumes(entries);
    const volumes = entries
      .map((e, i) => ({ seriesSlug: slug, number: numbers[i], fileName: e.name, size: e.size }))
      .sort((a, b) => a.number - b.number);
    const files = new Map(entries.map((e, i) => [numbers[i], e.path]));
    return { slug, title, volumes, files };
  });
}

const strip = ({ slug, title, volumes }: ScannedSeries): LocalSeries => ({ slug, title, volumes });

export async function getLocalSeriesList(): Promise<LocalSeries[]> {
  return (await scan()).map(strip);
}

export async function getLocalSeries(slug: string): Promise<LocalSeries | null> {
  const series = (await scan()).find((s) => s.slug === slug);
  return series ? strip(series) : null;
}

/** Chemin disque d'un tome, résolu depuis la bibliothèque (jamais depuis l'URL). */
export async function getVolumeFile(slug: string, number: number): Promise<string | null> {
  const series = (await scan()).find((s) => s.slug === slug);
  return series?.files.get(number) ?? null;
}
