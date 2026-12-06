"use client";

import { BookOpen, ChevronDown, ChevronRight, Download, Search, X } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { ArcBackground } from "@/components/arc/ArcBackground";
import { themeOfArc } from "@/components/arc/themes";
import { Button, IconButton, Pill, SearchField } from "@/components/ui";
import { ARCS, arcOfChapter, type Arc } from "@/data/arcs";
import { cn } from "@/lib/cn";

export type ChapterRow = {
  number: number;
  title: string;
  /** Date déjà formatée côté serveur (évite les écarts de fuseau à l'hydratation). */
  date: string;
  dateTime: string;
};

type ArcChapterListProps = {
  slug: string;
  /** Chapitres du plus récent au plus ancien. */
  chapters: ChapterRow[];
};

type Group = { arc: Arc; rows: ChapterRow[] };

/**
 * Chapitres regroupés par arc, du plus récent au plus ancien.
 * Le fond Three.js de la page suit l'arc qui passe au milieu de l'écran.
 */
export function ArcChapterList({ slug, chapters }: ArcChapterListProps) {
  const groups = useMemo<Group[]>(() => {
    const byArc = new Map<string, ChapterRow[]>();
    for (const row of chapters) {
      const id = arcOfChapter(row.number).id;
      byArc.set(id, [...(byArc.get(id) ?? []), row]);
    }
    return ARCS.filter((a) => byArc.has(a.id))
      .map((arc) => ({ arc, rows: byArc.get(arc.id)! }))
      .reverse();
  }, [chapters]);

  const latestArcId = groups[0]?.arc.id ?? ARCS[ARCS.length - 1].id;
  const [open, setOpen] = useState<Set<string>>(() => new Set([latestArcId]));
  const [activeArc, setActiveArc] = useState(latestArcId);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const listRef = useRef<HTMLDivElement>(null);

  const q = deferredQuery.trim().toLowerCase();
  const shownGroups = useMemo(
    () =>
      q
        ? groups
            .map((g) => ({
              ...g,
              rows: g.rows.filter((c) => String(c.number).startsWith(q) || c.title.toLowerCase().includes(q)),
            }))
            .filter((g) => g.rows.length > 0)
        : groups,
    [groups, q],
  );

  // L'arc « actif » est celui qui traverse une bande fine au milieu de l'écran.
  useEffect(() => {
    const root = listRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveArc((entry.target as HTMLElement).dataset.arc ?? latestArcId);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    root.querySelectorAll("[data-arc]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [shownGroups, open, latestArcId]);

  const toggle = (id: string) => {
    setActiveArc(id);
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  };

  const closeSearch = () => {
    setSearching(false);
    setQuery("");
  };

  return (
    <section id="chapitres" aria-labelledby="chapters-title" className="flex flex-col gap-5">
      <ArcBackground arcId={activeArc} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="chapters-title" className="flex items-center gap-3 text-2xl font-bold text-text-primary">
          <BookOpen aria-hidden className="size-6 text-accent" />
          Chapitres
          <Pill variant="count" className="py-0.5 text-xs">
            {chapters.length}
          </Pill>
        </h2>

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
            Rechercher un chapitre
          </Button>
        )}
      </div>

      <div ref={listRef} className="flex flex-col gap-3">
        {shownGroups.length > 0 ? (
          shownGroups.map(({ arc, rows }) => {
            const expanded = q ? true : open.has(arc.id);
            const theme = themeOfArc(arc.id);
            const first = rows[rows.length - 1].number;
            const last = rows[0].number;
            return (
              <article
                key={arc.id}
                data-arc={arc.id}
                className={cn(
                  "overflow-hidden rounded-card border bg-black/60 backdrop-blur-lg transition-colors duration-300 ease-ui",
                  activeArc === arc.id ? "border-border-hover" : "border-border",
                )}
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`arc-${arc.id}`}
                    onClick={() => !q && toggle(arc.id)}
                    className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors duration-300 ease-ui hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <span
                      aria-hidden
                      className="h-10 w-1.5 shrink-0 rounded-full"
                      style={{ background: `linear-gradient(to bottom, ${theme.sky[1]}, ${theme.glow})` }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="label-tech block truncate text-text-secondary">{arc.saga}</span>
                      <span className="block truncate text-lg font-bold text-text-primary">{arc.name}</span>
                    </span>
                    <span className="hidden text-sm whitespace-nowrap text-text-secondary tabular-nums sm:block">
                      Ch. {first}–{last}
                    </span>
                    <Pill variant="count" className="py-0.5 text-xs">
                      {rows.length}
                    </Pill>
                    <ChevronDown
                      aria-hidden
                      className={cn("size-5 shrink-0 text-text-secondary transition-transform duration-300", expanded && "rotate-180")}
                    />
                  </button>
                </h3>

                {expanded && (
                  <ol id={`arc-${arc.id}`} className="flex flex-col gap-2 border-t border-border p-3">
                    {rows.map((c) => (
                      <li
                        key={c.number}
                        className="group flex items-center gap-2 rounded-card border border-border bg-black/25 pr-2 transition-colors duration-300 ease-ui hover:border-border-hover hover:bg-black/50"
                      >
                        <Link
                          href={`/manga/${slug}/${c.number}`}
                          className="flex min-w-0 flex-1 items-center gap-4 rounded-card py-4 pl-5 focus-visible:outline-2 focus-visible:outline-accent"
                        >
                          <span className="w-28 shrink-0 text-sm font-bold whitespace-nowrap text-accent tabular-nums">
                            Chapitre {c.number}
                          </span>
                          <span className="min-w-0 flex-1 truncate font-medium text-text-primary">{c.title}</span>
                          <time dateTime={c.dateTime} className="hidden shrink-0 text-sm text-text-secondary sm:block">
                            {c.date}
                          </time>
                        </Link>
                        <IconButton
                          label={`Télécharger le chapitre ${c.number} (bientôt disponible)`}
                          icon={<Download />}
                          variant="ghost"
                          size="sm"
                          disabled
                        />
                        <ChevronRight
                          aria-hidden
                          className="size-4 shrink-0 text-text-muted transition-colors duration-300 group-hover:text-text-primary"
                        />
                      </li>
                    ))}
                  </ol>
                )}
              </article>
            );
          })
        ) : (
          <p className="rounded-card border border-border bg-bg-secondary px-5 py-8 text-center text-sm text-text-muted">
            Aucun chapitre ne correspond à « {query.trim()} ».
          </p>
        )}
      </div>
    </section>
  );
}
