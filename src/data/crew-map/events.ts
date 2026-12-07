import type { PlaceEvent } from "./types";

/**
 * Ce qui arrive aux lieux au fil de l'histoire : une île rasée par la Marine, ravagée par une bataille, ou transformée
 * par ce qui s'y joue. Chaque événement n'apparaît qu'à partir de son chapitre : avant, le lieu se montre tel que
 * l'équipage l'a découvert. Dans le doute sur un chapitre, on prend le plus tardif.
 */
export const PLACE_EVENTS: readonly PlaceEvent[] = [
  // --- East Blue ---
  { place: "baratie", chapter: 68, state: "changed", title: "Abîmé par la bataille", about: "Le restaurant sort éprouvé de l'assaut d'une flotte pirate, mais ses cuisines tournent toujours." },
  { place: "cocoyasi", chapter: 94, state: "changed", title: "Libéré", about: "Le repaire des pirates est rasé : le village est libre après huit ans d'occupation." },

  // --- Paradis ---
  { place: "drum", chapter: 153, state: "changed", title: "Neige rose", about: "Le royaume chasse son tyran, et une neige rose comme des fleurs de cerisier tombe sur la montagne." },
  { place: "alabasta", chapter: 211, state: "changed", title: "La pluie revient", about: "La guerre civile s'arrête, et la pluie tombe enfin sur le royaume." },
  { place: "skypiea", chapter: 300, state: "changed", title: "La cloche d'or a sonné", about: "Quatre siècles de guerre prennent fin : les deux peuples du ciel partagent désormais l'île." },
  { place: "water7", chapter: 366, state: "ravaged", title: "Frappée par Aqua Laguna", about: "Le raz-de-marée de l'année, d'une violence inédite, ravage la ville basse ; les charpentiers reconstruisent déjà." },
  { place: "ohara", chapter: 397, state: "destroyed", title: "Rayée de la carte par un Buster Call", about: "La Marine anéantit l'île des savants : l'Arbre de la connaissance brûle avec ses livres." },
  { place: "enies", chapter: 430, state: "destroyed", title: "Détruite par un Buster Call", about: "Dix navires de guerre de la Marine réduisent l'île judiciaire en cendres." },
  { place: "thriller", chapter: 483, state: "ravaged", title: "Dévasté par le combat", about: "Le navire-île sort en ruine de la bataille ; les ombres volées retournent à leurs propriétaires." },
  { place: "impeldown", chapter: 549, state: "changed", title: "Évasion massive", about: "La grande prison connaît la pire évasion de son histoire." },
  { place: "marineford", chapter: 580, state: "ravaged", title: "Ravagé par la guerre au sommet", about: "La bataille laisse la forteresse de la Marine en ruine." },
  { place: "sabaody", chapter: 598, state: "changed", title: "Zone de non-droit", about: "Depuis le départ du quartier général de la Marine, l'archipel est livré aux hors-la-loi." },
  { place: "amazonlily", chapter: 1059, state: "ravaged", title: "Attaquée par la Marine", about: "Privée de la protection de son impératrice, l'île est attaquée par des pirates puis par la Marine." },

  // --- Nouveau Monde ---
  { place: "punkhazard", chapter: 697, state: "ravaged", title: "Laboratoire détruit", about: "Le laboratoire s'effondre et le gaz mortel se dissipe ; les enfants retenus sur l'île sont libérés." },
  { place: "dressrosa", chapter: 791, state: "ravaged", title: "Libérée, en ruine", about: "La bataille a éventré la capitale, mais le royaume retrouve sa liberté et sa mémoire." },
  { place: "zou", chapter: 806, state: "ravaged", title: "Dévastée par une attaque", about: "Peu avant l'arrivée de l'équipage, la ville des Minks a été ravagée par un gaz empoisonné." },
  { place: "wholecake", chapter: 873, state: "ravaged", title: "Le château s'effondre", about: "Le château de l'Empereur s'écroule en pleine cérémonie." },
  { place: "onigashima", chapter: 1050, state: "ravaged", title: "Arrachée à la mer", about: "L'île, soulevée dans les airs pendant la bataille, finit sa course aux portes de la capitale ; son château est en ruine." },
  { place: "wano", chapter: 1051, state: "changed", title: "Libéré", about: "Après vingt ans de joug, le pays retrouve un shogun et ses frontières s'entrouvrent." },
  { place: "hachinosu", chapter: 1088, state: "ravaged", title: "Prise d'assaut par la Marine", about: "Un vice-amiral de légende attaque l'île des pirates pour libérer un prisonnier : la ville est dévastée." },
  { place: "egghead", chapter: 1125, state: "destroyed", title: "Frappée par un Buster Call", about: "Encerclée par une flotte de la Marine, l'île du futur est bombardée et dévastée." },
];
