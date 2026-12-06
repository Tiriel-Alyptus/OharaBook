/**
 * Identité du site.
 * Pour renommer le site, ne modifier QUE ce fichier.
 */
export const SITE = {
  /** Nom complet. */
  name: "OharaBook",
  /** Découpage du nom pour le logo : `accent` s'affiche en rouge. */
  logo: { plain: "OHARA", accent: "BOOK", initial: "O" },
  tagline: "Lire Les Cendres d'Ishara, du premier au dernier chapitre",
  locale: "fr",
} as const;

/** Liens du menu principal (barre de navigation, tiroir sur mobile). */
export const NAV_LINKS = [
  { href: "/chapitres", label: "Chapitres" },
  { href: "/univers", label: "Univers" },
  { href: "/ma-lecture", label: "Ma lecture" },
] as const;

/** Page qui reçoit la recherche de chapitre de la barre de navigation (`?q=`). */
export const SEARCH_PATH = "/chapitres";

/** Routes sans barre de navigation globale : la liseuse (/lire/[number]) a sa propre barre. */
export const NAV_HIDDEN_PATTERNS: readonly RegExp[] = [/^\/lire\/\d+\/?$/];
