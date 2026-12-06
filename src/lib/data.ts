/**
 * Accès aux données simulé : tout vient de `src/data/catalog.json`.
 * Les fonctions sont asynchrones (petite latence simulée) pour pouvoir être
 * remplacées par une vraie API sans toucher aux écrans.
 *
 * Côté serveur uniquement : chaque fonction est mise en cache (`"use cache"`),
 * ce qui permet le pré-rendu avec `cacheComponents`. Les composants client
 * reçoivent les données en props.
 */
import { cacheLife } from "next/cache";
import catalog from "@/data/catalog.json";
import {
  REMOTE_MANGA_IDS,
  fetchRemoteChapter,
  fetchRemoteChapters,
  imagesBaseUrl,
  signedPageUrl,
} from "./remote";
import type { Chapter, Comment, Manga, Page } from "./types";

const LATENCY_MS = 120;
const DAY = 86_400_000;
/** Écart entre deux chapitres d'une même série : une semaine. */
const CHAPTER_INTERVAL = 7 * DAY;
/** Format des pages de remplacement. */
const PAGE_SIZE = { width: 800, height: 1200 };
const PAGE_POOL = 12;

const wait = () => new Promise((r) => setTimeout(r, LATENCY_MS));

/** Les illustrations des mangas distants sont servies par le VPS (route publique /covers). */
const asset = (id: string, url: string) =>
  REMOTE_MANGA_IDS.has(id) ? `${imagesBaseUrl()}${url}` : url;

const mangas: Manga[] = catalog.mangas.map((m) => ({
  ...m,
  status: m.status as Manga["status"],
  coverUrl: asset(m.id, m.coverUrl),
  bannerUrl: asset(m.id, m.bannerUrl),
}));
const byId = new Map(mangas.map((m) => [m.id, m]));
const bySlug = new Map(mangas.map((m) => [m.slug, m]));

/** Hash déterministe (FNV-1a) pour varier titres, pages et commentaires. */
function seed(...parts: (string | number)[]) {
  let h = 2166136261;
  for (const c of parts.join(":")) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

const chapterId = (mangaId: string, number: number) => `${mangaId}-c${number}`;

function parseChapterId(id: string) {
  const match = /^(.+)-c(\d+)$/.exec(id);
  if (!match) return null;
  const manga = byId.get(match[1]);
  const number = Number(match[2]);
  if (!manga || number < 1 || number > manga.chapterCount) return null;
  return { manga, number };
}

function chapterTitle(manga: Manga, number: number) {
  const { heads, tails } = catalog.chapterTitleParts;
  const s = seed(manga.id, number);
  const head = heads[s % heads.length];
  const tail = tails[Math.floor(s / heads.length) % tails.length];
  return tail ? `${head} ${tail}` : head;
}

function buildChapter(manga: Manga, number: number): Chapter {
  const age = (manga.chapterCount - number) * CHAPTER_INTERVAL;
  return {
    id: chapterId(manga.id, number),
    mangaId: manga.id,
    number,
    title: chapterTitle(manga, number),
    publishedAt: new Date(Date.parse(manga.updatedAt) - age).toISOString(),
    pageCount: 16 + (seed(manga.id, number, "pages") % 9),
  };
}

/**
 * Chapitre d'un manga servi par l'API (VPS). L'API ne fournit ni titre ni date :
 * le titre reste vide et la date est estimée à raison d'un chapitre par semaine.
 */
function buildRemoteChapter(manga: Manga, number: number, pageCount: number): Chapter {
  const age = (manga.chapterCount - number) * CHAPTER_INTERVAL;
  return {
    id: chapterId(manga.id, number),
    mangaId: manga.id,
    number,
    title: "",
    publishedAt: new Date(Date.parse(manga.updatedAt) - age).toISOString(),
    pageCount,
  };
}

export async function getMangas(): Promise<Manga[]> {
  "use cache";
  await wait();
  return mangas;
}

export async function getMangaBySlug(slug: string): Promise<Manga | null> {
  "use cache";
  await wait();
  return bySlug.get(slug) ?? null;
}

/** Manga mis en avant dans le hero de l'accueil. */
export async function getFeatured(): Promise<Manga> {
  "use cache";
  await wait();
  return bySlug.get(catalog.featuredSlug) ?? mangas[0];
}

/** Mangas triés du plus récemment mis à jour au plus ancien. */
export async function getLatestReleases(limit = 12): Promise<Manga[]> {
  "use cache";
  await wait();
  return [...mangas]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, limit);
}

/** Tous les chapitres d'un manga, du plus récent au plus ancien. */
export async function getChapters(mangaId: string): Promise<Chapter[]> {
  "use cache";
  await wait();
  const manga = byId.get(mangaId);
  if (!manga) return [];
  if (REMOTE_MANGA_IDS.has(manga.id)) {
    const remote = await fetchRemoteChapters();
    return remote
      .map((c) => buildRemoteChapter(manga, c.number, c.pageCount))
      .sort((a, b) => b.number - a.number);
  }
  return Array.from({ length: manga.chapterCount }, (_, i) =>
    buildChapter(manga, manga.chapterCount - i),
  );
}

export async function getChapter(mangaId: string, number: number): Promise<Chapter | null> {
  "use cache";
  await wait();
  const manga = byId.get(mangaId);
  if (!manga || !Number.isInteger(number) || number < 1 || number > manga.chapterCount) {
    return null;
  }
  if (REMOTE_MANGA_IDS.has(manga.id)) {
    const remote = await fetchRemoteChapter(number);
    return remote ? buildRemoteChapter(manga, number, remote.pageCount) : null;
  }
  return buildChapter(manga, number);
}

/** Pages d'un chapitre, dans l'ordre de lecture. */
export async function getPages(chapterId: string): Promise<Page[]> {
  "use cache";
  // Les URL signées des chapitres distants valent au moins 24 h : le cache doit
  // expirer bien avant (ici 12 h).
  cacheLife({ stale: 300, revalidate: 3600, expire: 12 * 3600 });
  await wait();
  const parsed = parseChapterId(chapterId);
  if (!parsed) return [];
  if (REMOTE_MANGA_IDS.has(parsed.manga.id)) {
    const remote = await fetchRemoteChapter(parsed.number);
    return (remote?.pages ?? []).map((p) => ({
      index: p.index,
      url: signedPageUrl(remote!.folder, p.file),
      width: p.width,
      height: p.height,
    }));
  }
  const { pageCount } = buildChapter(parsed.manga, parsed.number);
  const offset = seed(chapterId) % PAGE_POOL;
  return Array.from({ length: pageCount }, (_, i) => ({
    index: i + 1,
    url: `/placeholders/pages/page-${String(((offset + i) % PAGE_POOL) + 1).padStart(2, "0")}.webp`,
    ...PAGE_SIZE,
  }));
}

/** Commentaires d'un chapitre, du plus récent au plus ancien. */
export async function getComments(chapterId: string): Promise<Comment[]> {
  "use cache";
  await wait();
  const parsed = parseChapterId(chapterId);
  if (!parsed) return [];
  const { authors, bodies } = catalog.comments;
  const published = Date.parse(buildChapter(parsed.manga, parsed.number).publishedAt);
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
