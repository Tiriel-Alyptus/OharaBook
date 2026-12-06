/** Chemins des pages, partagés par tous les écrans. */

export const mangaHref = (slug: string) => `/manga/${slug}`;

/** Carte interactive de l'équipage (One Piece uniquement). */
export const mapHref = (slug: string) => `/manga/${slug}/carte`;

export const chapterHref = (slug: string, number: number, page?: number) =>
  `/manga/${slug}/${number}${page && page > 1 ? `?page=${page}` : ""}`;
