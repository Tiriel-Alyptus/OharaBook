"use client";

import { ChevronLeft, ChevronRight, Compass, Eye, EyeOff, LocateFixed, Maximize, Network, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type KeyboardEvent } from "react";
import { Button, IconButton } from "@/components/ui";
import { CHARACTER_BY_ID, STANCES, firstVisit, type RelationType } from "@/data/crew-map";
import { cn } from "@/lib/cn";
import { useProgress, useReadChapters } from "@/lib/progress";
import { chapterHref } from "@/lib/routes";
import { MapPanel, type SelectOptions } from "./MapPanel";
import { Stage } from "./stage";
import type { RelationFilters, Selection, ViewMode } from "./types";
import "./crew-map.css";

export interface CrewMapProps {
  slug: string;
  mangaId: string;
  /** Numéro du dernier chapitre publié. */
  latestChapter: number;
}

const RELATION_TYPES: readonly RelationType[] = ["crew", "ally", "family", "rival", "enemy"];
const ALL_TYPES: ReadonlySet<RelationType> = new Set(RELATION_TYPES);

const HINTS: Record<ViewMode, string> = {
  world: "Glisser : se déplacer · Clic droit : orienter · Molette : zoomer · Deux doigts sur mobile",
  relations: "Glisser : tourner · Clic droit : se déplacer · Molette : zoomer · Clique un personnage pour isoler ses liens",
};

/** Un lieu ou un personnage n'est connu du lecteur qu'une fois son chapitre de première apparition atteint. */
function isKnown(selection: Selection, chapter: number): boolean {
  if (selection.kind === "place") return firstVisit(selection.id) <= chapter;
  const character = CHARACTER_BY_ID.get(selection.id);
  return !!character && character.first <= chapter;
}

function hasWebGL2(): boolean {
  if (typeof document === "undefined") return true;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}

