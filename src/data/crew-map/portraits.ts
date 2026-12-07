/**
 * Portraits des personnages : une illustration carrée (tête et épaules) par personnage, hébergée avec les
 * autres visuels sur le VPS et servie sous `/portraits/<id>.webp` (voir `rewrites` dans next.config.ts
 * et `backend/build-character-portraits.mjs`). Même origine que le site : le navigateur peut donc les
 * utiliser comme textures WebGL sans autorisation CORS.
 */
export const portraitUrl = (id: string): string => `/portraits/${id}.webp`;

/** Source des illustrations, citée sous la carte. */
export const PORTRAIT_CREDIT = { name: "AniList", url: "https://anilist.co" } as const;
