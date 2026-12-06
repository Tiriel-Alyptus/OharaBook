import { shortDate } from "./format";
import type { Chapter } from "./types";
import type { ChapterSummary } from "@/components/series/ChapterRow";

/** Version allégée d'un chapitre pour les listes (date formatée côté serveur). */
export const toSummary = (c: Chapter): ChapterSummary => ({
  number: c.number,
  title: c.title,
  date: shortDate(c.publishedAt),
  dateTime: c.publishedAt,
});
