/**
 * Contrat de données d'OharaBook.
 * Toutes les dates sont des chaînes ISO 8601 (UTC).
 */

export type MangaStatus = "ongoing" | "completed";

export interface Manga {
  id: string;
  slug: string;
  title: string;
  author: string;
  /** Résumé long, en français. */
  synopsis: string;
  status: MangaStatus;
  genres: string[];
  /** Couverture au ratio 2:3. */
  coverUrl: string;
  /** Illustration large (16:9) pour le hero. */
  bannerUrl: string;
  chapterCount: number;
  /** Date du dernier chapitre publié. */
  updatedAt: string;
}

export interface Chapter {
  id: string;
  mangaId: string;
  number: number;
  title: string;
  publishedAt: string;
  pageCount: number;
}

export interface Page {
  /** Position dans le chapitre, à partir de 1. */
  index: number;
  url: string;
  width: number;
  height: number;
}

export interface ReadingProgress {
  mangaId: string;
  chapterId: string;
  chapterNumber: number;
  /** Page courante, à partir de 1. */
  page: number;
  totalPages: number;
  updatedAt: string;
}

export interface Comment {
  id: string;
  chapterId: string;
  author: string;
  avatarUrl: string;
  body: string;
  createdAt: string;
}
