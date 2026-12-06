/** Chemins des pages, partagés par tous les écrans. */

export const mangaHref = (slug: string) => `/manga/${slug}`;

export const chapterHref = (slug: string, number: number, page?: number) =>
  `/manga/${slug}/${number}${page && page > 1 ? `?page=${page}` : ""}`;
