/**
 * Identité du site.
 * Pour renommer le site, ne modifier QUE ce fichier.
 */
export const SITE = {
  /** Nom complet. */
  name: "OharaBook",
  /** Découpage du nom pour le logo : `accent` s'affiche en rouge. */
  logo: { plain: "OHARA", accent: "BOOK", initial: "O" },
  tagline: "Lire One Piece en ligne",
  locale: "fr",
} as const;

/** Le site raconte One Piece : le menu mène à sa fiche et à sa carte (même identifiant que `featuredSlug` du catalogue). */
const MAIN_MANGA = "/manga/one-piece";

export interface NavLink {
  href: string;
  label: string;
  /** Icône du tiroir mobile. */
  icon: "chapters" | "map";
  /** Chemins où l'entrée est active ; par défaut son `href` et ses sous-pages. */
  active?: RegExp;
}

/**
 * Liens du menu principal (barre de navigation, tiroir sur mobile).
 * Seules les pages qui existent y figurent : une entrée ne s'ajoute qu'avec sa page.
 */
export const NAV_LINKS: readonly NavLink[] = [
  // La fiche et la liste des chapitres : la carte, sous-page de la fiche, a sa propre entrée.
  { href: MAIN_MANGA, label: "Les chapitres", icon: "chapters", active: /^\/manga\/one-piece\/?$/ },
  { href: `${MAIN_MANGA}/carte`, label: "Carte de l'équipage", icon: "map" },
];

/**
 * Routes sans barre de navigation globale : la liseuse a sa propre barre.
 * Motifs testés contre le chemin : /manga/[slug]/[number] est masqué,
 * la fiche /manga/[slug] garde la barre.
 */
export const NAV_HIDDEN_PATTERNS: readonly RegExp[] = [/^\/manga\/[^/]+\/\d+\/?$/];
