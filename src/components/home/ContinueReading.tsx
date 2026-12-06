"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ProgressBar, SectionTitle } from "@/components/ui";
import { MangaCover } from "@/components/manga/MangaCover";
import { RelativeTime } from "@/components/manga/RelativeTime";
import { useContinueReading } from "@/lib/progress";
import { chapterHref } from "@/lib/routes";
import type { Manga, ReadingProgress } from "@/lib/types";

type Entry = { manga: Manga; progress: ReadingProgress };

const MAX = 3;

/**
 * Lectures en cours, lues dans le navigateur.
 * La section n'apparaît que s'il y a au moins une lecture à reprendre.
 */
export function ContinueReading({ mangas }: { mangas: Manga[] }) {
  const progress = useContinueReading(MAX);
  const entries = useMemo<Entry[]>(() => {
    if (!progress) return [];
    const byId = new Map(mangas.map((m) => [m.id, m]));
    return progress.flatMap((p) => {
      const manga = byId.get(p.mangaId);
      return manga ? [{ manga, progress: p }] : [];
    });
  }, [progress, mangas]);

  if (entries.length === 0) return null;

  return (
    <section aria-labelledby="continue-title" className="space-y-6 animate-fade-in-zoom">
      <SectionTitle
        id="continue-title"
        action={{ label: "Tout voir", href: "/ma-liste" }}
      >
        Continuer la lecture
      </SectionTitle>
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {entries.map(({ manga, progress }) => (
          <li key={manga.id}>
            <Link
              href={chapterHref(manga.slug, progress.chapterNumber, progress.page)}
              className="group flex items-center gap-4 rounded-card border border-border bg-bg-secondary p-4 transition-all duration-300 ease-ui hover:border-border-hover hover:bg-bg-elevated focus-visible:outline-2 focus-visible:outline-accent"
            >
              <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded-button">
                <MangaCover src={manga.coverUrl} title={manga.title} sizes="56px" className="[&>span]:text-2xl" />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <p className="truncate font-bold transition-colors duration-300 group-hover:text-accent">
                  {manga.title}
                </p>
                <p className="text-sm text-text-secondary">
                  Chapitre {progress.chapterNumber} • Page {progress.page}
                </p>
                <ProgressBar
                  label={`Progression du chapitre ${progress.chapterNumber}`}
                  value={progress.page}
                  max={progress.totalPages}
                />
                <RelativeTime date={progress.updatedAt} className="block text-xs text-text-muted" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
