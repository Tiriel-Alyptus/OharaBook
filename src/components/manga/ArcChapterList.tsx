"use client";

import { ArrowDownUp, BookOpen, Check, ChevronRight, LayoutGrid, List, Search, X } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { Button, IconButton, Pill, ProgressBar, SearchField } from "@/components/ui";
import { ARCS, arcOfChapter, type Arc } from "@/data/arcs";
import { cn } from "@/lib/cn";
import { setChaptersRead, useProgress, useReadChapters } from "@/lib/progress";
import { chapterHref } from "@/lib/routes";
import { ArcCard } from "./ArcCard";

export type ChapterRow = {
  number: number;
  title: string;
  /** Date déjà formatée côté serveur (évite les écarts de fuseau à l'hydratation). */
  date: string;
  dateTime: string;
};

type ArcChapterListProps = {
  mangaId: string;
  slug: string;
  /** Chapitres du plus récent au plus ancien. */
  chapters: ChapterRow[];
  /** Dossier des visuels d'arc (`<dossier>/<id-de-l-arc>.webp`) ; sans lui, simple dégradé. */
  artBase?: string;
};

type Group = { arc: Arc; rows: ChapterRow[] };
type View = "arcs" | "list";

const LIST_STEP = 60;

const matches = (c: ChapterRow, q: string) => String(c.number).startsWith(q) || c.title.toLowerCase().includes(q);

/**
 * Chapitres d'un manga : par arc (vue par défaut) avec progression de lecture,
 * ou en liste continue. Les chapitres lus viennent du stockage local du navigateur.
 */
