/**
 * Zoom de la liseuse, en pourcentage de la taille d'ajustement :
 * - vertical : largeur de référence de la colonne de pages ;
 * - horizontal : hauteur disponible à l'écran.
 */
export const ZOOM = { min: 50, max: 200, step: 10, default: 100 } as const;
export const clampZoom = (z: number) => Math.min(ZOOM.max, Math.max(ZOOM.min, Math.round(z)));
/** Largeur d'une page à 100 % en mode vertical. */
export const VERTICAL_BASE_WIDTH = 720;
