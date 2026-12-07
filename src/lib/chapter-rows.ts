import type { ChapterRow } from "@/components/manga/ArcChapterList";
import { shortDate } from "@/lib/format";
import type { Chapter } from "@/lib/types";

/** Lignes de la liste des chapitres, avec des dates déjà formatées côté serveur (pas d'écart de fuseau à l'hydratation). */
export const toChapterRows = (chapters: Chapter[]): ChapterRow[] =>
  chapters.map((c) => ({ number: c.number, title: c.title, date: shortDate(c.publishedAt), dateTime: c.publishedAt }));
