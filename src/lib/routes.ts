/** Chemins des pages, partagés par tous les écrans. */

/** Liseuse ; `page` (à partir de 1) reprend à une page précise. */
export const chapterHref = (number: number, page?: number) =>
  `/lire/${number}${page && page > 1 ? `?page=${page}` : ""}`;

/** Liste des chapitres, ouverte sur un arc. */
export const arcHref = (slug: string) => `/chapitres?arc=${slug}`;

export const CHAPTERS_PATH = "/chapitres";
export const UNIVERSE_PATH = "/univers";
export const MY_READING_PATH = "/ma-lecture";
