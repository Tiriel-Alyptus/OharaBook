/**
 * Données de la carte de l'équipage du Chapeau de paille.
 *
 * Tout ce que le lecteur voit dépend de sa progression : chaque lieu, personnage, relation
 * et texte est daté par un numéro de chapitre, et rien n'est affiché avant. En cas de doute
 * sur une date, on choisit toujours la plus tardive (mieux vaut dévoiler trop tard).
 *
 * Sources : One Piece Wiki (chapitres de première apparition), lecture du manga pour le reste.
 */

/** Une valeur qui évolue au fil des chapitres : `[chapitre à partir duquel elle s'applique, valeur]`. */
export type Timeline<T> = ReadonlyArray<readonly [from: number, value: T]>;

export type GroupId = "crew" | "marine" | "government" | "revolution" | "pirate" | "baroque" | "civil";

/** Nature d'un lien entre deux personnages. */
export type RelationType = "crew" | "ally" | "family" | "rival" | "enemy";

/** Position d'un personnage vis-à-vis de l'équipage, à un chapitre donné. */
export type Stance = RelationType | "neutral";

export const GROUPS: Record<GroupId, string> = {
  crew: "Équipage du Chapeau de paille",
  marine: "Marine",
  government: "Gouvernement mondial",
  revolution: "Armée révolutionnaire",
  pirate: "Pirates",
  baroque: "Baroque Works",
  civil: "Civils et indépendants",
};

export const STANCES: Record<Stance, { label: string; color: string }> = {
  crew: { label: "Équipage", color: "#f6c453" },
  ally: { label: "Allié", color: "#3ddc97" },
  family: { label: "Famille", color: "#5aa9ff" },
  rival: { label: "Rival", color: "#b78cff" },
  enemy: { label: "Ennemi", color: "#ff4d5e" },
  neutral: { label: "Neutre", color: "#8b93a1" },
};

/** Décor d'une île sur la carte (voir la scène 3D). */
export type PlaceKind =
  | "village"
  | "town"
  | "ship"
  | "mountain"
  | "cactus"
  | "jungle"
  | "snow"
  | "desert"
  | "sky"
  | "tower"
  | "ghost"
  | "mangrove"
  | "prison"
  | "fortress"
  | "bubble"
  | "fireice"
  | "toy"
  | "elephant"
  | "cake"
  | "ring"
  | "dome"
  | "worldtree"
  | "islet";

export type Region = "east-blue" | "paradise" | "calm-belt" | "new-world" | "south-blue" | "west-blue";

export interface MapPlace {
  id: string;
  name: string;
  kind: PlaceKind;
  /** Position sur la carte, d'après la géographie du monde (x vers l'est, z vers le sud). */
  x: number;
  z: number;
  region: Region;
  /** Lieu hors de la route du navire : chapitre où le lecteur le découvre (absent pour une étape du voyage). */
  seen?: number;
  /** Lieu qui n'est pas à flot : perché sur la Red Line (`ridge`), ou au fond de la mer, sous la surface (`deep`). */
  level?: "ridge" | "deep";
  /** Description sans spoiler, valable dès la première visite. */
  about: string;
}

/** Une étape du voyage : l'équipage arrive sur `place` au chapitre `chapter`. */
export interface Visit {
  place: string;
  chapter: number;
}

export interface MapCharacter {
  id: string;
  name: Timeline<string>;
  role: Timeline<string>;
  bio: Timeline<string>;
  group: GroupId;
  /** Changements d'affiliation (ex. un ennemi qui rejoint l'équipage). */
  groupFrom: Timeline<GroupId>;
  /** Chapitre de première apparition : le personnage reste caché avant. */
  first: number;
  /** Lieu de la première rencontre (affiché seulement une fois visité). */
  place?: string;
  /** Importance : 3 équipage, 2 personnage majeur, 1 secondaire. */
  weight: 1 | 2 | 3;
}

export interface MapRelation {
  a: string;
  b: string;
  /** Évolution du lien ; `null` = plus de lien. */
  steps: Timeline<RelationType | null>;
}

/** État d'un lieu après un événement : rasé, ravagé (il s'en relèvera), ou simplement transformé. */
export type PlaceState = "destroyed" | "ravaged" | "changed";

export const PLACE_STATES: Record<PlaceState, string> = {
  destroyed: "Lieu détruit",
  ravaged: "Lieu ravagé",
  changed: "Lieu transformé",
};

/** Un événement qui change un lieu, connu du lecteur à partir de `chapter`. */
export interface PlaceEvent {
  place: string;
  chapter: number;
  state: PlaceState;
  title: string;
  /** Ce qui s'est passé, sans rien dévoiler au-delà de `chapter`. */
  about: string;
}
