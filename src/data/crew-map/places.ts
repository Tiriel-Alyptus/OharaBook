import type { MapPlace, Visit } from "./types";

/**
 * Lieux de la carte, placés d'après la carte du monde, qui dessine une croix : la Red Line (un continent qui fait le
 * tour du globe) est verticale, Grand Line la croise à l'horizontale, bordée de part et d'autre par les Calm Belts.
 * Au centre, la Red Line de Mary Geoise : Paradis, la première moitié de
 * Grand Line, est à l'ouest (à gauche) ; le Nouveau Monde, la seconde, à l'est. Le voyage se lit donc de gauche à droite.
 * Les quatre mers occupent les quatre quarts : East Blue au nord-ouest, North Blue au nord-est, South Blue au sud-ouest,
 * West Blue au sud-est.
 *
 * Les deux bords de la carte sont le même méridien, l'autre versant de la Red Line : Reverse Mountain se dresse dessus,
 * au bord ouest, là où le navire, venu d'East Blue, bascule dans Grand Line.
 *
 * La Red Line est continue : on ne la franchit qu'en passant dessous, par l'île des Hommes-Poissons, qui repose au fond
 * de la mer à son pied.
 *
 * Un lieu sans étape dans `VISITS` est hors de la route du navire : il porte `seen`, le chapitre où le lecteur le découvre
 * (îles où l'équipage est dispersé, lieux d'un souvenir).
 */
/** Demi-tour du monde : la carte va de -WORLD_HALF à +WORLD_HALF d'ouest en est, et ses deux bords se rejoignent. */
export const WORLD_HALF = 267;

/** Abscisses où la Red Line se dresse : son autre versant (bord ouest), Mary Geoise (centre), l'autre versant (bord est). */
export const RED_LINE_X = [-WORLD_HALF, 0, WORLD_HALF] as const;

/** Latitude des deux Calm Belts (l'une au nord de Grand Line, l'autre au sud) et leur demi-largeur. */
export const CALM_BELT = { z: 57, half: 12 } as const;

