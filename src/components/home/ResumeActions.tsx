"use client";

import { List, Play } from "lucide-react";
import { Button } from "@/components/ui";
import { useProgress } from "@/lib/progress";
import { CHAPTERS_PATH, chapterHref } from "@/lib/routes";
import type { Arc } from "@/lib/types";

type ResumeActionsProps = {
  mangaId: string;
  latest: number;
  arcs: Arc[];
};

/**
 * Bouton principal de l'accueil : « Commencer » la première fois, puis reprise
 * immédiate à la page quittée, ou au chapitre suivant si le dernier est fini.
 */
export function ResumeActions({ mangaId, latest, arcs }: ResumeActionsProps) {
  const progress = useProgress(mangaId);

  if (progress === undefined) {
    return <div aria-hidden className="skeleton h-13 w-72 rounded-button" />;
  }

  if (progress === null) {
    return (
      <div className="flex flex-wrap gap-3">
        <Button href={chapterHref(1)} variant="white" size="lg" leftIcon={<Play className="size-4 fill-current" />}>
          Commencer la lecture
        </Button>
        <Button href={chapterHref(latest)} variant="glass" size="lg">
          Chapitre {latest}
        </Button>
      </div>
    );
  }

  const finished = progress.page >= progress.totalPages;
  const upToDate = finished && progress.chapterNumber >= latest;
  const chapter = finished && !upToDate ? progress.chapterNumber + 1 : progress.chapterNumber;
  const page = finished ? 1 : progress.page;
  const arc = arcs.find((a) => chapter >= a.start && chapter <= a.end);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Button
          href={chapterHref(chapter, page)}
          variant="white"
          size="lg"
          leftIcon={<Play className="size-4 fill-current" />}
        >
          {upToDate
            ? `Relire le chapitre ${chapter}`
            : finished || page <= 1
              ? `Continuer · Chapitre ${chapter}`
              : `Reprendre · Chapitre ${chapter}, page ${page}`}
        </Button>
        <Button href={CHAPTERS_PATH} variant="glass" size="lg" leftIcon={<List className="size-4" />}>
          Chapitres
        </Button>
      </div>
      {arc && (
        <p className="text-sm text-text-muted">
          Arc {arc.number} · {arc.title}
        </p>
      )}
    </div>
  );
}
