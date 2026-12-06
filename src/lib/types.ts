/**
 * Contrat de données partagé par tous les écrans.
 * Stub minimal : remplacé par la version du thread « données fictives ».
 */
export type MangaStatus = "ongoing" | "completed";

export type Manga = {
  id: string;
  slug: string;
  title: string;
  author: string;
  synopsis: string;
  status: MangaStatus;
  genres: string[];
  coverUrl: string;
  bannerUrl: string;
  chapterCount: number;
  /** ISO 8601. */
  updatedAt: string;
};

export type Chapter = {
  id: string;
  mangaId: string;
  number: number;
  title: string;
  /** ISO 8601. */
  publishedAt: string;
  pageCount: number;
};