export const PLACES: readonly MapPlace[] = [
  // --- East Blue ---
  { id: "foosha", name: "Village de Foosha", kind: "village", x: -39, z: -105, region: "east-blue", about: "Paisible village portuaire où Luffy a grandi." },
  { id: "shells", name: "Shells Town", kind: "town", x: -72, z: -138, region: "east-blue", about: "Ville portuaire dominée par une base de la Marine." },
  { id: "orange", name: "Orange Town", kind: "town", x: -102, z: -102, region: "east-blue", about: "Ville portuaire terrorisée par une bande de pirates." },
  { id: "syrup", name: "Village de Sirop", kind: "village", x: -138, z: -129, region: "east-blue", about: "Village tranquille au pied d'une colline, dominé par une grande demeure." },
  { id: "baratie", name: "Baratie", kind: "ship", x: -168, z: -93, region: "east-blue", about: "Restaurant flottant réputé dans toute East Blue." },
  { id: "cocoyasi", name: "Village de Cocoyashi", kind: "village", x: -204, z: -120, region: "east-blue", about: "Village d'orangers, soumis à la loi d'une bande de pirates." },
  { id: "loguetown", name: "Loguetown", kind: "town", x: -231, z: -84, region: "east-blue", about: "La ville du début et de la fin, où naquit et mourut le Roi des pirates." },

  // --- Paradis ---
  { id: "reverse", name: "Reverse Mountain", kind: "mountain", x: -267, z: 0, region: "paradise", level: "ridge", about: "Montagne colossale où les quatre mers remontent avant de redescendre vers Grand Line." },
  { id: "whisky", name: "Whisky Peak", kind: "cactus", x: -234, z: 8, region: "paradise", about: "Escale chaleureuse nichée au pied de cactus géants." },
  { id: "littlegarden", name: "Little Garden", kind: "jungle", x: -212, z: -8, region: "paradise", about: "Île préhistorique où la vie sauvage a pris des proportions démesurées." },
  { id: "drum", name: "Île de Drum", kind: "snow", x: -186, z: -21, region: "paradise", about: "Île d'hiver battue par les tempêtes de neige, au royaume réputé pour ses médecins." },
  { id: "alabasta", name: "Alabasta", kind: "desert", x: -162, z: 18, region: "paradise", about: "Vaste royaume désertique, ravagé par la sécheresse et la guerre civile." },
  { id: "jaya", name: "Jaya", kind: "town", x: -138, z: -3, region: "paradise", about: "Île de Mock Town, repaire de pirates en quête de gloire et d'or." },
  { id: "skypiea", name: "Skypiea", kind: "sky", x: -129, z: -32, region: "paradise", about: "Île bâtie sur les nuages, accessible par un courant marin ascendant." },
  { id: "longring", name: "Long Ring Long Land", kind: "jungle", x: -111, z: 12, region: "paradise", about: "Archipel brumeux aux îles ceinturées d'arbres, théâtre d'un étrange jeu." },
  { id: "water7", name: "Water Seven", kind: "town", x: -87, z: -9, region: "paradise", about: "Cité des canaux, capitale mondiale des charpentiers de marine." },
  { id: "enies", name: "Enies Lobby", kind: "tower", x: -65, z: 9, region: "paradise", about: "Île judiciaire du Gouvernement mondial, sous la Porte de la Justice." },
  { id: "thriller", name: "Thriller Bark", kind: "ghost", x: -78, z: 35, region: "paradise", about: "Navire-île gigantesque, perdu dans la brume du Triangle de Florian." },
  { id: "sabaody", name: "Archipel Sabaody", kind: "mangrove", x: -38, z: -6, region: "paradise", about: "Archipel de mangroves géantes, dernière escale avant la Red Line." },
  { id: "amazonlily", name: "Amazon Lily", kind: "jungle", x: -81, z: 63, region: "calm-belt", about: "Île mystérieuse dans la Calm Belt, interdite aux hommes." },
  { id: "impeldown", name: "Impel Down", kind: "prison", x: -48, z: 57, region: "calm-belt", about: "Prison sous-marine du Gouvernement mondial, réservée aux pires criminels." },
  { id: "marineford", name: "Marineford", kind: "fortress", x: -38, z: 27, region: "paradise", about: "Quartier général de la Marine." },
  { id: "rusukaina", name: "Rusukaina", kind: "islet", x: -108, z: 56, region: "calm-belt", about: "Île sauvage de la Calm Belt, peuplée de bêtes féroces." },

  // --- Hors de la route : les îles où l'équipage est dispersé, et celles d'un souvenir ---
  { id: "ohara", name: "Ohara", kind: "worldtree", x: 75, z: 96, region: "west-blue", seen: 392, about: "Île des savants de West Blue, dont l'Arbre de la connaissance abrite la plus grande bibliothèque du monde." },
  { id: "kuraigana", name: "Île Kuraigana", kind: "ghost", x: -236, z: -33, region: "paradise", seen: 525, about: "Île lugubre de Grand Line : les ruines d'un royaume disparu, dominées par un château." },
  { id: "weatheria", name: "Weatheria", kind: "sky", x: -98, z: -36, region: "paradise", seen: 525, about: "Petite île céleste où de vieux savants étudient le climat." },
  { id: "karakuri", name: "Île Karakuri", kind: "snow", x: -159, z: -35, region: "paradise", seen: 525, about: "Île d'hiver de Grand Line, truffée de machines étonnantes." },
  { id: "kamabakka", name: "Royaume de Kamabakka", kind: "jungle", x: -135, z: 36, region: "paradise", seen: 525, about: "Momoiro, l'île rose de Grand Line, et son royaume haut en couleur." },
  { id: "boin", name: "Archipel de Boin", kind: "jungle", x: -212, z: 33, region: "paradise", seen: 525, about: "Forêt gloutonne de Grand Line : tout s'y mange, et tout y cherche à vous manger." },
  { id: "namakura", name: "Île Namakura", kind: "ghost", x: -54, z: -33, region: "paradise", seen: 525, about: "Île pauvre et lugubre de Grand Line, dont les habitants vivent dans la peur." },
  { id: "torino", name: "Royaume de Torino", kind: "jungle", x: -147, z: 96, region: "south-blue", seen: 525, about: "Île sauvage de South Blue, où nichent des oiseaux géants." },
  { id: "tequilawolf", name: "Tequila Wolf", kind: "tower", x: -174, z: -153, region: "east-blue", seen: 525, about: "Pays d'East Blue bâti sur un pont colossal, en chantier depuis des siècles." },

  // --- Nouveau Monde ---
  { id: "fishman", name: "Île des Hommes-Poissons", kind: "bubble", x: 39, z: 11, region: "new-world", level: "deep", about: "Royaume sous-marin, à 10 000 mètres sous la mer, sous la Red Line." },
  { id: "punkhazard", name: "Punk Hazard", kind: "fireice", x: 51, z: -26, region: "new-world", about: "Île coupée en deux : un versant ravagé par les flammes, l'autre pris dans la glace." },
  { id: "dressrosa", name: "Dressrosa", kind: "toy", x: 75, z: 12, region: "new-world", about: "Royaume de la passion, des fleurs, des jouets et des combats." },
  { id: "zou", name: "Zou", kind: "elephant", x: 99, z: -5, region: "new-world", about: "Île mobile qui se déplace sur le dos d'un gigantesque éléphant." },
  { id: "wholecake", name: "Whole Cake Island", kind: "cake", x: 117, z: 27, region: "new-world", about: "Île-pâtisserie d'une Empereur, aux paysages de friandises." },
  { id: "wano", name: "Pays de Wano", kind: "ring", x: 144, z: -3, region: "new-world", about: "Pays fermé au monde, entouré de montagnes et d'une chute d'eau géante." },
  { id: "egghead", name: "Egghead", kind: "dome", x: 174, z: -24, region: "new-world", about: "Île du futur, abritant les recherches du plus grand scientifique du monde." },
  { id: "elbaf", name: "Elbaf", kind: "worldtree", x: 210, z: -20, region: "new-world", about: "Terre légendaire des géants, où l'on vénère les guerriers." },
  { id: "onigashima", name: "Onigashima", kind: "mountain", x: 153, z: 26, region: "new-world", about: "Île en forme de crâne cornu, au large de Wano : le repaire d'un Empereur." },
  { id: "hachinosu", name: "Hachinosu", kind: "fortress", x: 201, z: 29, region: "new-world", seen: 1080, about: "L'île des pirates : un repaire sans foi ni loi du Nouveau Monde, au pied d'un rocher en forme de crâne." },
  { id: "sorbet", name: "Royaume de Sorbet", kind: "village", x: -207, z: 108, region: "south-blue", seen: 1097, about: "Petit royaume pauvre de South Blue." },
];

