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

/** Arc narratif : une suite de chapitres consécutifs. */
export interface Arc {
  slug: string;
  /** Position dans la série, à partir de 1. */
  number: number;
  title: string;
  /** Accroche courte, sans spoiler. */
  summary: string;
  /** Premier et dernier chapitre (inclus). */
  start: number;
  end: number;
  /** Illustration 16:9. */
  imageUrl: string;
}

/** Fiche personnage, visible une fois `firstChapter` atteint. */
export interface Character {
  slug: string;
  name: string;
  role: string;
  description: string;
  firstChapter: number;
  imageUrl: string;
}

/** Terme du glossaire, visible une fois `firstChapter` atteint. */
export interface GlossaryEntry {
  term: string;
  definition: string;
  firstChapter: number;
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
