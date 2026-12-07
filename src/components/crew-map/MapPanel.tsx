"use client";

import { ArrowLeft, BookOpen, MapPin, Network, Search, Ship as ShipIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Pill } from "@/components/ui";
import {
  type ActiveRelation,
  bioAt,
  chaptersAt,
  CHARACTER_BY_ID,
  charactersAt,
  currentPlace,
  eventsAt,
  firstVisit,
  groupAt,
  GROUPS,
  type MapCharacter,
  nameAt,
  PLACE_BY_ID,
  PLACE_STATES,
  placesAt,
  placeStateAt,
  type Region,
  relationsAt,
  relationsOf,
  roleAt,
  shipNameAt,
  type Stance,
  STANCES,
  stancesAt,
} from "@/data/crew-map";
import { cn } from "@/lib/cn";
import { chapterHref } from "@/lib/routes";
import { Portrait } from "./Portrait";
import type { Selection, ViewMode } from "./types";

const REGIONS: Record<Region, string> = {
  "east-blue": "East Blue",
  paradise: "Paradis",
  "calm-belt": "Calm Belt",
  "south-blue": "South Blue",
  "west-blue": "West Blue",
  "new-world": "Nouveau Monde",
};

export interface SelectOptions {
  /** Recadre la caméra sur l'élément. */
  focus?: boolean;
  /** Bascule sur cet onglet. */
  tab?: ViewMode;
}

interface MapPanelProps {
  slug: string;
  chapter: number;
  tab: ViewMode;
  selection: Selection | null;
  onSelect: (selection: Selection | null, options?: SelectOptions) => void;
  onHighlight: (selection: Selection | null) => void;
}

/** Pastille ronde avec le portrait du personnage (ses initiales si l'image manque), bordée de la couleur de sa position envers l'équipage. */
function Badge({ id, name, stance, size = "md" }: { id: string; name: string; stance: Stance; size?: "md" | "lg" }) {
  return <Portrait id={id} name={name} color={STANCES[stance].color} className={size === "lg" ? "size-16 text-xl" : "size-10 text-xs"} />;
}

function StanceTag({ stance }: { stance: Stance }) {
  const { label, color } = STANCES[stance];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg-input px-2.5 py-1 text-xs font-medium text-text-secondary">
      <span aria-hidden className="size-2 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
      {label}
    </span>
  );
}

function Row({
  onClick,
  onHighlight,
  children,
  active,
}: {
  onClick: () => void;
  onHighlight: (on: boolean) => void;
  children: React.ReactNode;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => onHighlight(true)}
      onMouseLeave={() => onHighlight(false)}
      onFocus={() => onHighlight(true)}
      onBlur={() => onHighlight(false)}
      className={cn(
        "flex w-full items-center gap-3 rounded-card border px-3 py-2 text-left transition-colors duration-300 ease-ui",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        active ? "border-border-accent bg-bg-accent" : "border-transparent hover:border-border hover:bg-bg-elevated",
      )}
    >
      {children}
    </button>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col rounded-card border border-border bg-bg-primary px-3 py-2.5">
      <span className="text-xl font-black tabular-nums text-text-primary">{value}</span>
      <span className="text-[0.6875rem] text-text-muted">{label}</span>
    </div>
  );
}