/** Le voyage, dans l'ordre. Un lieu revisité apparaît plusieurs fois. */
export const VISITS: readonly Visit[] = [
  { place: "foosha", chapter: 1 },
  { place: "shells", chapter: 3 },
  { place: "orange", chapter: 8 },
  { place: "syrup", chapter: 23 },
  { place: "baratie", chapter: 43 },
  { place: "cocoyasi", chapter: 70 },
  { place: "loguetown", chapter: 96 },
  { place: "reverse", chapter: 101 },
  { place: "whisky", chapter: 106 },
  { place: "littlegarden", chapter: 115 },
  { place: "drum", chapter: 132 },
  { place: "alabasta", chapter: 155 },
  { place: "jaya", chapter: 222 },
  { place: "skypiea", chapter: 239 },
  { place: "longring", chapter: 304 },
  { place: "water7", chapter: 323 },
  { place: "enies", chapter: 375 },
  { place: "water7", chapter: 431 },
  { place: "thriller", chapter: 443 },
  { place: "sabaody", chapter: 496 },
  { place: "amazonlily", chapter: 514 },
  { place: "impeldown", chapter: 525 },
  { place: "marineford", chapter: 550 },
  { place: "rusukaina", chapter: 597 },
  { place: "sabaody", chapter: 598 },
  { place: "fishman", chapter: 603 },
  { place: "punkhazard", chapter: 655 },
  { place: "dressrosa", chapter: 700 },
  { place: "zou", chapter: 802 },
  { place: "wholecake", chapter: 826 },
  { place: "wano", chapter: 909 },
  { place: "onigashima", chapter: 978 },
  { place: "wano", chapter: 1051 },
  { place: "egghead", chapter: 1061 },
  { place: "elbaf", chapter: 1126 },
];
