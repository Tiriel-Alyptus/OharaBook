"use client";

import { SectionTitle } from "@/components/ui";
import { ChapterRow, type ChapterSummary } from "@/components/series/ChapterRow";
import { useProgress, useReadChapters } from "@/lib/progress";
import { CHAPTERS_PATH } from "@/lib/routes";

/** Derniers chapitres parus, du plus récent au plus ancien. */
export function LatestChapters({ mangaId, chapters }: { mangaId: string; chapters: ChapterSummary[] }) {
  const read = useReadChapters(mangaId);
  const progress = useProgress(mangaId);
  return (
    <section aria-labelledby="latest-title" className="space-y-6">
      <SectionTitle id="latest-title" action={{ label: "Tous les chapitres", href: CHAPTERS_PATH }}>
        Derniers chapitres
      </SectionTitle>
      <ol className="flex flex-col gap-2">
        {chapters.map((c, i) => {
          const inProgress =
            progress?.chapterNumber === c.number && progress.page < progress.totalPages
              ? { page: progress.page, total: progress.totalPages }
              : undefined;
          return (
            <ChapterRow key={c.number} chapter={c} read={read.has(c.number)} resume={inProgress} isNew={i === 0} />
          );
        })}
      </ol>
    </section>
  );
}
