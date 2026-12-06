/**
 * Identité du site.
 * Pour renommer le site, ne modifier QUE ce fichier.
 */
export const SITE = {
  /** Nom complet. */
  name: "OharaBook",
  /** Découpage du nom pour le logo : `accent` s'affiche en rouge. */
  logo: { plain: "OHARA", accent: "BOOK", initial: "O" },
  tagline: "Lecture de mangas en ligne",
  locale: "fr",
} as const;

/** Liens du menu principal (barre de navigation, tiroir sur mobile). */
export const NAV_LINKS = [
  { href: "/explorer", label: "Explorer" },
  { href: "/populaire", label: "Populaire" },
  { href: "/genres", label: "Genres" },
  { href: "/ma-liste", label: "Ma Liste" },
] as const;

/** Page qui reçoit la recherche de la barre de navigation (`?q=`). */
export const SEARCH_PATH = "/explorer";

/**
 * Routes sans barre de navigation globale : la liseuse a sa propre barre.
 * Motifs testés contre le chemin : /manga/[slug]/[number] est masqué,
 * la fiche /manga/[slug] garde la barre.
 */
export const NAV_HIDDEN_PATTERNS: readonly RegExp[] = [
  /^\/manga\/[^/]+\/\d+\/?$/,
  /^\/bibliotheque\/[^/]+\/\d+\/?$/,
];

/** Lien de la bibliothèque locale, ajouté au menu seulement si elle est activée. */
export const LIBRARY_NAV_LINK = { href: "/bibliotheque", label: "Bibliothèque" } as const;
