"use client";

import { Check, Play } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useProgress, useReadChapters } from "@/lib/progress";
import { libraryVolumeHref, localSeriesId } from "@/lib/routes";

type VolumeGridProps = { slug: string; volumes: number[] };

/** Tomes d'une série locale, avec la reprise de lecture et les tomes lus. */
export function VolumeGrid({ slug, volumes }: VolumeGridProps) {
  const id = localSeriesId(slug);
  const progress = useProgress(id);
  const read = useReadChapters(id);
  const current = progress?.chapterNumber;

  return (
    <div className="space-y-8">
      {progress ? (
        <Button
          href={libraryVolumeHref(slug, progress.chapterNumber, progress.page)}
          leftIcon={<Play aria-hidden className="size-4" />}
        >
          Reprendre le tome {progress.chapterNumber} · page {progress.page}
        </Button>
      ) : (
        volumes.length > 0 && (
          <Button href={libraryVolumeHref(slug, volumes[0])} leftIcon={<Play aria-hidden className="size-4" />}>
            Commencer au tome {volumes[0]}
          </Button>
        )
      )}

      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8">
        {volumes.map((n) => {
          const isRead = read.has(n);
          const isCurrent = n === current;
          return (
            <li key={n}>
              <Link
                href={libraryVolumeHref(slug, n, isCurrent ? progress?.page : undefined)}
                aria-label={`Tome ${n}${isRead ? ", lu" : ""}${isCurrent ? ", en cours" : ""}`}
                className={cn(
                  "relative flex aspect-[2/3] flex-col items-center justify-center rounded-card border bg-bg-secondary",
                  "transition-all duration-300 ease-ui hover:border-border-hover hover:bg-bg-elevated",
                  "focus-visible:outline-2 focus-visible:outline-accent",
                  isCurrent ? "border-accent" : "border-border",
                  isRead && !isCurrent && "opacity-60",
                )}
              >
                <span className="label-tech text-text-muted">Tome</span>
                <span className="text-3xl font-black tabular-nums">{n}</span>
                {isRead && (
                  <Check aria-hidden className="absolute top-2 right-2 size-4 text-accent" />
                )}
                {isCurrent && progress && (
                  <span
                    aria-hidden
                    className="absolute inset-x-2 bottom-2 h-1 overflow-hidden rounded-full bg-border"
                  >
                    <span
                      className="block h-full bg-accent"
                      style={{ width: `${(progress.page / progress.totalPages) * 100}%` }}
                    />
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
