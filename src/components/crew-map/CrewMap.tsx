"use client";

import { Compass, LocateFixed, Maximize, Network, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Button, IconButton } from "@/components/ui";
import { CHARACTER_BY_ID, STANCES, firstVisit, type RelationType } from "@/data/crew-map";
import { cn } from "@/lib/cn";
import { useMediaQuery } from "@/lib/media";
import { useProgress, useReadChapters } from "@/lib/progress";
import { chapterHref } from "@/lib/routes";
import { ChapterBar } from "./ChapterBar";
import { MapPanel, type SelectOptions } from "./MapPanel";
import { RelationBoard } from "./RelationBoard";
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

/** En dessous de `lg` (1024 px), la page passe sur une seule colonne : le graphe 3D des relations y laisse la place au tableau de cartes. */
const COMPACT = "(max-width: 1023.98px)";
/** Nombre de personnages gardés pour le bouton « retour » du tableau. */
const TRAIL_LENGTH = 20;

const HINTS: Record<ViewMode, string> = {
  world: "Glisser : se déplacer · Clic droit : orienter · Molette : zoomer · Deux doigts sur mobile",
  relations: "Glisser : tourner · Clic droit : se déplacer · Molette : zoomer · Clique un personnage pour isoler ses liens",
};
const COMPACT_WORLD_HINT = "Glisse pour te déplacer, pince pour zoomer, touche un lieu ou un personnage.";
const BOARD_HINT = "Choisis une carte pour suivre un autre personnage.";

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

/** Carte vierge : rien n'est dévoilé avant la première lecture. */
function BlankCard({ slug, onExploreAll }: { slug: string; onExploreAll: () => void }) {
  return (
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
        <Button variant="ghost" onClick={onExploreAll}>
          Tout explorer (spoilers)
        </Button>
      </div>
    </div>
  );
}

export function CrewMap({ slug, mangaId, latestChapter }: CrewMapProps) {
  const progress = useProgress(mangaId);
  const readChapters = useReadChapters(mangaId);
  const compact = useMediaQuery(COMPACT);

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
  /** Personnages déjà parcourus dans le tableau des relations, du plus ancien au plus récent. */
  const [trail, setTrail] = useState<readonly string[]>([]);
  const [supported] = useState(hasWebGL2);
  const [broken, setBroken] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Stage | null>(null);
  const pendingFocus = useRef<Selection | null>(null);

  const limit = spoilers ? latestChapter : reading;
  const chapter = Math.max(0, Math.min(cursor ?? reading, limit));
  const failed = !supported || broken;
  /** Les relations se lisent en cartes sur petit écran, et partout où la 3D est indisponible. */
  const board = tab === "relations" && (compact || failed);
  const blank = reading === 0 && !spoilers;

  // Une sélection n'est valable que si ce qu'elle désigne est déjà connu au chapitre affiché.
  const shown = useMemo(() => (selection && isKnown(selection, chapter) ? selection : null), [selection, chapter]);
  const filters = useMemo<RelationFilters>(() => ({ types }), [types]);
  const stageMode: ViewMode = board ? "world" : tab;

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
  // Le tableau de cartes remplace le graphe : inutile de préparer ses 119 portraits sur un canevas caché.
  useEffect(() => {
    stageRef.current?.setMode(stageMode);
  }, [stageMode]);
  useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending) return;
    pendingFocus.current = null;
    stageRef.current?.focus(pending);
  }, [shown, stageMode]);

  /* --- Actions ---------------------------------------------------------------------- */

  /** Ramène le haut de la carte à l'écran quand la vue change alors que le lecteur est plus bas dans la page. */
  const revealMap = () => {
    requestAnimationFrame(() => {
      const root = rootRef.current;
      if (!root || root.getBoundingClientRect().top >= 0) return;
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      root.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    });
  };

  const select = (next: Selection | null, options?: SelectOptions) => {
    if (options?.tab && options.tab !== tab) {
      setTab(options.tab);
      revealMap();
    }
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

  /** Tableau des relations : passer à un autre personnage, en gardant celui qu'on quitte pour le « retour ». */
  const followCharacter = (id: string, from: string) => {
    if (id === from) return;
    setTrail((current) => [...current.slice(1 - TRAIL_LENGTH), from]);
    setSelection({ kind: "character", id });
  };

  const goBack = () => {
    const previous = trail[trail.length - 1];
    if (!previous) return;
    setTrail(trail.slice(0, -1));
    setSelection({ kind: "character", id: previous });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") setSelection(null);
  };

  const hint = board ? BOARD_HINT : compact && tab === "world" ? COMPACT_WORLD_HINT : HINTS[tab];

  return (
    <div ref={rootRef} className="flex scroll-mt-20 flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-x-6">
        <div role="group" aria-label="Vue de la carte" className="grid grid-cols-2 gap-2 lg:flex">
          <Button
            variant="dark"
            active={tab === "world"}
            leftIcon={<Compass className="size-4" />}
            onClick={() => switchTab("world")}
            className="max-lg:w-full"
          >
            Voyage
          </Button>
          <Button
            variant="dark"
            active={tab === "relations"}
            leftIcon={<Network className="size-4" />}
            onClick={() => switchTab("relations")}
            className="max-lg:w-full"
          >
            Relations
          </Button>
        </div>
        <p className="text-xs text-text-muted">{hint}</p>
      </div>

      {board && (
        <div className="flex flex-col gap-4">
          {blank ? (
            <div className="mx-auto">
              <BlankCard slug={slug} onExploreAll={exploreAll} />
            </div>
          ) : (
            <RelationBoard
              slug={slug}
              chapter={chapter}
              focusId={shown?.kind === "character" ? shown.id : null}
              types={types}
              onToggleType={toggleType}
              onFocus={followCharacter}
              backId={trail[trail.length - 1] ?? null}
              onBack={goBack}
              onOpenPlace={(placeId) => select({ kind: "place", id: placeId }, { tab: "world", focus: true })}
            />
          )}
          <ChapterBar
            chapter={chapter}
            limit={limit}
            reading={reading}
            spoilers={spoilers}
            onMove={moveTo}
            onToggleSpoilers={toggleSpoilers}
            className="sticky bottom-3 z-20"
          />
        </div>
      )}

      {/* Le plateau reste monté (caché) sous le tableau : le recréer coûterait un contexte WebGL et ses textures. */}
      <div className={board ? "hidden" : "grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]"}>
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

          {!failed && blank && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center p-6 pb-32">
              <BlankCard slug={slug} onExploreAll={exploreAll} />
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

          {!board && (
            <ChapterBar
              chapter={chapter}
              limit={limit}
              reading={reading}
              spoilers={spoilers}
              onMove={moveTo}
              onToggleSpoilers={toggleSpoilers}
              className="absolute inset-x-2 bottom-2 sm:inset-x-3 sm:bottom-3"
            />
          )}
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