export function MapPanel({ slug, chapter, tab, selection, onSelect, onHighlight }: MapPanelProps) {
  const scroller = useRef<HTMLElement>(null);
  const [query, setQuery] = useState("");

  const places = useMemo(() => placesAt(chapter).sort((a, b) => firstVisit(b.id) - firstVisit(a.id)), [chapter]);
  const characters = useMemo(() => charactersAt(chapter), [chapter]);
  const relations = useMemo(() => relationsAt(chapter), [chapter]);
  const stances = useMemo(() => stancesAt(chapter, relations), [chapter, relations]);
  const here = useMemo(() => currentPlace(chapter), [chapter]);
  const shipName = shipNameAt(chapter);

  const sorted = useMemo(
    () =>
      [...characters].sort(
        (a, b) => b.weight - a.weight || nameAt(a, chapter).localeCompare(nameAt(b, chapter), "fr"),
      ),
    [characters, chapter],
  );
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter((c) => `${nameAt(c, chapter)} ${roleAt(c, chapter)}`.toLowerCase().includes(q));
  }, [sorted, query, chapter]);

  // Revient en haut du panneau quand on ouvre une fiche.
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [selection?.kind, selection?.id]);

  const stanceOf = (id: string): Stance => stances.get(id) ?? "neutral";
  const characterRow = (c: MapCharacter) => {
    const name = nameAt(c, chapter);
    const sel: Selection = { kind: "character", id: c.id };
    return (
      <li key={c.id}>
        <Row
          active={selection?.kind === "character" && selection.id === c.id}
          onClick={() => onSelect(sel, { focus: true })}
          onHighlight={(on) => onHighlight(on ? sel : null)}
        >
          <Badge id={c.id} name={name} stance={stanceOf(c.id)} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-text-primary">{name}</span>
            <span className="block truncate text-xs text-text-muted">{roleAt(c, chapter)}</span>
          </span>
        </Row>
      </li>
    );
  };

  /* --- Fiche d'un lieu --- */
  const placeDetail = (id: string) => {
    const place = PLACE_BY_ID.get(id);
    if (!place || firstVisit(id) > chapter) return null;
    // Un lieu hors de la route n'a pas d'escale : on renvoie au chapitre où il est découvert.
    const offRoute = place.seen !== undefined;
    const visits = offRoute ? [place.seen!] : chaptersAt(id).filter((n) => n <= chapter);
    const met = sorted.filter((c) => c.place === id);
    const events = eventsAt(id, chapter);
    const state = placeStateAt(id, chapter);
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Pill icon={<MapPin />}>{REGIONS[place.region]}</Pill>
            {here?.id === id && <Pill variant="accent">Position actuelle</Pill>}
            {offRoute && <Pill>Hors de la route de l&apos;équipage</Pill>}
            {state && <Pill variant={state === "destroyed" ? "accent" : undefined}>{PLACE_STATES[state]}</Pill>}
          </div>
          <h3 className="text-2xl font-black leading-tight tracking-hero text-text-primary">{place.name}</h3>
          <p className="leading-relaxed text-text-description">{place.about}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="label-tech text-text-muted">{offRoute ? "Découverte" : visits.length > 1 ? "Visites" : "Visite"}</span>
          {visits.map((n) => (
            <Button key={n} href={chapterHref(slug, n)} prefetch={false} variant="dark" size="sm">
              Ch. {n}
            </Button>
          ))}
        </div>

        {events.length > 0 && (
          <section aria-label="Au fil de l'histoire" className="flex flex-col gap-2">
            <h4 className="label-tech text-text-muted">Au fil de l&apos;histoire</h4>
            <ul className="flex flex-col gap-3">
              {events.map((event) => (
                <li key={event.chapter} className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button href={chapterHref(slug, event.chapter)} prefetch={false} variant="dark" size="sm">
                      Ch. {event.chapter}
                    </Button>
                    <span className="font-bold text-text-primary">{event.title}</span>
                  </div>
                  <p className="leading-relaxed text-text-description">{event.about}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {met.length > 0 && (
          <section aria-label="Personnages rencontrés ici" className="flex flex-col gap-2">
            <h4 className="label-tech text-text-muted">Personnages rencontrés ici ({met.length})</h4>
            <ul className="flex flex-col gap-1">{met.map(characterRow)}</ul>
          </section>
        )}
      </div>
    );
  };

  /* --- Fiche d'un personnage --- */
  const characterDetail = (id: string) => {
    const c = CHARACTER_BY_ID.get(id);
    if (!c || c.first > chapter) return null;
    const name = nameAt(c, chapter);
    const stance = stanceOf(id);
    const links = relationsOf(id, relations).sort(
      (a, b) => b.since - a.since || nameAt(CHARACTER_BY_ID.get(a.other)!, chapter).localeCompare(nameAt(CHARACTER_BY_ID.get(b.other)!, chapter), "fr"),
    );
    const metAt = c.place && firstVisit(c.place) <= chapter ? PLACE_BY_ID.get(c.place) : undefined;
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <Badge id={id} name={name} stance={stance} size="lg" />
          <div className="min-w-0">
            <h3 className="text-2xl font-black leading-tight tracking-hero text-text-primary">{name}</h3>
            <p className="text-sm text-text-muted">{roleAt(c, chapter)}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <StanceTag stance={stance} />
          <Pill>{GROUPS[groupAt(c, chapter)]}</Pill>
        </div>

        {bioAt(c, chapter).map((text, i) => (
          <p key={i} className="leading-relaxed text-text-description">
            {text}
          </p>
        ))}

        <div className="flex flex-wrap items-center gap-2">
          <Button href={chapterHref(slug, c.first)} prefetch={false} variant="dark" size="sm" leftIcon={<BookOpen className="size-4" />}>
            Apparu au chapitre {c.first}
          </Button>
          {metAt && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<MapPin className="size-4" />}
              onClick={() => onSelect({ kind: "place", id: metAt.id }, { focus: true, tab: "world" })}
            >
              {metAt.name}
            </Button>
          )}
        </div>

        {tab === "world" && (
          <Button
            variant="outline-red"
            size="sm"
            leftIcon={<Network className="size-4" />}
            onClick={() => onSelect({ kind: "character", id }, { focus: true, tab: "relations" })}
          >
            Voir ses liens
          </Button>
        )}

        {links.length > 0 && (
          <section aria-label="Relations" className="flex flex-col gap-2">
            <h4 className="label-tech text-text-muted">Relations ({links.length})</h4>
            <ul className="flex flex-col gap-1">
              {links.map((link: ActiveRelation & { other: string }) => {
                const other = CHARACTER_BY_ID.get(link.other)!;
                const otherName = nameAt(other, chapter);
                const sel: Selection = { kind: "character", id: other.id };
                const { color, label } = STANCES[link.type];
                return (
                  <li key={other.id}>
                    <Row onClick={() => onSelect(sel, { focus: true })} onHighlight={(on) => onHighlight(on ? sel : null)}>
                      <Badge id={other.id} name={otherName} stance={stanceOf(other.id)} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-text-primary">{otherName}</span>
                        <span className="block text-xs" style={{ color }}>
                          {label}
                          <span className="text-text-muted"> · depuis le ch. {link.since}</span>
                        </span>
                      </span>
                    </Row>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    );
  };

  const detail = selection ? (selection.kind === "place" ? placeDetail(selection.id) : characterDetail(selection.id)) : null;

  return (
    <aside
      ref={scroller}
      aria-label="Détails de la carte"
      className="flex min-h-0 flex-col gap-5 rounded-block border border-border bg-bg-secondary p-5 lg:flex-1 lg:overflow-y-auto lg:border-border-glass lg:bg-[rgb(10_10_10/0.88)] lg:backdrop-blur-[var(--blur-glass)]"
    >
      <div className="flex flex-col gap-3">
        <h2 className="label-tech text-text-muted">{chapter > 0 ? `Au chapitre ${chapter}` : "Aucune lecture"}</h2>
        <div className="grid grid-cols-3 gap-2">
          <Stat value={places.length} label="Lieux découverts" />
          <Stat value={characters.length} label="Personnages" />
          <Stat value={relations.length} label="Liens connus" />
        </div>
        {here && (
          <p className="flex items-center gap-2 text-sm text-text-secondary">
            <MapPin aria-hidden className="size-4 shrink-0 text-accent" />
            <span>
              Position de l&apos;équipage : <strong className="font-semibold text-text-primary">{here.name}</strong>
            </span>
          </p>
        )}
        {here && shipName && (
          <p className="flex items-center gap-2 text-sm text-text-secondary">
            <ShipIcon aria-hidden className="size-4 shrink-0 text-accent" />
            <span>
              À bord du <strong className="font-semibold text-text-primary">{shipName}</strong>
            </span>
          </p>
        )}
      </div>

      {detail ? (
        <div key={`${selection?.kind}:${selection?.id}`} className="flex flex-col gap-4 border-t border-border pt-5">
          <Button
            variant="ghost"
            size="sm"
            className="self-start"
            leftIcon={<ArrowLeft className="size-4" />}
            onClick={() => onSelect(null)}
          >
            Retour à la liste
          </Button>
          {detail}
        </div>
      ) : tab === "world" ? (
        <section aria-label="Lieux découverts" className="flex flex-col gap-2 border-t border-border pt-5">
          <h3 className="label-tech text-text-muted">Lieux découverts</h3>
          {places.length === 0 ? (
            <p className="text-sm text-text-muted">Aucun lieu pour l&apos;instant : le voyage commence au chapitre 1.</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {places.map((place) => {
                const sel: Selection = { kind: "place", id: place.id };
                return (
                  <li key={place.id}>
                    <Row onClick={() => onSelect(sel, { focus: true })} onHighlight={(on) => onHighlight(on ? sel : null)}>
                      <MapPin aria-hidden className={cn("size-4 shrink-0", here?.id === place.id ? "text-accent" : "text-text-muted")} />
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-text-primary">{place.name}</span>
                      <span className="shrink-0 text-xs tabular-nums text-text-muted">Ch. {firstVisit(place.id)}</span>
                    </Row>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : (
        <section aria-label="Personnages rencontrés" className="flex flex-col gap-3 border-t border-border pt-5">
          <h3 className="label-tech text-text-muted">Personnages rencontrés</h3>
          <label className="flex h-10 items-center gap-2 rounded-full border border-border bg-bg-input px-4 transition-colors duration-300 ease-ui focus-within:border-border-accent">
            <span className="sr-only">Chercher un personnage</span>
            <Search aria-hidden className="size-4 shrink-0 text-text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Chercher un personnage…"
              className="w-full min-w-0 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
            />
          </label>
          {filtered.length === 0 ? (
            <p className="text-sm text-text-muted">{characters.length ? "Aucun personnage ne correspond." : "Personne encore : ils apparaîtront au fil de ta lecture."}</p>
          ) : (
            <ul className="flex flex-col gap-1">{filtered.map(characterRow)}</ul>
          )}
        </section>
      )}
    </aside>
  );
}
