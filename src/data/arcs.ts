/**
 * Arcs narratifs de One Piece, regroupés en sagas.
 * Source : One Piece Wiki (onepiece.fandom.com/wiki/Story_Arcs) pour les arcs, leurs bornes
 * de chapitres et leur regroupement en sagas ; les libellés sont affichés en français.
 * `to: null` = arc en cours (il s'étend jusqu'au dernier chapitre publié).
 * Pour corriger une borne, il suffit de modifier ce fichier (l'ordre doit rester
 * chronologique et sans trou).
 */
export interface Arc {
  id: string;
  name: string;
  saga: string;
  from: number;
  to: number | null;
}

export const ARCS: readonly Arc[] = [
  { id: "romance-dawn", name: "Romance Dawn", saga: "East Blue", from: 1, to: 7 },
  { id: "orange-town", name: "Orange Town", saga: "East Blue", from: 8, to: 21 },
  { id: "syrup-village", name: "Village de Sirop", saga: "East Blue", from: 22, to: 41 },
  { id: "baratie", name: "Baratie", saga: "East Blue", from: 42, to: 68 },
  { id: "arlong-park", name: "Arlong Park", saga: "East Blue", from: 69, to: 95 },
  { id: "loguetown", name: "Loguetown", saga: "East Blue", from: 96, to: 100 },
  { id: "reverse-mountain", name: "Reverse Mountain", saga: "Alabasta", from: 101, to: 105 },
  { id: "whisky-peak", name: "Whisky Peak", saga: "Alabasta", from: 106, to: 114 },
  { id: "little-garden", name: "Little Garden", saga: "Alabasta", from: 115, to: 129 },
  { id: "drum-island", name: "Drum", saga: "Alabasta", from: 130, to: 154 },
  { id: "alabasta", name: "Alabasta", saga: "Alabasta", from: 155, to: 217 },
  { id: "jaya", name: "Jaya", saga: "Île du Ciel", from: 218, to: 236 },
  { id: "skypiea", name: "Skypiea", saga: "Île du Ciel", from: 237, to: 302 },
  { id: "long-ring-long-land", name: "Long Ring Long Land", saga: "Water Seven", from: 303, to: 321 },
  { id: "water-seven", name: "Water Seven", saga: "Water Seven", from: 322, to: 374 },
  { id: "enies-lobby", name: "Enies Lobby", saga: "Water Seven", from: 375, to: 430 },
  { id: "post-enies-lobby", name: "Après Enies Lobby", saga: "Water Seven", from: 431, to: 441 },
  { id: "thriller-bark", name: "Thriller Bark", saga: "Thriller Bark", from: 442, to: 489 },
  { id: "sabaody", name: "Archipel Sabaody", saga: "Guerre au sommet", from: 490, to: 513 },
  { id: "amazon-lily", name: "Amazon Lily", saga: "Guerre au sommet", from: 514, to: 524 },
  { id: "impel-down", name: "Impel Down", saga: "Guerre au sommet", from: 525, to: 549 },
  { id: "marineford", name: "Marineford", saga: "Guerre au sommet", from: 550, to: 580 },
  { id: "post-war", name: "Après la guerre", saga: "Guerre au sommet", from: 581, to: 597 },
  { id: "return-sabaody", name: "Retour à Sabaody", saga: "Île des Hommes-Poissons", from: 598, to: 602 },
  { id: "fish-man-island", name: "Île des Hommes-Poissons", saga: "Île des Hommes-Poissons", from: 603, to: 653 },
  { id: "punk-hazard", name: "Punk Hazard", saga: "Dressrosa", from: 654, to: 699 },
  { id: "dressrosa", name: "Dressrosa", saga: "Dressrosa", from: 700, to: 801 },
  { id: "zou", name: "Zou", saga: "Whole Cake Island", from: 802, to: 824 },
  { id: "whole-cake-island", name: "Whole Cake Island", saga: "Whole Cake Island", from: 825, to: 902 },
  { id: "levely", name: "Levely", saga: "Whole Cake Island", from: 903, to: 908 },
  { id: "wano", name: "Pays de Wano", saga: "Pays de Wano", from: 909, to: 1057 },
  { id: "egghead", name: "Egghead", saga: "Saga finale", from: 1058, to: 1125 },
  { id: "elbaf", name: "Elbaf", saga: "Saga finale", from: 1126, to: null },
];

/** Arc d'un chapitre (le dernier arc pour les chapitres plus récents que le catalogue). */
export function arcOfChapter(number: number): Arc {
  for (const arc of ARCS) {
    if (number >= arc.from && (arc.to === null || number <= arc.to)) return arc;
  }
  return number < ARCS[0].from ? ARCS[0] : ARCS[ARCS.length - 1];
}