export function ArcChapterList({ mangaId, slug, chapters, artBase }: ArcChapterListProps) {
  const [view, setView] = useState<View>("arcs");
  const [newestFirst, setNewestFirst] = useState(false);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [openOverride, setOpenOverride] = useState<Set<string> | null>(null);
  const [visible, setVisible] = useState(LIST_STEP);

  const read = useReadChapters(mangaId);
  const progress = useProgress(mangaId);

  const oldestFirst = useMemo(() => [...chapters].sort((a, b) => a.number - b.number), [chapters]);
  const ordered = newestFirst ? chapters : oldestFirst;

  const groups = useMemo<Group[]>(() => {
    const byArc = new Map<string, ChapterRow[]>();
    for (const row of ordered) {
      const id = arcOfChapter(row.number).id;
      (byArc.get(id) ?? byArc.set(id, []).get(id)!).push(row);
    }
    const list = ARCS.filter((a) => byArc.has(a.id)).map((arc) => ({ arc, rows: byArc.get(arc.id)! }));
    return newestFirst ? list.reverse() : list;
  }, [ordered, newestFirst]);

  const q = deferredQuery.trim().toLowerCase();
  const shownGroups = useMemo(
    () => (q ? groups.map((g) => ({ ...g, rows: g.rows.filter((c) => matches(c, q)) })).filter((g) => g.rows.length > 0) : groups),
    [groups, q],
  );
  const shownList = useMemo(() => (q ? ordered.filter((c) => matches(c, q)) : ordered), [ordered, q]);

  // Progression globale et reprise de lecture.
  const readTotal = useMemo(() => chapters.filter((c) => read.has(c.number)).length, [chapters, read]);
  const currentChapter = progress?.chapterNumber;
  const currentArcId = currentChapter !== undefined ? arcOfChapter(currentChapter).id : undefined;
  const resumeHref = progress ? chapterHref(slug, progress.chapterNumber, progress.page) : undefined;

  // Sans choix de l'utilisateur, seul l'arc en cours de lecture est déplié.
  const open = openOverride ?? new Set(currentArcId ? [currentArcId] : []);
  const toggle = (id: string) => {
    const next = new Set(open);
    if (!next.delete(id)) next.add(id);
    setOpenOverride(next);
  };

  const closeSearch = () => {
    setSearching(false);
    setQuery("");
  };

  return (
    <section id="chapitres" aria-labelledby="chapters-title" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="chapters-title" className="flex items-center gap-3 text-2xl font-bold text-text-primary">
          <BookOpen aria-hidden className="size-6 text-accent" />
          Chapitres
          <Pill variant="count" className="py-0.5 text-xs">
            {chapters.length}
          </Pill>
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Affichage des chapitres" className="flex rounded-button border border-border bg-bg-secondary p-0.5">
            {(
              [
                ["arcs", "Par arc", LayoutGrid],
                ["list", "Liste", List],
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                aria-pressed={view === value}
                onClick={() => setView(value)}
                className={cn(
                  "flex items-center gap-1.5 rounded-button px-3 py-1.5 text-sm font-semibold transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-accent",
                  view === value ? "bg-accent text-text-primary" : "text-text-secondary hover:text-text-primary",
                )}
              >
                <Icon aria-hidden className="size-4" />
                {label}
              </button>
            ))}
          </div>

          <Button
            variant="glass"
            size="sm"
            leftIcon={<ArrowDownUp className="size-4" />}
            onClick={() => setNewestFirst((v) => !v)}
          >
            {newestFirst ? "Plus récents d'abord" : "Ordre de lecture"}
          </Button>

          {searching ? (
            <div className="flex w-full items-center gap-2 sm:w-72">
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
      </div>

      {/* Progression globale */}
      <div className="flex flex-col gap-3 rounded-card border border-border bg-bg-secondary p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5">
        <div className="min-w-0 flex-1 space-y-2">
          <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-text-secondary">
            <span className="text-lg font-bold text-text-primary tabular-nums">
              {readTotal} / {chapters.length}
            </span>
            chapitres lus
            {progress && (
              <span className="text-text-muted">
                · dernière lecture : chapitre {progress.chapterNumber}, page {progress.page}
              </span>
            )}
          </p>
          <ProgressBar label="Progression de lecture" value={readTotal} max={chapters.length} />
        </div>
        {resumeHref ? (
          <Button href={resumeHref} variant="primary-red" size="md" rightIcon={<ChevronRight className="size-4" />}>
            Reprendre le chapitre {progress!.chapterNumber}
          </Button>
        ) : (
          <p className="flex items-center gap-2 text-sm text-text-muted">
            <Check aria-hidden className="size-4 text-accent" />
            Ta progression est enregistrée dans ce navigateur.
          </p>
        )}
      </div>

      {view === "arcs" ? (
        shownGroups.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {shownGroups.map(({ arc, rows }, i) => (
              <ArcCard
                key={arc.id}
                slug={slug}
                arc={arc}
                rows={rows}
                read={read}
                artUrl={artBase ? `${artBase}/${arc.id}.webp` : undefined}
                // Pendant une recherche, tous les arcs contenant un résultat sont dépliés.
                expanded={q ? true : open.has(arc.id)}
                locked={!!q}
                currentChapter={arc.id === currentArcId ? currentChapter : undefined}
                priority={i < 2}
                onToggle={() => toggle(arc.id)}
                onMarkArc={(numbers, isRead) => setChaptersRead(mangaId, numbers, isRead)}
              />
            ))}
          </div>
        ) : (
          <Empty query={query} />
        )
      ) : shownList.length > 0 ? (
        <>
          <ol className="flex flex-col gap-2">
            {shownList.slice(0, visible).map((c) => {
              const isRead = read.has(c.number);
              return (
                <li key={c.number}>
                  <Link
                    href={chapterHref(slug, c.number)}
                    className="group flex items-center gap-4 rounded-card border border-border bg-bg-secondary py-4 pr-3 pl-5 transition-colors duration-300 ease-ui hover:border-border-hover hover:bg-bg-elevated focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <span className={cn("w-28 shrink-0 text-sm font-bold whitespace-nowrap tabular-nums", isRead ? "text-text-muted" : "text-accent")}>
                      Chapitre {c.number}
                    </span>
                    <span className={cn("min-w-0 flex-1 truncate font-medium", isRead ? "text-text-muted" : "text-text-primary")}>
                      {c.title}
                      <span className="ml-2 hidden text-xs text-text-muted sm:inline">{arcOfChapter(c.number).name}</span>
                    </span>
                    {isRead && <Check aria-label="Lu" className="size-4 shrink-0 text-accent" />}
                    <time dateTime={c.dateTime} className="hidden shrink-0 text-sm text-text-muted md:block">
                      {c.date}
                    </time>
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-text-muted transition-colors duration-300 group-hover:text-text-primary" />
                  </Link>
                </li>
              );
            })}
          </ol>
          {visible < shownList.length && (
            <Button variant="glass" size="md" className="self-center" onClick={() => setVisible((v) => v + LIST_STEP)}>
              Afficher plus ({shownList.length - visible} restants)
            </Button>
          )}
        </>
      ) : (
        <Empty query={query} />
      )}
    </section>
  );
}

function Empty({ query }: { query: string }) {
  return (
    <p className="rounded-card border border-border bg-bg-secondary px-5 py-8 text-center text-sm text-text-muted">
      Aucun chapitre ne correspond à « {query.trim()} ».
    </p>
  );
}
