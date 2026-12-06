/**
 * Accès aux données simulé : tout vient de `src/data/catalog.json`.
 * Le site est consacré à une seule série ; ses chapitres, pages et
 * commentaires sont générés de façon déterministe.
 * Les fonctions sont asynchrones (petite latence simulée) pour pouvoir être
 * remplacées par une vraie API sans toucher aux écrans.
 *
 * Côté serveur uniquement : chaque fonction est mise en cache (`"use cache"`),
 * ce qui permet le pré-rendu avec `cacheComponents`. Les composants client
 * reçoivent les données en props.
 */
import catalog from "@/data/catalog.json";
import type { Arc, Chapter, Character, Comment, GlossaryEntry, Manga, Page } from "./types";

const LATENCY_MS = 120;
const DAY = 86_400_000;
/** Écart entre deux chapitres : une semaine. */
const CHAPTER_INTERVAL = 7 * DAY;
/** Format des pages de remplacement. */
const PAGE_SIZE = { width: 800, height: 1200 };
const PAGE_POOL = 12;

const wait = () => new Promise((r) => setTimeout(r, LATENCY_MS));

const series: Manga = {
  ...catalog.series,
  status: catalog.series.status as Manga["status"],
};

const arcs: Arc[] = catalog.arcs.map((a, i) => ({
  ...a,
  number: i + 1,
  imageUrl: `/placeholders/arcs/${a.slug}.webp`,
}));

const characters: Character[] = catalog.characters.map((c) => ({
  ...c,
  imageUrl: `/placeholders/characters/${c.slug}.webp`,
}));

/** Hash déterministe (FNV-1a) pour varier titres, pages et commentaires. */
function seed(...parts: (string | number)[]) {
  let h = 2166136261;
  for (const c of parts.join(":")) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

const isChapter = (n: number) => Number.isInteger(n) && n >= 1 && n <= series.chapterCount;

function chapterTitle(number: number) {
  const { heads, tails } = catalog.chapterTitleParts;
  const s = seed(series.id, number);
  const head = heads[s % heads.length];
  const tail = tails[Math.floor(s / heads.length) % tails.length];
  return tail ? `${head} ${tail}` : head;
}

function buildChapter(number: number): Chapter {
  const age = (series.chapterCount - number) * CHAPTER_INTERVAL;
  return {
    id: `${series.id}-c${number}`,
    mangaId: series.id,
    number,
    title: chapterTitle(number),
    publishedAt: new Date(Date.parse(series.updatedAt) - age).toISOString(),
    pageCount: 16 + (seed(series.id, number, "pages") % 9),
  };
}

function buildPages(number: number): Page[] {
  const { id, pageCount } = buildChapter(number);
  const offset = seed(id) % PAGE_POOL;
  return Array.from({ length: pageCount }, (_, i) => ({
    index: i + 1,
    url: `/placeholders/pages/page-${String(((offset + i) % PAGE_POOL) + 1).padStart(2, "0")}.webp`,
    ...PAGE_SIZE,
  }));
}

/** La série du site. */
export async function getSeries(): Promise<Manga> {
  "use cache";
  await wait();
  return series;
}

/** Arcs, dans l'ordre de lecture. */
export async function getArcs(): Promise<Arc[]> {
  "use cache";
  await wait();
  return arcs;
}

/** Arc qui contient le chapitre `number`. */
export async function getArcOf(number: number): Promise<Arc | null> {
  "use cache";
  await wait();
  return arcs.find((a) => number >= a.start && number <= a.end) ?? null;
}

/** Tous les chapitres, du plus récent au plus ancien. */
export async function getChapters(): Promise<Chapter[]> {
  "use cache";
  await wait();
  return Array.from({ length: series.chapterCount }, (_, i) => buildChapter(series.chapterCount - i));
}

export async function getChapter(number: number): Promise<Chapter | null> {
  "use cache";
  await wait();
  return isChapter(number) ? buildChapter(number) : null;
}

/** Pages d'un chapitre, dans l'ordre de lecture. */
export async function getPages(number: number): Promise<Page[]> {
  "use cache";
  await wait();
  return isChapter(number) ? buildPages(number) : [];
}

/** Commentaires d'un chapitre, du plus récent au plus ancien. */
export async function getComments(number: number): Promise<Comment[]> {
  "use cache";
  await wait();
  if (!isChapter(number)) return [];
  const { id: chapterId, publishedAt } = buildChapter(number);
  const { authors, bodies } = catalog.comments;
  const published = Date.parse(publishedAt);
  const count = 3 + (seed(chapterId, "count") % 5);
  return Array.from({ length: count }, (_, i) => {
    const s = seed(chapterId, i);
    const a = s % authors.length;
    return {
      id: `${chapterId}-m${i + 1}`,
      chapterId,
      author: authors[a],
      avatarUrl: `/placeholders/avatars/avatar-${String((a % 8) + 1).padStart(2, "0")}.webp`,
      body: bodies[Math.floor(s / authors.length) % bodies.length],
      // Commentaires répartis sur les heures qui suivent la sortie.
      createdAt: new Date(published + (count - i) * (5 + (s % 15)) * 60_000).toISOString(),
    };
  });
}

/** Personnages, par ordre d'apparition. */
export async function getCharacters(): Promise<Character[]> {
  "use cache";
  await wait();
  return characters;
}

/** Glossaire, par ordre d'apparition. */
export async function getGlossary(): Promise<GlossaryEntry[]> {
  "use cache";
  await wait();
  return catalog.glossary;
}

/**
 * Adresses à mettre en cache pour lire un arc hors ligne :
 * la page de chaque chapitre et toutes ses images.
 */
export async function getArcOfflineUrls(slug: string): Promise<string[] | null> {
  "use cache";
  await wait();
  const arc = arcs.find((a) => a.slug === slug);
  if (!arc) return null;
  const urls = new Set<string>();
  for (let n = arc.start; n <= arc.end; n++) {
    urls.add(`/lire/${n}`);
    for (const p of buildPages(n)) urls.add(p.url);
  }
  return [...urls];
}
