/** Chemins des pages, partagés par tous les écrans. */

export const mangaHref = (slug: string) => `/manga/${slug}`;

export const chapterHref = (slug: string, number: number, page?: number) =>
  `/manga/${slug}/${number}${page && page > 1 ? `?page=${page}` : ""}`;

/* --- Bibliothèque locale (PDF lus sur le disque, voir lib/local-library) --- */

export const LIBRARY_PATH = "/bibliotheque";

export const librarySeriesHref = (slug: string) => `${LIBRARY_PATH}/${slug}`;

export const libraryVolumeHref = (slug: string, number: number, page?: number) =>
  `${LIBRARY_PATH}/${slug}/${number}${page && page > 1 ? `?page=${page}` : ""}`;

/** Fichier PDF d'un tome, servi par la route API (requêtes partielles). */
export const libraryFileHref = (slug: string, number: number) => `/api/bibliotheque/${slug}/${number}`;

/** Identifiant de progression d'une série locale, distinct des séries du catalogue. */
export const localSeriesId = (slug: string) => `local:${slug}`;
