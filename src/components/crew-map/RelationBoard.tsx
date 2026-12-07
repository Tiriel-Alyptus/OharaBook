"use client";

import { ArrowLeft, BookOpen, MapPin, Search, X } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  CHARACTER_BY_ID,
  CREW_IDS,
  GROUPS,
  PLACE_BY_ID,
  STANCES,
  bioAt,
  charactersAt,
  firstVisit,
  groupAt,
  nameAt,
  relationsAt,
  relationsOf,
  roleAt,
  stancesAt,
  type MapCharacter,
  type RelationType,
} from "@/data/crew-map";
import { cn } from "@/lib/cn";
import { chapterHref } from "@/lib/routes";
import { Portrait } from "./Portrait";
import "./relation-board.css";

const TYPES: readonly RelationType[] = ["crew", "ally", "family", "rival", "enemy"];
/** Personnage montré tant que le lecteur n'en a pas choisi un. */
const DEFAULT_FOCUS = "luffy";
/** Cartes montrées d'emblée par famille de liens ; le reste s'ouvre d'un geste. */
const FIRST_CARDS = 6;
const MAX_RESULTS = 8;

type RelationLink = ReturnType<typeof relationsOf>[number];
interface Card {
  character: MapCharacter;
  link: RelationLink;
}

/* --- Papier déchiré -------------------------------------------------------------------- */

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Générateur pseudo-aléatoire (mulberry32) : une même carte a toujours la même déchirure. */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Contour de papier déchiré : jusqu'à `amplitude` px d'irrégularité autour du rectangle, `steps` points par côté. */
function tornEdge(seed: string, amplitude = 3.5, steps = 7): string {
  const next = random(hash(seed));
  const jag = () => `${(next() * amplitude).toFixed(1)}px`;
  const at = (i: number) => `${((i / steps) * 100).toFixed(1)}%`;
  const points: string[] = [];
  for (let i = 0; i <= steps; i++) points.push(`${at(i)} ${jag()}`);
  for (let i = 1; i <= steps; i++) points.push(`calc(100% - ${jag()}) ${at(i)}`);
  for (let i = steps - 1; i >= 0; i--) points.push(`${at(i)} calc(100% - ${jag()})`);
  for (let i = steps - 1; i > 0; i--) points.push(`${jag()} ${at(i)}`);
  return `polygon(${points.join(", ")})`;
}

/** Comparaison sans accents ni majuscules (« bell-mere » trouve « Bell-mère »). */
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/* --- Choix du personnage ---------------------------------------------------------------- */

