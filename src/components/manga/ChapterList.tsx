"use client";

import { BookOpen, ChevronRight, Download, Search, X } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { Button, IconButton, Pill, SearchField } from "@/components/ui";

export type ChapterRow = {
  number: number;
  title: string;
  /** Date déjà formatée côté serveur (évite les écarts de fuseau à l'hydratation). */
  date: string;
  dateTime: string;
};

type ChapterListProps = {
  slug: string;
  /** Chapitres du plus récent au plus ancien. */
  chapters: ChapterRow[];
};

const PAGE_SIZE = 30;

/** Liste des chapitres : recherche par numéro ou titre, affichage par lots de 30. */
export function ChapterList({ slug, chapters }: ChapterListProps) {
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const deferredQuery = useDeferredValue(query);

  const q = deferredQuery.trim().toLowerCase();
  const filtered = q
    ? chapters.filter((c) => String(c.number).startsWith(q) || c.title.toLowerCase().includes(q))
    : chapters;
  const shown = filtered.slice(0, visible);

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

        {searching ? (
          <div className="flex w-full items-center gap-2 sm:w-80">
            <SearchField
              label="Rechercher un chapitre"
              placeholder="Numéro ou titre…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisible(PAGE_SIZE);
              }}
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

      {shown.length > 0 ? (
        <ol className="flex flex-col gap-2">
          {shown.map((c) => (
            <li
              key={c.number}
              className="group flex items-center gap-2 rounded-card border border-border bg-bg-secondary pr-2 transition-colors duration-300 ease-ui hover:border-border-hover hover:bg-bg-elevated"
            >
              <Link
                href={`/manga/${slug}/${c.number}`}
                className="flex min-w-0 flex-1 items-center gap-4 rounded-card py-4 pl-5 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="w-28 shrink-0 whitespace-nowrap text-sm font-bold text-accent tabular-nums">
                  Chapitre {c.number}
                </span>
                <span className="min-w-0 flex-1 truncate font-medium text-text-primary">{c.title}</span>
                <time dateTime={c.dateTime} className="hidden shrink-0 text-sm text-text-muted sm:block">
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
              <ChevronRight aria-hidden className="size-4 shrink-0 text-text-muted transition-colors duration-300 group-hover:text-text-primary" />
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-card border border-border bg-bg-secondary px-5 py-8 text-center text-sm text-text-muted">
          Aucun chapitre ne correspond à « {query.trim()} ».
        </p>
      )}

      {filtered.length > visible && (
        <Button variant="dark" className="self-center" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
          Afficher plus ({filtered.length - visible} restants)
        </Button>
      )}
    </section>
  );
}
