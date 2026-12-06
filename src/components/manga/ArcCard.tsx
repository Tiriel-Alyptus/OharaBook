"use client";

import { Check, ChevronDown, ChevronRight, CircleCheck, Download, Undo2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button, IconButton, Pill, ProgressBar } from "@/components/ui";
import type { Arc } from "@/data/arcs";
import { cn } from "@/lib/cn";
import { chapterHref } from "@/lib/routes";
import type { ChapterRow } from "./ArcChapterList";

type ArcCardProps = {
  slug: string;
  arc: Arc;
  /** Chapitres de l'arc, dans l'ordre d'affichage. */
  rows: ChapterRow[];
  /** Numéros de chapitres déjà lus. */
  read: ReadonlySet<number>;
  /** Image d'illustration de l'arc (absente = simple dégradé). */
  artUrl?: string;
  expanded: boolean;
  /** Pendant une recherche, l'arc reste déplié et ne se replie pas. */
  locked: boolean;
  /** Chapitre en cours de lecture dans cet arc (reprise de lecture). */
  currentChapter?: number;
  priority?: boolean;
  onToggle: () => void;
  onMarkArc: (numbers: number[], isRead: boolean) => void;
};

/** Carte d'un arc : visuel en fond, progression, accès direct au prochain chapitre à lire. */
export function ArcCard({
  slug,
  arc,
  rows,
  read,
  artUrl,
  expanded,
  locked,
  currentChapter,
  priority,
  onToggle,
  onMarkArc,
}: ArcCardProps) {
  const numbers = rows.map((c) => c.number);
  const readCount = numbers.filter((n) => read.has(n)).length;
  const total = rows.length;
  const done = readCount === total;
  const started = readCount > 0;
  const ascending = [...numbers].sort((a, b) => a - b);
  const lo = ascending[0];
  const hi = ascending[ascending.length - 1];
  const nextUnread = ascending.find((n) => !read.has(n));
  const target = currentChapter ?? nextUnread ?? lo;
  const ctaLabel = done ? "Relire" : started || currentChapter ? "Reprendre" : "Commencer";
  const listId = `arc-${arc.id}-list`;

  return (
    <article
      id={`arc-${arc.id}`}
      className={cn(
        "overflow-hidden rounded-card border bg-bg-secondary transition-colors duration-300 ease-ui",
        done ? "border-accent/50" : "border-border hover:border-border-hover",
        expanded && "md:col-span-2",
      )}
    >
      <div className="group/arc relative isolate min-h-44 sm:min-h-48">
        {artUrl && (
          <Image
            src={artUrl}
            alt=""
            fill
            sizes="(min-width: 1152px) 560px, (min-width: 768px) 50vw, 100vw"
            quality={70}
            priority={priority}
            className="-z-20 object-cover object-center transition-transform duration-700 ease-ui group-hover/arc:scale-105"
          />
        )}
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-linear-to-t from-black/90 via-black/55 to-black/20"
        />

        <h3 className="contents">
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={listId}
            onClick={() => !locked && onToggle()}
            className="absolute inset-0 flex flex-col justify-between p-4 text-left text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent sm:p-5"
          >
            <span className="flex items-start justify-between gap-3">
              <span className="label-tech truncate text-white/70">{arc.saga}</span>
              <span className="flex shrink-0 items-center gap-2">
                {done && (
                  <span className="flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-white">
                    <CircleCheck aria-hidden className="size-3.5" />
                    Terminé
                  </span>
                )}
                <ChevronDown
                  aria-hidden
                  className={cn(
                    "size-5 text-white/80 transition-transform duration-300",
                    expanded && "rotate-180",
                  )}
                />
              </span>
            </span>

            <span className="block min-w-0 space-y-2 pr-0 sm:pr-40">
              <span className="block truncate text-2xl font-black leading-tight tracking-hero drop-shadow sm:text-3xl">
                {arc.name}
              </span>
              <span className="block text-sm text-white/75 tabular-nums">
                Ch. {lo}–{hi} · {total} chapitres
                {started && !done && <> · {readCount} lus</>}
              </span>
              <ProgressBar
                size="thin"
                label={`Progression de l'arc ${arc.name}`}
                value={readCount}
                max={total}
                className="bg-white/25"
              />
            </span>
          </button>
        </h3>

        <Button
          href={chapterHref(slug, target)}
          variant={done ? "dark" : "primary-red"}
          size="sm"
          className="absolute right-4 bottom-4 max-sm:hidden sm:right-5 sm:bottom-5"
        >
          {ctaLabel}
          <span className="tabular-nums">· Ch. {target}</span>
        </Button>
      </div>

      {/* Sur mobile, le bouton passe sous le visuel. */}
      <div className="px-4 pb-4 sm:hidden">
        <Button href={chapterHref(slug, target)} variant={done ? "dark" : "primary-red"} size="sm" className="w-full">
          {ctaLabel} · Ch. {target}
        </Button>
      </div>

      {expanded && (
        <div id={listId} className="border-t border-border">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm text-text-muted sm:px-5">
            <span className="tabular-nums">
              {readCount} / {total} chapitres lus
            </span>
            {done ? (
              <Button variant="ghost" size="sm" leftIcon={<Undo2 className="size-4" />} onClick={() => onMarkArc(numbers, false)}>
                Marquer comme non lu
              </Button>
            ) : (
              <Button variant="ghost" size="sm" leftIcon={<Check className="size-4" />} onClick={() => onMarkArc(numbers, true)}>
                Marquer l&apos;arc comme lu
              </Button>
            )}
          </div>
          <ol className="flex flex-col gap-2 p-3 pt-0">
            {rows.map((c) => {
              const isRead = read.has(c.number);
              const isCurrent = c.number === currentChapter;
              return (
                <li
                  key={c.number}
                  className={cn(
                    "group flex items-center gap-2 rounded-card border bg-bg-primary pr-2 transition-colors duration-300 ease-ui hover:border-border-hover hover:bg-bg-elevated",
                    isCurrent ? "border-accent/60" : "border-border",
                  )}
                >
                  <Link
                    href={chapterHref(slug, c.number)}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-card py-3.5 pl-4 focus-visible:outline-2 focus-visible:outline-accent sm:gap-4 sm:py-4 sm:pl-5"
                  >
                    {/* Sur mobile, le titre passe sous le numéro : sinon il ne lui reste que quelques lettres. */}
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-4">
                      <span
                        className={cn(
                          "shrink-0 text-sm font-bold whitespace-nowrap tabular-nums sm:w-28",
                          isRead ? "text-text-muted" : "text-accent",
                        )}
                      >
                        Chapitre {c.number}
                      </span>
                      <span
                        className={cn(
                          "min-w-0 truncate font-medium sm:flex-1",
                          isRead ? "text-text-muted" : "text-text-primary",
                        )}
                      >
                        {c.title}
                      </span>
                    </span>
                    {isCurrent && !isRead && <Pill variant="accent">En cours</Pill>}
                    {isRead && (
                      <span className="flex shrink-0 items-center gap-1 text-xs text-text-muted">
                        <Check aria-hidden className="size-4 text-accent" />
                        Lu
                      </span>
                    )}
                    <time dateTime={c.dateTime} className="hidden shrink-0 text-sm text-text-muted md:block">
                      {c.date}
                    </time>
                  </Link>
                  <IconButton
                    label={`Télécharger le chapitre ${c.number} (bientôt disponible)`}
                    icon={<Download />}
                    variant="ghost"
                    size="sm"
                    disabled
                    className="max-sm:hidden"
                  />
                  <ChevronRight
                    aria-hidden
                    className="size-4 shrink-0 text-text-muted transition-colors duration-300 group-hover:text-text-primary"
                  />
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </article>
  );
}
