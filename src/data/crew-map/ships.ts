/**
 * Les navires de l'équipage au fil des chapitres. Les modèles 3D du Vogue Merry et du Thousand Sunny
 * viennent de Sketchfab (licence CC BY 4.0) : leurs auteurs sont crédités sur la page de la carte.
 */

export type ShipId = "dinghy" | "merry" | "sunny";

export interface ModelCredit {
  /** Titre du modèle sur Sketchfab. */
  title: string;
  author: string;
  authorUrl: string;
  sourceUrl: string;
}

export interface Ship {
  id: ShipId;
  /** Premier chapitre où l'équipage navigue sur ce bateau. */
  from: number;
  /** Nom du bateau, tant qu'il est celui de l'équipage ; une simple barque n'en a pas. */
  name?: string;
  /** Dernier chapitre où le nom s'affiche (le Vogue Merry est brûlé au chapitre 430). */
  until?: number;
  /** Crédit du modèle 3D, quand il y en a un. */
  credit?: ModelCredit;
}

export const SHIP_LICENSE = { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" } as const;

export const SHIPS: readonly Ship[] = [
  // Avant le Vogue Merry (offert à la fin de l'arc du village de Sirop, chapitre 41), l'équipage navigue en barque.
  { id: "dinghy", from: 1 },
  {
    id: "merry",
    from: 41,
    until: 430,
    name: "Vogue Merry",
    credit: {
      title: "One Piece - Going Merry",
      author: "Anex",
      authorUrl: "https://sketchfab.com/anex",
      sourceUrl: "https://sketchfab.com/3d-models/one-piece-going-merry-0e1f16189e8b4b4d9d9c3c60893d692b",
    },
  },
  // Le Thousand Sunny apparaît au chapitre 436, six chapitres après les adieux au Merry.
  {
    id: "sunny",
    from: 436,
    name: "Thousand Sunny",
    credit: {
      title: "One piece Thousand Sunny",
      author: "Miraculousetabug",
      authorUrl: "https://sketchfab.com/descendienteslamasmendieta",
      sourceUrl: "https://sketchfab.com/3d-models/one-piece-thousand-sunny-99986d1c93654c9d8889017435b5fe06",
    },
  },
];

/** Bateau de l'équipage au chapitre `chapter` : le dernier dont le premier chapitre est atteint. */
export function shipAt(chapter: number): Ship {
  let ship = SHIPS[0];
  for (const candidate of SHIPS) if (candidate.from <= chapter) ship = candidate;
  return ship;
}

/** Nom du bateau à afficher au chapitre `chapter` : rien pour une barque, ni entre l'adieu au Merry et l'arrivée du Sunny. */
export function shipNameAt(chapter: number): string | undefined {
  const ship = shipAt(chapter);
  return ship.name && (ship.until === undefined || chapter <= ship.until) ? ship.name : undefined;
}
