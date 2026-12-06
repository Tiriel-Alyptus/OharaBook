import type { MapPlace, Visit } from "./types";

/**
 * Lieux visités par l'équipage. La carte est schématique : elle déroule le monde à plat,
 * East Blue à gauche, la Red Line verticale à x = -92 (Reverse Mountain) et x = 22 (Sabaody,
 * Mary Geoise), Paradis entre les deux, Nouveau Monde à droite.
 */
export const RED_LINE_X = [-92, 22] as const;

export const PLACES: readonly MapPlace[] = [
  // --- East Blue ---
  { id: "foosha", name: "Village de Foosha", kind: "village", x: -176, z: 20, region: "east-blue", about: "Paisible village portuaire où Luffy a grandi." },
  { id: "shells", name: "Shells Town", kind: "town", x: -161, z: 6, region: "east-blue", about: "Ville portuaire dominée par une base de la Marine." },
  { id: "orange", name: "Orange Town", kind: "town", x: -150, z: 24, region: "east-blue", about: "Ville portuaire terrorisée par une bande de pirates." },
  { id: "syrup", name: "Village de Sirop", kind: "village", x: -138, z: 8, region: "east-blue", about: "Village tranquille au pied d'une colline, dominé par une grande demeure." },
  { id: "baratie", name: "Baratie", kind: "ship", x: -127, z: 26, region: "east-blue", about: "Restaurant flottant réputé dans toute East Blue." },
  { id: "cocoyasi", name: "Village de Cocoyashi", kind: "village", x: -117, z: 8, region: "east-blue", about: "Village d'orangers, soumis à la loi d'une bande de pirates." },
  { id: "loguetown", name: "Loguetown", kind: "town", x: -104, z: 24, region: "east-blue", about: "La ville du début et de la fin, où naquit et mourut le Roi des pirates." },

  // --- Paradis ---
  { id: "reverse", name: "Reverse Mountain", kind: "mountain", x: -92, z: 2, region: "paradise", about: "Montagne colossale où les quatre mers remontent avant de redescendre vers Grand Line." },
  { id: "whisky", name: "Whisky Peak", kind: "cactus", x: -78, z: -10, region: "paradise", about: "Escale chaleureuse nichée au pied de cactus géants." },
  { id: "littlegarden", name: "Little Garden", kind: "jungle", x: -65, z: 10, region: "paradise", about: "Île préhistorique où la vie sauvage a pris des proportions démesurées." },
  { id: "drum", name: "Île de Drum", kind: "snow", x: -53, z: -12, region: "paradise", about: "Île d'hiver battue par les tempêtes de neige, au royaume réputé pour ses médecins." },
  { id: "alabasta", name: "Alabasta", kind: "desert", x: -40, z: 8, region: "paradise", about: "Vaste royaume désertique, ravagé par la sécheresse et la guerre civile." },
  { id: "jaya", name: "Jaya", kind: "town", x: -28, z: -10, region: "paradise", about: "Île de Mock Town, repaire de pirates en quête de gloire et d'or." },
  { id: "skypiea", name: "Skypiea", kind: "sky", x: -22, z: -22, region: "paradise", about: "Île bâtie sur les nuages, accessible par un courant marin ascendant." },
  { id: "longring", name: "Long Ring Long Land", kind: "jungle", x: -12, z: 10, region: "paradise", about: "Archipel brumeux aux îles ceinturées d'arbres, théâtre d'un étrange jeu." },
  { id: "water7", name: "Water Seven", kind: "town", x: -1, z: -6, region: "paradise", about: "Cité des canaux, capitale mondiale des charpentiers de marine." },
  { id: "enies", name: "Enies Lobby", kind: "tower", x: 6, z: 18, region: "paradise", about: "Île judiciaire du Gouvernement mondial, sous la Porte de la Justice." },
  { id: "thriller", name: "Thriller Bark", kind: "ghost", x: 4, z: -28, region: "paradise", about: "Navire-île gigantesque, perdu dans la brume du Triangle de Florian." },
  { id: "sabaody", name: "Archipel Sabaody", kind: "mangrove", x: 14, z: 2, region: "paradise", about: "Archipel de mangroves géantes, dernière escale avant la Red Line." },
  { id: "amazonlily", name: "Amazon Lily", kind: "jungle", x: 8, z: -38, region: "paradise", about: "Île mystérieuse dans la Calm Belt, interdite aux hommes." },
  { id: "impeldown", name: "Impel Down", kind: "prison", x: -14, z: -52, region: "paradise", about: "Prison sous-marine du Gouvernement mondial, réservée aux pires criminels." },
  { id: "marineford", name: "Marineford", kind: "fortress", x: 17, z: 32, region: "paradise", about: "Quartier général de la Marine." },
  { id: "rusukaina", name: "Rusukaina", kind: "islet", x: 26, z: -40, region: "paradise", about: "Île sauvage de la Calm Belt, peuplée de bêtes féroces." },

  // --- Nouveau Monde ---
  { id: "fishman", name: "Île des Hommes-Poissons", kind: "bubble", x: 34, z: 16, region: "new-world", about: "Royaume sous-marin, à 10 000 mètres sous la mer, sous la Red Line." },
  { id: "punkhazard", name: "Punk Hazard", kind: "fireice", x: 48, z: -12, region: "new-world", about: "Île coupée en deux : un versant ravagé par les flammes, l'autre pris dans la glace." },
  { id: "dressrosa", name: "Dressrosa", kind: "toy", x: 62, z: 10, region: "new-world", about: "Royaume de la passion, des fleurs, des jouets et des combats." },
  { id: "zou", name: "Zou", kind: "elephant", x: 76, z: -14, region: "new-world", about: "Île mobile qui se déplace sur le dos d'un gigantesque éléphant." },
  { id: "wholecake", name: "Whole Cake Island", kind: "cake", x: 90, z: 10, region: "new-world", about: "Île-pâtisserie d'une Empereur, aux paysages de friandises." },
  { id: "wano", name: "Pays de Wano", kind: "ring", x: 106, z: -18, region: "new-world", about: "Pays fermé au monde, entouré de montagnes et d'une chute d'eau géante." },
  { id: "egghead", name: "Egghead", kind: "dome", x: 120, z: 8, region: "new-world", about: "Île du futur, abritant les recherches du plus grand scientifique du monde." },
  { id: "elbaf", name: "Elbaf", kind: "worldtree", x: 136, z: -12, region: "new-world", about: "Terre légendaire des géants, où l'on vénère les guerriers." },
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
  { place: "egghead", chapter: 1061 },
  { place: "elbaf", chapter: 1126 },
];