export function CrewMap({ slug, mangaId, latestChapter }: CrewMapProps) {
  const progress = useProgress(mangaId);
  const readChapters = useReadChapters(mangaId);

  /** Chapitre le plus avancé que le lecteur a commencé ou coché : tout ce qui précède lui est connu. */
  const reading = useMemo(() => {
    let top = progress?.chapterNumber ?? 0;
    for (const n of readChapters) if (n > top) top = n;
    return Math.max(0, Math.min(top, latestChapter));
  }, [progress, readChapters, latestChapter]);

  const [tab, setTab] = useState<ViewMode>("world");
  const [selection, setSelection] = useState<Selection | null>(null);
  /** Chapitre choisi avec le curseur ; `null` tant qu'il suit la lecture. */
  const [cursor, setCursor] = useState<number | null>(null);
  const [spoilers, setSpoilers] = useState(false);
  const [types, setTypes] = useState<ReadonlySet<RelationType>>(ALL_TYPES);
  const [supported] = useState(hasWebGL2);
  const [broken, setBroken] = useState(false);

  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const pendingFocus = useRef<Selection | null>(null);

  const limit = spoilers ? latestChapter : reading;
  const chapter = Math.max(0, Math.min(cursor ?? reading, limit));
  const ahead = chapter > reading;
  const failed = !supported || broken;

  // Une sélection n'est valable que si ce qu'elle désigne est déjà connu au chapitre affiché.
  const shown = useMemo(() => (selection && isKnown(selection, chapter) ? selection : null), [selection, chapter]);
  const filters = useMemo<RelationFilters>(() => ({ types }), [types]);

  /* --- Plateau 3D : créé une fois, puis synchronisé avec l'état de l'interface ----------- */

  useEffect(() => {
    const host = hostRef.current;
    if (!supported || !host) return undefined;
    try {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const stage = new Stage(host, { onSelect: setSelection, onLost: () => setBroken(true), reducedMotion });
      stageRef.current = stage;
      return () => {
        stage.dispose();
        if (stageRef.current === stage) stageRef.current = null;
      };
    } catch {
      // WebGL 2 refusé malgré le test préalable : on bascule sur l'alternative sans 3D.
      queueMicrotask(() => setBroken(true));
      return undefined;
    }
  }, [supported]);

  // L'ordre compte : le chapitre et la sélection sont connus du plateau avant que la vue ne s'ouvre.
  useEffect(() => {
    stageRef.current?.setFilters(filters);
  }, [filters]);
  useEffect(() => {
    stageRef.current?.setSelection(shown);
  }, [shown]);
  useEffect(() => {
    stageRef.current?.setChapter(chapter);
  }, [chapter]);
  useEffect(() => {
    stageRef.current?.setMode(tab);
  }, [tab]);
  useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending) return;
    pendingFocus.current = null;
    stageRef.current?.focus(pending);
  }, [shown, tab]);

  /* --- Actions ---------------------------------------------------------------------- */

  const select = (next: Selection | null, options?: SelectOptions) => {
    if (options?.tab && options.tab !== tab) setTab(options.tab);
    if (next && options?.focus && isKnown(next, chapter)) pendingFocus.current = next;
    setSelection(next && { ...next });
  };

  const switchTab = (next: ViewMode) => {
    if (next === tab) return;
    setTab(next);
    // Un lieu n'a pas de place dans le graphe des relations.
    setSelection((current) => (next === "relations" && current?.kind === "place" ? null : current));
  };

  const moveTo = (next: number) => {
    const value = Math.max(0, Math.min(Math.round(next), limit));
    setCursor(value >= reading && !spoilers ? null : value);
    setSelection((current) => (current && !isKnown(current, value) ? null : current));
  };

  const toggleSpoilers = () => {
    if (spoilers && cursor !== null && cursor > reading) {
      setCursor(null);
      setSelection((current) => (current && !isKnown(current, reading) ? null : current));
    }
    setSpoilers(!spoilers);
  };

  /** Depuis la carte vierge : tout dévoiler d'un coup, jusqu'au dernier chapitre. */
  const exploreAll = () => {
    setSpoilers(true);
    setCursor(latestChapter);
  };

  const toggleType = (type: RelationType) => {
    setTypes((current) => {
      const next = new Set(current);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") setSelection(null);
  };

  const ratio = limit > 0 ? chapter / limit : 0;
  const trackStyle = { "--value": `calc(9px + (100% - 18px) * ${ratio})` } as CSSProperties;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div role="group" aria-label="Vue de la carte" className="flex gap-2">
          <Button variant="dark" active={tab === "world"} leftIcon={<Compass className="size-4" />} onClick={() => switchTab("world")}>
            Voyage
          </Button>
          <Button variant="dark" active={tab === "relations"} leftIcon={<Network className="size-4" />} onClick={() => switchTab("relations")}>
            Relations
          </Button>
        </div>
        <p className="text-xs text-text-muted">{HINTS[tab]}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="relative h-[66vh] min-h-[480px] overflow-hidden rounded-block border border-border bg-bg-primary lg:h-[min(78vh,820px)]">
          <div
            ref={hostRef}
            role="group"
            tabIndex={failed ? -1 : 0}
            aria-label="Carte interactive en 3D. Les mêmes informations sont disponibles dans le panneau voisin."
            onKeyDown={onKeyDown}
            className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
          />

          {!failed && (
            <>
              {tab === "relations" && (
                <div role="group" aria-label="Types de liens" className="absolute top-3 left-3 flex max-w-[calc(100%-4.5rem)] flex-wrap gap-1.5">
                  {RELATION_TYPES.map((type) => {
                    const on = types.has(type);
                    const { label, color } = STANCES[type];
                    return (
                      <button
                        key={type}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleType(type)}
                        className={cn(
                          "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold backdrop-blur-[var(--blur-glass)] transition-colors duration-300 ease-ui",
                          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                          on ? "border-border-hover bg-bg-navbar text-text-primary" : "border-border bg-bg-navbar text-text-muted",
                        )}
                      >
                        <span aria-hidden className="size-2.5 rounded-full" style={{ background: on ? color : "transparent", border: `2px solid ${color}` }} />
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="absolute top-3 right-3 flex flex-col gap-2">
                <IconButton label="Centrer sur l'équipage" icon={<LocateFixed />} onClick={() => stageRef.current?.recenter()} />
                <IconButton label="Tout voir" icon={<Maximize />} onClick={() => stageRef.current?.overview()} />
              </div>
            </>
          )}

          {/* Carte vierge : rien n'est dévoilé avant la première lecture. */}
          {!failed && reading === 0 && !spoilers && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center p-6 pb-32">
              <div className="pointer-events-auto flex max-w-sm animate-fade-in-zoom flex-col items-center gap-4 rounded-block border border-border-glass bg-bg-navbar p-6 text-center backdrop-blur-[var(--blur-glass)]">
                <Compass aria-hidden className="size-8 text-accent" />
                <h2 className="text-xl font-black tracking-hero text-text-primary">Ta carte est encore vierge</h2>
                <p className="text-sm leading-relaxed text-text-description">
                  Elle se dévoile au fil de ta lecture : les îles visitées, les personnages rencontrés, les alliances et les rivalités. Rien n&apos;apparaît avant que tu l&apos;aies lu.
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button href={chapterHref(slug, 1)} prefetch={false}>
                    Lire le chapitre 1
                  </Button>
                  <Button variant="ghost" onClick={exploreAll}>
                    Tout explorer (spoilers)
                  </Button>
                </div>
              </div>
            </div>
          )}

          {failed && (
            <div className="absolute inset-0 grid place-items-center bg-bg-primary p-6 text-center">
              <div className="flex max-w-sm flex-col items-center gap-3">
                <TriangleAlert aria-hidden className="size-8 text-accent" />
                <h2 className="text-lg font-bold text-text-primary">La carte 3D n&apos;est pas disponible</h2>
                <p className="text-sm leading-relaxed text-text-description">
                  Ton navigateur ou ton appareil ne permet pas d&apos;afficher la 3D (WebGL 2 est nécessaire). Le panneau voisin donne les mêmes informations sous forme de listes.
                </p>
              </div>
            </div>
          )}

          {/* Curseur de chapitre. */}
          <div className="absolute inset-x-3 bottom-3 flex flex-col gap-1 rounded-card border border-border-glass bg-bg-navbar px-4 pt-3 pb-2 backdrop-blur-[var(--blur-glass)]">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="flex items-center gap-2">
                <IconButton
                  label="Chapitre précédent"
                  icon={<ChevronLeft />}
                  size="sm"
                  variant="ghost"
                  disabled={chapter <= 0}
                  onClick={() => moveTo(chapter - 1)}
                />
                <p className="flex items-baseline gap-2" aria-live="polite">
                  <span className="label-tech text-text-muted">Chapitre</span>
                  <span className="text-2xl leading-none font-black tabular-nums text-text-primary">{chapter}</span>
                  <span className="text-xs tabular-nums text-text-muted">/ {limit}</span>
                  {ahead && <span className="rounded-full bg-bg-accent px-2 py-0.5 text-[0.6875rem] font-bold text-accent">Spoilers</span>}
                </p>
                <IconButton
                  label="Chapitre suivant"
                  icon={<ChevronRight />}
                  size="sm"
                  variant="ghost"
                  disabled={chapter >= limit}
                  onClick={() => moveTo(chapter + 1)}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {chapter !== reading && (
                  <Button variant="glass" size="sm" onClick={() => moveTo(reading)}>
                    Revenir à ma lecture
                  </Button>
                )}
                <Button
                  variant="glass"
                  size="sm"
                  active={spoilers}
                  leftIcon={spoilers ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  onClick={toggleSpoilers}
                >
                  Mode spoilers
                </Button>
              </div>
            </div>

            <div className="relative">
              <input
                type="range"
                min={0}
                max={Math.max(limit, 1)}
                step={1}
                value={chapter}
                disabled={limit === 0}
                onChange={(event: ChangeEvent<HTMLInputElement>) => moveTo(Number(event.target.value))}
                aria-label="Chapitre affiché sur la carte"
                aria-valuetext={`Chapitre ${chapter}${ahead ? ", au-delà de ta lecture" : ""}`}
                className="cm-range"
                style={trackStyle}
              />
              {spoilers && reading > 0 && limit > reading && (
                <span
                  aria-hidden
                  title="Ta lecture"
                  className="pointer-events-none absolute top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-text-primary/70"
                  style={{ left: `calc(9px + (100% - 18px) * ${reading / limit} - 1px)` }}
                />
              )}
            </div>
          </div>
        </div>

        <MapPanel
          slug={slug}
          chapter={chapter}
          tab={tab}
          selection={shown}
          onSelect={select}
          onHighlight={(highlight) => stageRef.current?.setHighlight(highlight)}
        />
      </div>
    </div>
  );
}
