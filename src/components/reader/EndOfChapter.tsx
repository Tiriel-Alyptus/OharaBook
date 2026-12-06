"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { CHAPTERS_PATH, chapterHref } from "@/lib/routes";

/** Délai avant le passage automatique au chapitre suivant (aligné sur --animate-countdown). */
const AUTO_NEXT_MS = 4000;

export type NextChapter = {
  number: number;
  title: string;
  /** Titre de l'arc, si le chapitre suivant en ouvre un nouveau. */
  newArc?: string;
};

type EndOfChapterProps = {
  chapter: number;
  next: NextChapter | null;
  /** Visible à l'écran : lance le compte à rebours. */
  active: boolean;
  onNext: () => void;
};

/** Fin de chapitre : chapitre suivant mis en avant, ouvert seul après quelques secondes. */
export function EndOfChapter({ chapter, next, active, onNext }: EndOfChapterProps) {
  const [stayed, setStayed] = useState(false);
  const counting = active && !stayed && !!next;

  useEffect(() => {
    if (!counting) return;
    const id = setTimeout(onNext, AUTO_NEXT_MS);
    return () => clearTimeout(id);
  }, [counting, onNext]);

  // Quitter puis revenir sur la fin relance le passage automatique.
  const [wasActive, setWasActive] = useState(active);
  if (active !== wasActive) {
    setWasActive(active);
    if (!active) setStayed(false);
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-5 px-4 py-16 text-center">
      <p className="label-tech text-text-muted">Fin du chapitre {chapter}</p>
      {next ? (
        <>
          <Link
            href={chapterHref(next.number)}
            className="group w-full overflow-hidden rounded-card border border-border-accent bg-bg-secondary text-left transition-colors duration-300 hover:bg-bg-elevated focus-visible:outline-2 focus-visible:outline-accent"
          >
            <div className="flex items-center gap-4 p-5">
              <div className="min-w-0 flex-1">
                {next.newArc && <p className="label-tech text-accent">Nouvel arc · {next.newArc}</p>}
                <p className="text-sm text-text-muted">Chapitre {next.number}</p>
                <p className="truncate text-lg font-bold">{next.title}</p>
              </div>
              <ArrowRight aria-hidden className="size-5 shrink-0 text-accent transition-transform duration-300 group-hover:translate-x-1" />
            </div>
            <div className="h-1 bg-bg-input">
              {counting && <div key={String(counting)} className="h-full origin-left bg-accent animate-countdown" />}
            </div>
          </Link>
          {counting && (
            <Button variant="ghost" size="sm" onClick={() => setStayed(true)}>
              Rester sur ce chapitre
            </Button>
          )}
        </>
      ) : (
        <>
          <p className="text-2xl font-black">Tu es à jour.</p>
          <p className="text-text-description">Le chapitre {chapter + 1} n&apos;est pas encore sorti.</p>
          <Button href={CHAPTERS_PATH} variant="glass">
            Tous les chapitres
          </Button>
        </>
      )}
    </div>
  );
}
