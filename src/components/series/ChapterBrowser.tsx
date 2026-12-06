"use client";

import { Search, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDeferredValue, useState } from "react";
import { Button, IconButton, Pill, SearchField } from "@/components/ui";
import { useProgress, useReadChapters } from "@/lib/progress";
import { CHAPTERS_PATH } from "@/lib/routes";
import type { Arc } from "@/lib/types";
import { ArcStrip } from "./ArcStrip";
import { ChapterRow, type ChapterSummary } from "./ChapterRow";
import { OfflineButton } from "./OfflineButton";

type ChapterBrowserProps = {
  mangaId: string;
  arcs: Arc[];
  /** Tous les chapitres, du premier au dernier. */
  chapters: ChapterSummary[];
};

const SEARCH_LIMIT = 60;

/**
 * Chapitres rangés par arc (?arc=slug), avec recherche dans toute la série (?q=).
 * Sans arc précisé, s'ouvre sur l'arc en cours de lecture.
 */
export function ChapterBrowser({ mangaId, arcs, chapters }: ChapterBrowserProps) {
  const router = useRouter();
  const params = useSearchParams();
  const progress = useProgress(mangaId);
  const read = useReadChapters(mangaId);

  const initialQuery = params.get("q") ?? "";
  const [searching, setSearching] = useState(initialQuery !== "");
  const [query, setQuery] = useState(initialQuery);
  const deferred = useDeferredValue(query).trim().toLowerCase();

  const reading = progress?.chapterNumber;
  const arc =
    arcs.find((a) => a.slug === params.get("arc")) ??
    arcs.find((a) => reading !== undefined && reading >= a.start && reading <= a.end) ??
    arcs[0];

  const closeSearch = () => {
    setSearching(false);
    setQuery("");
    if (params.has("q")) router.replace(`${CHAPTERS_PATH}?arc=${arc.slug}`, { scroll: false });
  };

  const resumeOf = (n: number) =>
    progress && progress.chapterNumber === n && progress.page < progress.totalPages
      ? { page: progress.page, total: progress.totalPages }
      : undefined;

  const results = deferred
    ? chapters.filter((c) => String(c.number).startsWith(deferred) || c.title.toLowerCase().includes(deferred))
    : [];
  const arcChapters = chapters.slice(arc.start - 1, arc.end);
  const length = arc.end - arc.start + 1;
  const done = arcChapters.filter((c) => read.has(c.number)).length;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-3 text-3xl font-black tracking-hero sm:text-4xl">
          Chapitres
          <Pill variant="count" className="py-0.5 text-xs">
            {chapters.length}
          </Pill>
        </h1>
        {searching ? (
          <div className="flex w-full items-center gap-2 sm:w-80">
            <SearchField
              label="Rechercher un chapitre"
              placeholder="Numéro ou titre…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && closeSearch()}
              autoFocus
              className="flex-1"
            />
            <IconButton label="Fermer la recherche" icon={<X />} variant="ghost" size="sm" onClick={closeSearch} />
          </div>
        ) : (
          <Button variant="glass" size="sm" leftIcon={<Search className="size-4" />} onClick={() => setSearching(true)}>
            Rechercher
          </Button>
        )}
      </div>

      {deferred ? (
        <section aria-label="Résultats de la recherche" className="flex flex-col gap-2">
          {results.length > 0 ? (
            <ol className="flex flex-col gap-2">
              {results.slice(0, SEARCH_LIMIT).map((c) => (
                <ChapterRow key={c.number} chapter={c} read={read.has(c.number)} resume={resumeOf(c.number)} />
              ))}
            </ol>
          ) : (
            <p className="rounded-card border border-border bg-bg-secondary px-5 py-8 text-center text-sm text-text-muted">
              Aucun chapitre ne correspond à « {query.trim()} ».
            </p>
          )}
          {results.length > SEARCH_LIMIT && (
            <p className="text-center text-sm text-text-muted">
              {results.length - SEARCH_LIMIT} autres résultats : précise ta recherche.
            </p>
          )}
        </section>
      ) : (
        <>
          <ArcStrip mangaId={mangaId} arcs={arcs} selected={arc.slug} />

          <section aria-labelledby="arc-title" className="flex flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <p className="label-tech text-text-muted">
                  Arc {arc.number} · Chapitres {arc.start} à {arc.end}
                  {done > 0 && ` · ${done}/${length} lus`}
                </p>
                <h2 id="arc-title" className="text-2xl font-bold">
                  {arc.title}
                </h2>
                <p className="text-text-description">{arc.summary}</p>
              </div>
              <OfflineButton slug={arc.slug} />
            </div>
            <ol className="flex flex-col gap-2">
              {arcChapters.map((c) => (
                <ChapterRow key={c.number} chapter={c} read={read.has(c.number)} resume={resumeOf(c.number)} />
              ))}
            </ol>
          </section>
        </>
      )}
    </div>
  );
}
