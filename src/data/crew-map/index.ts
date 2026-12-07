import { CHARACTERS } from "./characters";
import { PLACE_EVENTS } from "./events";
import { PLACES, VISITS } from "./places";
import { RELATIONS } from "./relations";
import type { GroupId, MapCharacter, MapPlace, MapRelation, PlaceEvent, PlaceState, RelationType, Stance, Timeline, Visit } from "./types";

export * from "./types";
export * from "./ships";
export * from "./portraits";
export { CALM_BELT, PLACES, RED_LINE_X, VISITS, WORLD_HALF } from "./places";
export { CHARACTERS } from "./characters";
export { RELATIONS } from "./relations";
export { PLACE_EVENTS } from "./events";

/** La carte raconte One Piece : c'est le seul manga qui en a une. */
export const MAP_MANGA_ID = "one-piece";

export const PLACE_BY_ID: ReadonlyMap<string, MapPlace> = new Map(PLACES.map((p) => [p.id, p]));
export const CHARACTER_BY_ID: ReadonlyMap<string, MapCharacter> = new Map(CHARACTERS.map((c) => [c.id, c]));

/** Les dix membres de l'équipage : la « position » d'un personnage se mesure par rapport à eux. */
export const CREW_IDS: ReadonlySet<string> = new Set(CHARACTERS.filter((c) => c.group === "crew" || c.groupFrom.some(([, g]) => g === "crew")).map((c) => c.id));

/** Dernière valeur d'une chronologie atteinte au chapitre `chapter` (`undefined` avant la première). */
export function valueAt<T>(timeline: Timeline<T>, chapter: number): T | undefined {
  let found: T | undefined;
  for (const [from, value] of timeline) {
    if (from > chapter) break;
    found = value;
  }
  return found;
}

/** Même chose, avec la première valeur en repli (pour un personnage déjà visible). */
export function valueOrFirst<T>(timeline: Timeline<T>, chapter: number): T {
  return valueAt(timeline, chapter) ?? timeline[0][1];
}

export const nameAt = (c: MapCharacter, chapter: number) => valueOrFirst(c.name, chapter);
export const roleAt = (c: MapCharacter, chapter: number) => valueOrFirst(c.role, chapter);

/** Affiliation à un chapitre donné (pour l'affichage). */
export function groupAt(c: MapCharacter, chapter: number): GroupId {
  return valueAt(c.groupFrom, chapter) ?? c.group;
}

/** Textes de la fiche déjà dévoilés au chapitre `chapter`. */
export function bioAt(c: MapCharacter, chapter: number): string[] {
  return c.bio.filter(([from]) => from <= chapter).map(([, text]) => text);
}

/* --- Lieux et voyage ------------------------------------------------------ */

const firstVisits = new Map<string, number>();
for (const v of VISITS) if (!firstVisits.has(v.place)) firstVisits.set(v.place, v.chapter);
// Un lieu hors de la route n'a pas d'étape : il apparaît au chapitre où le lecteur le découvre.
for (const p of PLACES) if (p.seen !== undefined && !firstVisits.has(p.id)) firstVisits.set(p.id, p.seen);

/** Chapitre où un lieu apparaît sur la carte : première escale du navire, ou découverte d'un lieu hors de la route. */
export const firstVisit = (placeId: string): number => firstVisits.get(placeId) ?? Infinity;

export const visitsAt = (chapter: number): Visit[] => VISITS.filter((v) => v.chapter <= chapter);

export const placesAt = (chapter: number): MapPlace[] => PLACES.filter((p) => firstVisit(p.id) <= chapter);

export const chaptersAt = (placeId: string): number[] => VISITS.filter((v) => v.place === placeId).map((v) => v.chapter);

/** Événements d'un lieu déjà connus du lecteur, du plus ancien au plus récent. */
export const eventsAt = (placeId: string, chapter: number): PlaceEvent[] =>
  PLACE_EVENTS.filter((e) => e.place === placeId && e.chapter <= chapter).sort((a, b) => a.chapter - b.chapter);

/** État d'un lieu : celui de son dernier événement connu ; un lieu détruit le reste. */
export function placeStateAt(placeId: string, chapter: number): PlaceState | undefined {
  const events = eventsAt(placeId, chapter);
  return events.some((e) => e.state === "destroyed") ? "destroyed" : events[events.length - 1]?.state;
}

/** Lieu où l'équipage se trouve au chapitre `chapter` (`undefined` avant le début du voyage). */
export function currentPlace(chapter: number): MapPlace | undefined {
  const visits = visitsAt(chapter);
  const last = visits[visits.length - 1];
  return last && PLACE_BY_ID.get(last.place);
}

/* --- Personnages et relations -------------------------------------------- */

export const charactersAt = (chapter: number): MapCharacter[] => CHARACTERS.filter((c) => c.first <= chapter);

export function relationTypeAt(rel: MapRelation, chapter: number): RelationType | null {
  return valueAt(rel.steps, chapter) ?? null;
}

export interface ActiveRelation {
  a: string;
  b: string;
  type: RelationType;
  /** Chapitre où ce type de lien est apparu. */
  since: number;
}

/** Liens connus du lecteur : les deux personnages sont déjà rencontrés et le lien existe. */
export function relationsAt(chapter: number): ActiveRelation[] {
  const out: ActiveRelation[] = [];
  for (const rel of RELATIONS) {
    const a = CHARACTER_BY_ID.get(rel.a);
    const b = CHARACTER_BY_ID.get(rel.b);
    if (!a || !b || a.first > chapter || b.first > chapter) continue;
    let type: RelationType | null = null;
    let since = 0;
    for (const [from, value] of rel.steps) {
      if (from > chapter) break;
      type = value;
      since = from;
    }
    if (type) out.push({ a: rel.a, b: rel.b, type, since: Math.max(since, a.first, b.first) });
  }
  return out;
}

/**
 * Position de chaque personnage vis-à-vis de l'équipage : membre, allié, ennemi…
 * Le lien avec Luffy prime ; à défaut, le lien le plus récent avec un autre membre.
 */
export function stancesAt(chapter: number, relations: readonly ActiveRelation[] = relationsAt(chapter)): Map<string, Stance> {
  const best = new Map<string, { type: RelationType; since: number; withLuffy: boolean }>();
  for (const r of relations) {
    for (const [self, other] of [[r.a, r.b], [r.b, r.a]] as const) {
      if (!CREW_IDS.has(other)) continue;
      const cand = { type: r.type, since: r.since, withLuffy: other === "luffy" };
      const cur = best.get(self);
      if (!cur || (cand.withLuffy && !cur.withLuffy) || (cand.withLuffy === cur.withLuffy && cand.since > cur.since)) best.set(self, cand);
    }
  }
  const stances = new Map<string, Stance>();
  for (const c of charactersAt(chapter)) {
    if (groupAt(c, chapter) === "crew") stances.set(c.id, "crew");
    else stances.set(c.id, best.get(c.id)?.type ?? "neutral");
  }
  return stances;
}

/** Relations d'un personnage, avec le personnage en face. */
export function relationsOf(id: string, relations: readonly ActiveRelation[]): Array<ActiveRelation & { other: string }> {
  return relations.filter((r) => r.a === id || r.b === id).map((r) => ({ ...r, other: r.a === id ? r.b : r.a }));
}
