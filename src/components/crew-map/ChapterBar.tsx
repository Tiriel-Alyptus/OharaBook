"use client";

import { ChevronLeft, ChevronRight, Eye, EyeOff, RotateCcw } from "lucide-react";
import type { ChangeEvent, CSSProperties } from "react";
import { Button, IconButton } from "@/components/ui";
import { cn } from "@/lib/cn";

interface ChapterBarProps {
  /** Chapitre affiché : tout ce que montre la carte est daté de ce chapitre. */
  chapter: number;
  /** Dernier chapitre accessible : celui de la lecture, ou le dernier publié en mode spoilers. */
  limit: number;
  /** Chapitre le plus avancé atteint par le lecteur. */
  reading: number;
  spoilers: boolean;
  onMove: (chapter: number) => void;
  onToggleSpoilers: () => void;
  /** Doit positionner la barre (`absolute`, `sticky`…) : les étiquettes du téléphone s'y accrochent. */
  className: string;
}

/**
 * Curseur de chapitre de la carte. Sur téléphone, la ligne de commandes tient sur une seule ligne : « Spoilers » et
 * « Ma lecture » passent en étiquettes à cheval sur le bord haut de la barre au lieu de la faire grandir.
 */
export function ChapterBar({ chapter, limit, reading, spoilers, onMove, onToggleSpoilers, className }: ChapterBarProps) {
  const ahead = chapter > reading;
  const sliderStyle = { "--ratio": limit > 0 ? chapter / limit : 0 } as CSSProperties;

  return (
    <div
      className={cn(
        "flex flex-col gap-0.5 rounded-card border border-border-glass bg-bg-navbar px-3 pt-4 pb-1.5 backdrop-blur-[var(--blur-glass)] sm:gap-1 sm:px-4 sm:pt-3 sm:pb-2",
        className,
      )}
    >
      {ahead && (
        <span
          aria-hidden
          className="absolute -top-2.5 left-4 rounded-full border border-border-accent bg-bg-primary px-2 py-px text-[0.625rem] font-bold text-accent sm:hidden"
        >
          Spoilers
        </span>
      )}
      {chapter !== reading && (
        <button
          type="button"
          onClick={() => onMove(reading)}
          className="absolute -top-3.5 right-3 inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-border-hover bg-bg-secondary px-3 text-xs font-semibold text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:hidden"
        >
          <RotateCcw aria-hidden className="size-3.5" />
          Ma lecture
        </button>
      )}

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 sm:gap-x-4">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <IconButton
            label="Chapitre précédent"
            icon={<ChevronLeft />}
            size="sm"
            variant="ghost"
            disabled={chapter <= 0}
            onClick={() => onMove(chapter - 1)}
          />
          <p className="flex items-baseline gap-1.5 sm:gap-2" aria-live="polite">
            <span className="label-tech text-text-muted">
              <span className="max-sm:sr-only">Chapitre</span>
              <span aria-hidden className="sm:hidden">
                Ch.
              </span>
            </span>
            <span className="text-xl leading-none font-black tabular-nums text-text-primary sm:text-2xl">{chapter}</span>
            <span className="text-xs tabular-nums text-text-muted">/ {limit}</span>
            {ahead && <span className="rounded-full bg-bg-accent px-2 py-0.5 text-[0.6875rem] font-bold text-accent max-sm:hidden">Spoilers</span>}
          </p>
          <IconButton
            label="Chapitre suivant"
            icon={<ChevronRight />}
            size="sm"
            variant="ghost"
            disabled={chapter >= limit}
            onClick={() => onMove(chapter + 1)}
          />
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {chapter !== reading && (
            <Button variant="glass" size="sm" onClick={() => onMove(reading)} className="max-sm:hidden">
              Revenir à ma lecture
            </Button>
          )}
          <Button
            variant="glass"
            size="sm"
            active={spoilers}
            leftIcon={spoilers ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            onClick={onToggleSpoilers}
            className="max-sm:w-9 max-sm:px-0"
          >
            <span className="max-sm:sr-only">Mode spoilers</span>
          </Button>
        </div>
      </div>

      <div className="cm-slider">
        <input
          type="range"
          min={0}
          max={Math.max(limit, 1)}
          step={1}
          value={chapter}
          disabled={limit === 0}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onMove(Number(event.target.value))}
          aria-label="Chapitre affiché sur la carte"
          aria-valuetext={`Chapitre ${chapter}${ahead ? ", au-delà de ta lecture" : ""}`}
          className="cm-range"
          style={sliderStyle}
        />
        {spoilers && reading > 0 && limit > reading && (
          <span
            aria-hidden
            title="Ta lecture"
            className="pointer-events-none absolute top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-text-primary/70"
            style={{ left: `calc(var(--thumb) / 2 + (100% - var(--thumb)) * ${reading / limit} - 1px)` }}
          />
        )}
      </div>
    </div>
  );
}