function Picker({
  chapter,
  known,
  focusId,
  onPick,
}: {
  chapter: number;
  known: readonly MapCharacter[];
  focusId: string;
  onPick: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);

  const crew = useMemo(() => known.filter((c) => CREW_IDS.has(c.id)).sort((a, b) => a.first - b.first), [known]);
  const results = useMemo(() => {
    const q = fold(deferred.trim());
    if (!q) return [];
    // Le nom d'abord (son début, puis un de ses mots, puis n'importe où), le rôle ensuite : « sab » trouve Sabo avant les sabreurs.
    const rank = (c: MapCharacter) => {
      const name = fold(nameAt(c, chapter));
      if (name.startsWith(q)) return 0;
      if (name.split(/[\s'’-]+/).some((word) => word.startsWith(q))) return 1;
      if (name.includes(q)) return 2;
      return fold(roleAt(c, chapter)).includes(q) ? 3 : -1;
    };
    return known
      .map((c) => ({ c, rank: rank(c) }))
      .filter((entry) => entry.rank >= 0)
      .sort((a, b) => a.rank - b.rank || b.c.weight - a.c.weight || nameAt(a.c, chapter).localeCompare(nameAt(b.c, chapter), "fr"))
      .slice(0, MAX_RESULTS)
      .map((entry) => entry.c);
  }, [known, deferred, chapter]);

  const pick = (id: string) => {
    setQuery("");
    onPick(id);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <label className="flex h-11 items-center gap-2 rounded-full border border-border bg-bg-input px-4 transition-colors duration-300 ease-ui focus-within:border-border-accent">
          <span className="sr-only">Chercher un personnage</span>
          <Search aria-hidden className="size-4 shrink-0 text-text-muted" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setQuery("");
              if (event.key === "Enter" && results[0]) pick(results[0].id);
            }}
            placeholder="Chercher un personnage…"
            enterKeyHint="go"
            autoComplete="off"
            className="w-full min-w-0 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
          />
          {query && (
            <button
              type="button"
              aria-label="Effacer la recherche"
              onClick={() => setQuery("")}
              className="-mr-2 grid size-8 shrink-0 place-items-center rounded-full text-text-muted hover:text-text-primary"
            >
              <X aria-hidden className="size-4" />
            </button>
          )}
        </label>

        {query.trim() && (
          <ul className="absolute inset-x-0 top-full z-30 mt-2 max-h-[min(22rem,55vh)] overflow-y-auto rounded-card border border-border-hover bg-bg-secondary p-1.5 shadow-2xl">
            {results.length === 0 ? (
              <li className="px-3 py-3 text-sm text-text-muted">Aucun personnage ne correspond.</li>
            ) : (
              results.map((c) => {
                const name = nameAt(c, chapter);
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => pick(c.id)}
                      className="flex w-full items-center gap-3 rounded-button px-2 py-2 text-left transition-colors duration-300 ease-ui hover:bg-bg-elevated focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <Portrait id={c.id} name={name} color="rgba(255,255,255,0.25)" glow={false} className="size-10 text-xs" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-text-primary">{name}</span>
                        <span className="block truncate text-xs text-text-muted">{roleAt(c, chapter)}</span>
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        )}
      </div>

      <ul aria-label="L'équipage" className="vc-crew -mx-4 flex gap-1 overflow-x-auto px-4 pb-1">
        {crew.map((c) => {
          const name = nameAt(c, chapter);
          const current = c.id === focusId;
          return (
            <li key={c.id} className="shrink-0">
              <button
                type="button"
                aria-pressed={current}
                aria-label={name}
                onClick={() => pick(c.id)}
                className="group flex w-16 flex-col items-center gap-1.5 rounded-card py-1 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <Portrait
                  id={c.id}
                  name={name}
                  color={current ? STANCES.crew.color : "rgba(255,255,255,0.18)"}
                  glow={current}
                  className={cn("size-12 text-xs transition-transform duration-300 ease-ui group-active:scale-95", current && "scale-110")}
                />
                <span className={cn("max-w-full truncate text-[0.6875rem] font-semibold", current ? "text-text-primary" : "text-text-muted")}>
                  {name.split(" ").pop()}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* --- La carte du personnage choisi ------------------------------------------------------ */

function FocusCard({
  slug,
  chapter,
  character,
  stance,
  linkCount,
  backName,
  onBack,
  onOpenPlace,
}: {
  slug: string;
  chapter: number;
  character: MapCharacter;
  stance: keyof typeof STANCES;
  linkCount: number;
  backName: string | null;
  onBack: () => void;
  onOpenPlace: (placeId: string) => void;
}) {
  const [more, setMore] = useState(false);
  const name = nameAt(character, chapter);
  const { color, label } = STANCES[stance];
  const bio = bioAt(character, chapter);
  const met = character.place && firstVisit(character.place) <= chapter ? PLACE_BY_ID.get(character.place) : undefined;
  const long = bio.join(" ").length > 170 || bio.length > 1;
  const clip = useMemo(() => tornEdge(`${character.id}:focus`, 4, 9), [character.id]);

  return (
    <article aria-label={`Carte de ${name}`} className="vc-focus">
      <div className="vc-paper vc-focus-paper" style={{ clipPath: clip }}>
        <div className="flex items-start justify-between gap-3">
          {backName ? (
            <button type="button" onClick={onBack} className="vc-back">
              <ArrowLeft aria-hidden className="size-3.5" />
              <span className="truncate">{backName}</span>
            </button>
          ) : (
            <span />
          )}
          <span aria-hidden className="vc-stamp">
            Vivre Card
          </span>
        </div>

        <div className="flex items-center gap-4">
          <Portrait id={character.id} name={name} color={color} glow={false} className="vc-focus-face size-[4.75rem] text-xl" />
          <div className="min-w-0">
            <h3 tabIndex={-1} className="vc-focus-name">
              {name}
            </h3>
            <p className="vc-focus-role">{roleAt(character, chapter)}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <span className="vc-chip">
            <span aria-hidden className="size-2 rounded-full" style={{ background: color }} />
            {label}
          </span>
          <span className="vc-chip">{GROUPS[groupAt(character, chapter)]}</span>
          <span className="vc-chip">{linkCount} {linkCount > 1 ? "liens" : "lien"}</span>
        </div>

        {bio.length > 0 && (
          <div className="vc-bio">
            {(more ? bio : bio.slice(-1)).map((text, i) => (
              <p key={i} className={cn(!more && "line-clamp-3")}>
                {text}
              </p>
            ))}
            {long && (
              <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="vc-link-button">
                {more ? "Réduire" : "Lire la suite"}
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Link href={chapterHref(slug, character.first)} prefetch={false} className="vc-button">
            <BookOpen aria-hidden className="size-3.5" />
            Apparu au ch. {character.first}
          </Link>
          {met && (
            <button type="button" onClick={() => onOpenPlace(met.id)} className="vc-button vc-button-ghost">
              <MapPin aria-hidden className="size-3.5" />
              {met.name}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/* --- Une relation : carte de papier reliée au fil -------------------------------------- */

function VivreCard({ card, chapter, index, onPick }: { card: Card; chapter: number; index: number; onPick: (id: string) => void }) {
  const { character, link } = card;
  const name = nameAt(character, chapter);
  const { color, label } = STANCES[link.type];
  const clip = useMemo(() => tornEdge(character.id), [character.id]);
  return (
    <li className="vc-item" style={{ "--i": index } as CSSProperties}>
      <span className="vc-shadow">
        <button
          type="button"
          onClick={() => onPick(character.id)}
          aria-label={`${name} : ${label.toLowerCase()} depuis le chapitre ${link.since}. Voir ses liens`}
          className="vc-paper vc-card"
          style={{ clipPath: clip }}
        >
          <Portrait id={character.id} name={name} color={color} glow={false} className="vc-face size-12 text-sm" />
          <span className="vc-text">
            <span className="vc-name">{name}</span>
            <span className="vc-role">{roleAt(character, chapter)}</span>
            <span className="vc-since">Dès le ch. {link.since}</span>
          </span>
        </button>
      </span>
    </li>
  );
}

/* --- Les fils : une famille de liens par fil ------------------------------------------- */

function Branches({
  chapter,
  groups,
  types,
  onPick,
}: {
  chapter: number;
  groups: ReadonlyMap<RelationType, Card[]>;
  types: ReadonlySet<RelationType>;
  onPick: (id: string) => void;
}) {
  const [opened, setOpened] = useState<ReadonlySet<RelationType>>(new Set());
  const shown = TYPES.filter((type) => types.has(type) && groups.get(type)?.length);

  if (shown.length === 0) {
    return (
      <p className="rounded-card border border-dashed border-border-hover px-4 py-6 text-center text-sm text-text-muted">
        {groups.size === 0 ? "Aucun lien connu pour l'instant : il s'en dévoilera au fil de ta lecture." : "Aucun type de lien n'est sélectionné."}
      </p>
    );
  }

  return (
    <div className="vc-tree">
      {shown.map((type) => {
        const cards = groups.get(type)!;
        const { color, label } = STANCES[type];
        const all = opened.has(type);
        const visible = all ? cards : cards.slice(0, FIRST_CARDS);
        const hidden = cards.length - visible.length;
        return (
          <section
            key={type}
            aria-label={`${label} : ${cards.length}`}
            className="vc-group"
            data-more={cards.length > FIRST_CARDS ? "true" : undefined}
            style={{ "--thread": color } as CSSProperties}
          >
            <h4 className="vc-node">
              <span className="vc-node-pill">
                <span aria-hidden className="vc-node-dot" />
                {label}
                <span className="vc-node-count">{cards.length}</span>
              </span>
            </h4>
            <ul className="vc-grid">
              {visible.map((card, i) => (
                <VivreCard key={card.character.id} card={card} chapter={chapter} index={i} onPick={onPick} />
              ))}
            </ul>
            {cards.length > FIRST_CARDS && (
              <button
                type="button"
                aria-expanded={all}
                onClick={() => {
                  const next = new Set(opened);
                  if (!next.delete(type)) next.add(type);
                  setOpened(next);
                }}
                className="vc-more"
              >
                {all ? "Réduire" : hidden === 1 ? "Voir 1 autre" : `Voir les ${hidden} autres`}
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}

/* --- Le tableau ------------------------------------------------------------------------- */

export interface RelationBoardProps {
  slug: string;
  chapter: number;
  /** Personnage choisi ; `null` ou inconnu à ce chapitre : le héros. */
  focusId: string | null;
  types: ReadonlySet<RelationType>;
  onToggleType: (type: RelationType) => void;
  /** Le lecteur touche une carte, ou choisit un personnage dans la recherche ; `from` est celui qu'il quitte. */
  onFocus: (id: string, from: string) => void;
  /** Personnage précédent de l'historique, s'il y en a un. */
  backId: string | null;
  onBack: () => void;
  onOpenPlace: (placeId: string) => void;
}

/**
 * Les liens d'un personnage, présentés comme des Vivre Cards : sa carte en tête, puis chaque famille de liens
 * (équipage, alliés, famille, rivaux, ennemis) sur un fil de sa couleur où pendent les cartes des personnages liés.
 * Toucher une carte la met au centre. Tout est daté : rien n'apparaît avant le chapitre affiché.
 */
export function RelationBoard({ slug, chapter, focusId, types, onToggleType, onFocus, backId, onBack, onOpenPlace }: RelationBoardProps) {
  const relations = useMemo(() => relationsAt(chapter), [chapter]);
  const stances = useMemo(() => stancesAt(chapter, relations), [chapter, relations]);
  const known = useMemo(() => charactersAt(chapter), [chapter]);

  const focus = useMemo(() => {
    for (const id of [focusId, DEFAULT_FOCUS]) {
      const character = id ? CHARACTER_BY_ID.get(id) : undefined;
      if (character && character.first <= chapter) return character;
    }
    return known[0];
  }, [focusId, chapter, known]);

  const groups = useMemo(() => {
    const byType = new Map<RelationType, Card[]>();
    if (!focus) return byType;
    for (const link of relationsOf(focus.id, relations)) {
      const character = CHARACTER_BY_ID.get(link.other);
      if (!character) continue;
      (byType.get(link.type) ?? byType.set(link.type, []).get(link.type)!).push({ character, link });
    }
    for (const cards of byType.values()) {
      cards.sort((a, b) => b.character.weight - a.character.weight || nameAt(a.character, chapter).localeCompare(nameAt(b.character, chapter), "fr"));
    }
    return byType;
  }, [focus, relations, chapter]);

  // Quand le personnage change, sa carte revient en haut de l'écran et reçoit le focus du clavier
  // (la carte touchée disparaît avec l'ancien tableau, le focus se perdrait sinon).
  const anchor = useRef<HTMLDivElement>(null);
  const shownId = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!focus) return;
    const previous = shownId.current;
    shownId.current = focus.id;
    if (previous === undefined || previous === focus.id) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    anchor.current?.querySelector<HTMLElement>(".vc-focus-name")?.focus({ preventScroll: true });
    anchor.current?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  }, [focus]);

  if (!focus) {
    return (
      <p className="rounded-card border border-dashed border-border-hover px-4 py-10 text-center text-sm text-text-muted">
        Personne n&apos;est encore apparu au chapitre {chapter}. Avance le curseur pour rencontrer les personnages.
      </p>
    );
  }

  const total = relationsOf(focus.id, relations).length;
  const present = TYPES.filter((type) => groups.get(type)?.length);
  // Un seul type de lien : les filtres répéteraient le titre du fil, sauf s'il a été masqué ailleurs (graphe 3D).
  const filterable = present.length > 1 || present.some((type) => !types.has(type));
  const back = backId && CHARACTER_BY_ID.get(backId);
  const backName = back && back.first <= chapter ? nameAt(back, chapter) : null;
  const follow = (id: string) => onFocus(id, focus.id);

  return (
    <div className="vc-board">
      <Picker chapter={chapter} known={known} focusId={focus.id} onPick={follow} />

      <div ref={anchor} className="mt-5 scroll-mt-20">
        <FocusCard
          key={focus.id}
          slug={slug}
          chapter={chapter}
          character={focus}
          stance={stances.get(focus.id) ?? "neutral"}
          linkCount={total}
          backName={backName}
          onBack={onBack}
          onOpenPlace={onOpenPlace}
        />
      </div>

      {total > 0 && (
        <div className="vc-junction">
          <span aria-hidden className="vc-stem" />
          {filterable && (
            <div role="group" aria-label="Types de liens" className="vc-filters">
              {present.map((type) => {
                const on = types.has(type);
                const { label, color } = STANCES[type];
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onToggleType(type)}
                    className={cn(
                      "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors duration-300 ease-ui",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                      on ? "border-border-hover bg-bg-elevated text-text-primary" : "border-border bg-bg-primary text-text-muted",
                    )}
                  >
                    <span aria-hidden className="size-2.5 rounded-full" style={{ background: on ? color : "transparent", border: `2px solid ${color}` }} />
                    {label}
                    <span className="tabular-nums text-text-muted">{groups.get(type)?.length}</span>
                  </button>
                );
              })}
            </div>
          )}
          <span aria-hidden className="vc-stem" />
        </div>
      )}

      <Branches key={focus.id} chapter={chapter} groups={groups} types={types} onPick={follow} />
    </div>
  );
}
