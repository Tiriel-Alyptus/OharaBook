"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { Carousel, ProgressBar } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useProgress, useReadChapters } from "@/lib/progress";
import { arcHref } from "@/lib/routes";
import type { Arc } from "@/lib/types";
import { MangaCover } from "./MangaCover";

type ArcStripProps = {
  mangaId: string;
  arcs: Arc[];
  /** Arc mis en avant (page Chapitres) ; sinon l'arc en cours de lecture. */
  selected?: string;
  title?: string;
  action?: { label: string; href: string };
};

/** Frise des arcs, avec la progression de lecture de chacun. */
export function ArcStrip({ mangaId, arcs, selected, title, action }: ArcStripProps) {
  const read = useReadChapters(mangaId);
  const progress = useProgress(mangaId);
  const current = progress ? arcs.find((a) => progress.chapterNumber >= a.start && progress.chapterNumber <= a.end) : undefined;
  const focus = arcs.findIndex((a) => a.slug === (selected ?? current?.slug));

  return (
    <Carousel title={title} titleId="arcs-title" action={action} focusIndex={focus >= 0 ? focus : undefined}>
      {arcs.map((arc) => {
        const length = arc.end - arc.start + 1;
        let done = 0;
        for (let n = arc.start; n <= arc.end; n++) if (read.has(n)) done++;
        const isSelected = arc.slug === selected;
        const isCurrent = arc.slug === current?.slug;
        const finished = done === length;
        return (
          <Link
            key={arc.slug}
            href={arcHref(arc.slug)}
            scroll={!selected}
            aria-current={isSelected ? "page" : undefined}
            className={cn(
              "group w-60 shrink-0 snap-start overflow-hidden rounded-card border bg-bg-secondary transition-all duration-300 ease-ui sm:w-64",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              isSelected ? "border-accent" : "border-border hover:border-border-hover hover:bg-bg-elevated",
            )}
          >
            <div className="relative aspect-video overflow-hidden">
              <MangaCover
                src={arc.imageUrl}
                title={arc.title}
                sizes="256px"
                className="transition-transform duration-500 ease-ui group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-linear-to-t from-bg-secondary via-transparent to-transparent" />
              {isCurrent && !finished && (
                <span className="label-tech absolute top-2 left-2 rounded-full bg-accent px-2.5 py-1 text-[0.625rem] text-text-primary">
                  En cours
                </span>
              )}
              {finished && (
                <span className="absolute top-2 left-2 grid size-6 place-items-center rounded-full bg-accent text-text-primary">
                  <Check aria-label="Arc terminé" className="size-3.5" />
                </span>
              )}
            </div>
            <div className="space-y-3 p-4 pt-1">
              <div>
                <p className="label-tech text-text-muted">Arc {arc.number}</p>
                <p
                  className={cn(
                    "truncate font-bold transition-colors duration-300",
                    isSelected ? "text-accent" : "group-hover:text-accent",
                  )}
                >
                  {arc.title}
                </p>
              </div>
              <div className="space-y-1.5">
                <ProgressBar size="thin" value={done} max={length} label={`Progression de l'arc ${arc.title}`} />
                <p className="text-xs text-text-muted tabular-nums">
                  Ch. {arc.start}–{arc.end}
                  {done > 0 && !finished && ` · ${done}/${length} lus`}
                </p>
              </div>
            </div>
          </Link>
        );
      })}
    </Carousel>
  );
}
