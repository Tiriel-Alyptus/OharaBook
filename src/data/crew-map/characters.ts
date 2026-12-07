import type { GroupId, MapCharacter, Timeline } from "./types";

type Text = string | Timeline<string>;

interface Raw {
  id: string;
  name: Text;
  role: Text;
  bio: Text;
  group: GroupId;
  /** Changements d'affiliation. */
  to?: Timeline<GroupId>;
  first: number;
  place?: string;
  w: 1 | 2 | 3;
}

const text = (value: Text, first: number): Timeline<string> =>
  typeof value === "string" ? [[first, value]] : value;

/**
 * Personnages rencontrés. `first` = chapitre où le lecteur fait leur connaissance (One Piece Wiki),
 * repoussé quand la première apparition n'est qu'un clin d'œil sans nom. Les textes sont écrits
 * pour ne rien dévoiler de la suite : ce qui se révèle plus tard est ajouté à une date ultérieure.
 */
const RAW: readonly Raw[] = [
  // --- L'équipage ---
  { id: "luffy", name: "Monkey D. Luffy", role: "Capitaine", bio: "Rêve de devenir le Roi des pirates. Un fruit du démon a rendu son corps élastique.", group: "crew", first: 1, place: "foosha", w: 3 },
  { id: "zoro", name: "Roronoa Zoro", role: [[3, "Chasseur de primes"], [5, "Sabreur"]], bio: [[3, "Chasseur de primes redouté, retenu prisonnier à la base de la Marine."], [5, "Premier compagnon de Luffy : il rêve de devenir le meilleur sabreur du monde."]], group: "civil", to: [[5, "crew"]], first: 3, place: "shells", w: 3 },
  { id: "nami", name: "Nami", role: [[8, "Voleuse"], [21, "Navigatrice"]], bio: [[8, "Voleuse de pirates, experte en navigation."], [21, "Navigatrice de l'équipage : elle rêve de dessiner la carte du monde entier."]], group: "civil", to: [[21, "crew"]], first: 8, place: "orange", w: 3 },
  { id: "usopp", name: "Usopp", role: [[23, "Menteur du village"], [41, "Tireur d'élite"]], bio: [[23, "Fils d'un pirate, grand conteur d'histoires et chef d'une bande de gamins."], [41, "Sniper de l'équipage : il veut devenir un brave guerrier des mers."]], group: "civil", to: [[41, "crew"]], first: 23, place: "syrup", w: 3 },
  { id: "sanji", name: "Sanji", role: [[43, "Cuisinier du Baratie"], [68, "Cuisinier"]], bio: [[43, "Cuisinier chevaleresque, redoutable à coups de pied."], [68, "Cuisinier de l'équipage : il rêve de trouver le All Blue."]], group: "civil", to: [[68, "crew"]], first: 43, place: "baratie", w: 3 },
  { id: "chopper", name: "Tony Tony Chopper", role: [[134, "Renne étrange"], [153, "Médecin"]], bio: [[134, "Renne ayant mangé un fruit du démon, rejeté par tous."], [153, "Médecin de l'équipage : il veut soigner toutes les maladies."]], group: "civil", to: [[153, "crew"]], first: 134, place: "drum", w: 3 },
  { id: "robin", name: [[114, "Miss All Sunday"], [155, "Nico Robin"]], role: [[114, "Agente de Baroque Works"], [217, "Archéologue"]], bio: [[114, "Associée énigmatique du patron de Baroque Works."], [217, "Rejoint l'équipage après la bataille d'Alabasta."], [398, "Dernière survivante d'Ohara, elle veut percer le secret du siècle oublié."]], group: "baroque", to: [[217, "crew"]], first: 114, place: "whisky", w: 3 },
  { id: "franky", name: "Franky", role: [[329, "Charpentier de marine"]], bio: [[329, "Charpentier excentrique, chef de la Franky Family."], [439, "Charpentier cyborg de l'équipage."]], group: "civil", to: [[439, "crew"]], first: 329, place: "water7", w: 3 },
  { id: "brook", name: "Brook", role: [[442, "Squelette musicien"], [489, "Musicien"]], bio: [[442, "Squelette vivant, rescapé d'un équipage disparu, en quête de son ombre."], [489, "Musicien de l'équipage."]], group: "pirate", to: [[489, "crew"]], first: 442, place: "thriller", w: 3 },
  { id: "jinbe", name: "Jinbe", role: [[528, "Chevalier de la mer"], [976, "Timonier"]], bio: [[528, "Homme-poisson requin-baleine, puissant Grand Corsaire."], [976, "Rejoint l'équipage à Wano, comme timonier."]], group: "pirate", to: [[976, "crew"]], first: 528, place: "impeldown", w: 3 },

  // --- East Blue ---
  { id: "shanks", name: "Shanks le Roux", role: "Capitaine des Pirates Roux", bio: "Capitaine pirate au grand cœur, qui confie son chapeau de paille à Luffy.", group: "pirate", first: 1, place: "foosha", w: 2 },
  { id: "makino", name: "Makino", role: "Tenancière du bar", bio: "Gérante du bar du village, elle veille sur Luffy.", group: "civil", first: 1, place: "foosha", w: 1 },
  { id: "alvida", name: "Alvida", role: "Capitaine pirate", bio: "Capitaine pirate à la massue, persuadée d'être la plus belle de la mer.", group: "pirate", first: 2, place: "foosha", w: 1 },
  { id: "koby", name: "Koby", role: [[2, "Mousse"], [7, "Apprenti marine"]], bio: [[2, "Garçon timide, mousse malgré lui, qui rêve de rejoindre la Marine."], [7, "Décide de rejoindre la Marine."]], group: "civil", to: [[7, "marine"]], first: 2, place: "foosha", w: 1 },
  { id: "helmeppo", name: "Helmeppo", role: "Fils du capitaine", bio: "Fils gâté du capitaine de la base, qui règne par la peur.", group: "marine", first: 3, place: "shells", w: 1 },
  { id: "morgan", name: "Morgan Main-de-hache", role: "Capitaine de la Marine", bio: "Tyran de Shells Town, dont la main droite est une hache.", group: "marine", first: 4, place: "shells", w: 1 },
  { id: "buggy", name: "Buggy le Clown", role: "Capitaine pirate", bio: "Pirate au nez rouge qui peut séparer son corps en morceaux.", group: "pirate", first: 9, place: "orange", w: 2 },
  { id: "kaya", name: "Kaya", role: "Jeune héritière", bio: "Jeune fille fragile qui vit dans la grande demeure du village.", group: "civil", first: 23, place: "syrup", w: 1 },
  { id: "kuro", name: "Kuro", role: "Capitaine Kuro", bio: "Ancien pirate qui se cachait sous l'apparence d'un majordome.", group: "pirate", first: 30, place: "syrup", w: 1 },
  { id: "zeff", name: "Zeff", role: "Chef du Baratie", bio: "Propriétaire du Baratie, cuisinier à la jambe de bois et au caractère trempé.", group: "civil", first: 43, place: "baratie", w: 2 },
  { id: "krieg", name: "Don Krieg", role: "Capitaine pirate", bio: "Chef d'une flotte pirate affamée, qui convoite le navire du Baratie.", group: "pirate", first: 45, place: "baratie", w: 1 },
  { id: "mihawk", name: "Dracule Mihawk", role: "Sabreur", bio: "Le plus grand sabreur du monde, aussi redouté que silencieux.", group: "pirate", first: 49, place: "baratie", w: 2 },
  { id: "arlong", name: "Arlong", role: "Capitaine homme-poisson", bio: "Homme-poisson tyran qui règne sur le village en prélevant un lourd tribut.", group: "pirate", first: 69, place: "cocoyasi", w: 2 },
  { id: "nojiko", name: "Nojiko", role: "Sœur de Nami", bio: "Habitante du village et grande sœur de Nami.", group: "civil", first: 70, place: "cocoyasi", w: 1 },
  { id: "bellemere", name: "Bell-mère", role: "Ancienne marine", bio: "Mère adoptive de Nami et Nojiko, disparue des années plus tôt.", group: "civil", first: 77, place: "cocoyasi", w: 1 },
  { id: "hatchan", name: "Hatchan", role: "Homme-poisson pieuvre", bio: "Lieutenant d'Arlong aux six bras.", group: "pirate", first: 69, place: "cocoyasi", w: 1 },
  { id: "smoker", name: "Smoker", role: "Capitaine de la Marine", bio: "Officier de la Marine qui peut se transformer en fumée.", group: "marine", first: 97, place: "loguetown", w: 2 },
  { id: "tashigi", name: "Tashigi", role: "Sergent de la Marine", bio: "Épéiste de la Marine, passionnée de sabres rares.", group: "marine", first: 96, place: "loguetown", w: 1 },
  { id: "dragon", name: "Monkey D. Dragon", role: "Révolutionnaire", bio: [[100, "Homme le plus recherché du monde, qui surgit pour sauver Luffy."], [432, "Père de Luffy."]], group: "revolution", first: 100, place: "loguetown", w: 2 },

  // --- Alabasta ---
  { id: "vivi", name: [[103, "Miss Wednesday"], [114, "Vivi"]], role: [[103, "Agente de Baroque Works"], [114, "Princesse d'Alabasta"]], bio: [[103, "Jeune femme mystérieuse qui voyage sous un nom d'emprunt."], [114, "Princesse du royaume d'Alabasta, résolue à sauver son pays."]], group: "baroque", to: [[114, "civil"]], first: 103, place: "reverse", w: 2 },
  { id: "laboon", name: "Laboon", role: "Baleine géante", bio: "Baleine gigantesque qui se cogne depuis des années contre la Red Line.", group: "civil", first: 102, place: "reverse", w: 1 },
  { id: "crocus", name: "Crocus", role: "Gardien du phare", bio: "Gardien du phare du Cap Jumeau, médecin et ami de Laboon.", group: "civil", first: 102, place: "reverse", w: 1 },
  { id: "mr3", name: [[117, "Mr. 3"], [527, "Galdino"]], role: "Agent de Baroque Works", bio: "Agent de Baroque Works qui modèle la cire à volonté.", group: "baroque", first: 117, place: "littlegarden", w: 1 },
  { id: "dorry", name: "Dorry", role: "Géant guerrier", bio: "Géant d'Elbaf qui se bat depuis un siècle dans un duel sans fin.", group: "civil", first: 116, place: "littlegarden", w: 1 },
  { id: "brogy", name: "Brogy", role: "Géant guerrier", bio: "Géant d'Elbaf, rival et ami de toujours de Dorry.", group: "civil", first: 115, place: "littlegarden", w: 1 },
  { id: "bonclay", name: "Mr. 2 Bon Clay", role: "Agent de Baroque Works", bio: "Agent de Baroque Works qui copie le visage de n'importe qui.", group: "baroque", first: 129, place: "littlegarden", w: 2 },
  { id: "wapol", name: "Wapol", role: "Roi de Drum", bio: "Souverain cruel et égoïste qui a fui son royaume.", group: "civil", first: 131, place: "drum", w: 1 },
  { id: "dalton", name: "Dalton", role: "Garde du royaume", bio: "Dernier garde fidèle du peuple de Drum.", group: "civil", first: 132, place: "drum", w: 1 },
  { id: "kureha", name: "Dr Kureha", role: "Médecin", bio: "Vieille médecin redoutée de Drum, aussi excentrique que géniale.", group: "civil", first: 134, place: "drum", w: 2 },
  { id: "hiriluk", name: "Dr Hiriluk", role: "Médecin pirate", bio: "Médecin excentrique d'autrefois, mentor de Chopper.", group: "civil", first: 141, place: "drum", w: 1 },
  { id: "cobra", name: "Nefertari Cobra", role: "Roi d'Alabasta", bio: "Souverain d'Alabasta, aimé de son peuple.", group: "civil", first: 142, place: "alabasta", w: 2 },
  { id: "ace", name: "Portgas D. Ace", role: [[154, "Pirate"], [234, "Commandant de Barbe Blanche"]], bio: [[154, "Pirate au chapeau orange, sur la piste de Luffy."], [159, "Frère juré de Luffy."], [234, "Commandant de l'équipage de Barbe Blanche."]], group: "pirate", first: 154, place: "alabasta", w: 2 },
  { id: "crocodile", name: "Crocodile", role: [[154, "Grand Corsaire"], [166, "Chef de Baroque Works"]], bio: [[154, "Pirate au pouvoir du sable, vénéré comme un héros à Alabasta."], [166, "Fondateur de Baroque Works, il convoite le royaume d'Alabasta."]], group: "pirate", to: [[166, "baroque"]], first: 154, place: "alabasta", w: 2 },
  { id: "zala", name: "Miss Doublefinger", role: "Agente de Baroque Works", bio: "Partenaire de Mr. 1, elle peut hérisser son corps de piques.", group: "baroque", first: 155, place: "alabasta", w: 1 },
  { id: "pell", name: "Pell", role: "Capitaine de la garde royale", bio: "Fidèle gardien d'Alabasta qui peut se transformer en faucon.", group: "civil", first: 155, place: "alabasta", w: 1 },
  { id: "daz", name: "Mr. 1", role: "Agent de Baroque Works", bio: "Tueur au corps d'acier, redoutable et méthodique.", group: "baroque", first: 160, place: "alabasta", w: 1 },
  { id: "koza", name: "Kohza", role: "Chef des rebelles", bio: "Chef de la rébellion qui déchire le royaume, ami d'enfance de Vivi.", group: "civil", first: 163, place: "alabasta", w: 1 },

  // --- Jaya et Skypiea ---
  { id: "bellamy", name: "Bellamy", role: "Pirate", bio: "Pirate arrogant qui se moque de ceux qui rêvent.", group: "pirate", first: 222, place: "jaya", w: 1 },
  { id: "blackbeard", name: "Barbe Noire", role: "Pirate", bio: "Pirate au rire tonitruant, croisé à Mock Town.", group: "pirate", first: 223, place: "jaya", w: 2 },
  { id: "cricket", name: "Mont Blanc Cricket", role: "Chasseur de trésors", bio: "Vieux chasseur de trésors que tout le monde moque.", group: "civil", first: 227, place: "jaya", w: 1 },
  { id: "wyper", name: "Wyper", role: "Guerrier shandia", bio: "Guerrier shandia qui défend la terre de ses ancêtres.", group: "civil", first: 237, place: "skypiea", w: 1 },
  { id: "ganfall", name: "Gan Fall", role: "Ancien dieu", bio: "Ancien souverain de l'île du ciel, qui protège ses habitants.", group: "civil", first: 237, place: "skypiea", w: 1 },
  { id: "conis", name: "Conis", role: "Habitante d'Angel Beach", bio: "Jeune habitante qui accueille les voyageurs sans arrière-pensée.", group: "civil", first: 239, place: "skypiea", w: 1 },
  { id: "enel", name: "Eneru", role: "Dieu de Skypiea", bio: "Prêtre-dieu qui règne sur Skypiea grâce au pouvoir de la foudre.", group: "civil", first: 254, place: "skypiea", w: 2 },

  // --- Water Seven et Enies Lobby ---
  { id: "aokiji", name: "Aokiji", role: [[303, "Amiral de la Marine"], [650, "Ancien amiral"]], bio: [[303, "Amiral de la Marine au pouvoir glacial, croisé par hasard."], [650, "A quitté la Marine après un duel perdu pour le poste d'amiral en chef."]], group: "marine", to: [[650, "civil"], [925, "pirate"]], first: 303, place: "longring", w: 2 },
  { id: "iceburg", name: "Iceburg", role: "Maire de Water Seven", bio: "Maire de la ville et président de la Galley-La Company.", group: "civil", first: 323, place: "water7", w: 1 },
  { id: "lucci", name: "Rob Lucci", role: [[323, "Charpentier de la Galley-La"], [346, "Agent du CP9"]], bio: [[323, "Charpentier discret, toujours accompagné de son pigeon."], [346, "Agent du CP9, le bras armé secret du Gouvernement mondial."]], group: "civil", to: [[346, "government"]], first: 323, place: "water7", w: 2 },
  { id: "kaku", name: "Kaku", role: [[323, "Charpentier de la Galley-La"], [346, "Agent du CP9"]], bio: [[323, "Charpentier au long nez, respecté pour son habileté."], [346, "Agent du CP9, le bras armé secret du Gouvernement mondial."]], group: "civil", to: [[346, "government"]], first: 323, place: "water7", w: 1 },
  { id: "kalifa", name: "Kalifa", role: [[323, "Secrétaire du maire"], [346, "Agente du CP9"]], bio: [[323, "Secrétaire élégante du maire."], [346, "Agente du CP9, le bras armé secret du Gouvernement mondial."]], group: "civil", to: [[346, "government"]], first: 323, place: "water7", w: 1 },
  { id: "blueno", name: "Blueno", role: [[325, "Barman"], [346, "Agent du CP9"]], bio: [[325, "Barman discret d'un bar de la ville."], [346, "Agent du CP9, le bras armé secret du Gouvernement mondial."]], group: "civil", to: [[346, "government"]], first: 325, place: "water7", w: 1 },
  { id: "spandam", name: "Spandam", role: "Chef du CP9", bio: "Chef du CP9, arrogant et cruel.", group: "government", first: 355, place: "water7", w: 1 },
  { id: "saul", name: "Jaguar D. Saul", role: [[392, "Vice-amiral de la Marine"], [397, "Géant déserteur"]], bio: [[392, "Géant échoué sur Ohara, qui se lie d'amitié avec la petite Robin."], [1066, "A survécu à Ohara : il vit à Elbaf, où il veille sur les livres sauvés du feu."]], group: "marine", to: [[397, "civil"]], first: 392, place: "ohara", w: 1 },
  { id: "akainu", name: "Akainu", role: [[397, "Amiral de la Marine"], [650, "Amiral en chef de la Marine"]], bio: "Amiral de la Marine à la justice absolue.", group: "marine", first: 397, place: "marineford", w: 2 },
  { id: "garp", name: "Monkey D. Garp", role: "Vice-amiral de la Marine", bio: "Héros de la Marine, aussi espiègle que redoutable, et grand-père de Luffy.", group: "marine", first: 431, place: "water7", w: 2 },

  // --- Thriller Bark ---
  { id: "perona", name: "Perona", role: "Princesse fantôme", bio: "Jeune femme à l'ombrelle qui contrôle des fantômes.", group: "pirate", first: 442, place: "thriller", w: 1 },
  { id: "absalom", name: "Absalom", role: "Pirate invisible", bio: "Pirate invisible, amateur de mariages grotesques.", group: "pirate", first: 444, place: "thriller", w: 1 },
  { id: "moria", name: "Gecko Moria", role: "Grand Corsaire", bio: "Maître de Thriller Bark, qui vole l'ombre de ses victimes.", group: "pirate", first: 449, place: "thriller", w: 2 },
  { id: "kuma", name: "Bartholomew Kuma", role: "Grand Corsaire", bio: [[472, "Grand Corsaire silencieux, un livre toujours en main."], [603, "A veillé deux ans sur le navire de l'équipage, fidèle à une promesse."]], group: "pirate", to: [[603, "revolution"]], first: 472, place: "thriller", w: 2 },

  // --- Sabaody, Amazon Lily, Impel Down ---
  { id: "camie", name: "Camie", role: "Sirène", bio: "Sirène joyeuse qui guide l'équipage vers l'archipel.", group: "civil", first: 490, place: "sabaody", w: 1 },
  { id: "shakky", name: "Shakky", role: "Tenancière de bar", bio: "Tenancière d'un bar discret de l'archipel, bien informée sur tout le monde.", group: "civil", first: 498, place: "sabaody", w: 1 },
  { id: "rayleigh", name: "Silvers Rayleigh", role: [[500, "Réparateur de coques"], [504, "Roi des Ténèbres"]], bio: [[500, "Vieil homme qui revêt les coques de navires, d'une force hors du commun."], [504, "Ancien second du Roi des pirates, surnommé le Roi des Ténèbres."]], group: "pirate", first: 500, place: "sabaody", w: 2 },
  { id: "kid", name: "Eustass Kid", role: "Capitaine pirate", bio: "Capitaine d'un des équipages les plus dangereux de la nouvelle génération.", group: "pirate", first: 498, place: "sabaody", w: 2 },
  { id: "law", name: "Trafalgar Law", role: "Capitaine pirate", bio: "Capitaine pirate à la prime colossale, au pouvoir de découpe.", group: "pirate", first: 498, place: "sabaody", w: 2 },
  { id: "bonney", name: "Jewelry Bonney", role: "Capitaine pirate", bio: "Jeune capitaine pirate gourmande et rusée.", group: "pirate", first: 498, place: "sabaody", w: 1 },
  { id: "hawkins", name: "Basil Hawkins", role: "Capitaine pirate", bio: "Pirate superstitieux qui lit l'avenir dans les cartes.", group: "pirate", first: 498, place: "sabaody", w: 1 },
  { id: "drake", name: "X Drake", role: "Capitaine pirate", bio: "Capitaine pirate imposant, réputé pour la discipline de son équipage.", group: "pirate", first: 498, place: "sabaody", w: 1 },
  { id: "killer", name: "Killer", role: "Bras droit de Kid", bio: "Combattant masqué, bras droit de Kid, aussi méthodique que mortel.", group: "pirate", first: 498, place: "sabaody", w: 1 },
  { id: "bege", name: "Capone Bege", role: "Capitaine pirate", bio: "Capitaine pirate à la prime colossale, entouré d'une bande de truands.", group: "pirate", first: 498, place: "sabaody", w: 1 },
  { id: "charlos", name: "Saint Charlos", role: "Dragon céleste", bio: "Noble tyrannique que la Marine protège à tout prix.", group: "government", first: 499, place: "sabaody", w: 1 },
  { id: "kizaru", name: "Kizaru", role: "Amiral de la Marine", bio: "Amiral au pouvoir de la lumière, d'une lenteur trompeuse.", group: "marine", first: 504, place: "sabaody", w: 2 },
  { id: "sentomaru", name: "Sentomaru", role: "Garde du corps de Vegapunk", bio: [[512, "Colosse à la hache, qui commande les Pacifista aux côtés de Kizaru."], [1065, "Chargé de la sécurité d'Egghead."]], group: "marine", first: 512, place: "sabaody", w: 1 },
  { id: "hancock", name: "Boa Hancock", role: "Grand Corsaire", bio: "Impératrice de l'île des femmes, d'une beauté qui pétrifie.", group: "pirate", first: 516, place: "amazonlily", w: 2 },
  { id: "hannyabal", name: "Hannyabal", role: "Directeur adjoint", bio: "Directeur adjoint d'Impel Down, ambitieux et cruel.", group: "government", first: 525, place: "impeldown", w: 1 },
  { id: "magellan", name: "Magellan", role: "Directeur d'Impel Down", bio: "Directeur d'Impel Down, au pouvoir du poison.", group: "government", first: 528, place: "impeldown", w: 1 },
  { id: "ivankov", name: "Emporio Ivankov", role: "Reine des Okamas", bio: "Reine des Okamas, maîtresse des hormones.", group: "revolution", first: 537, place: "impeldown", w: 2 },

  // --- Marineford ---
  { id: "whitebeard", name: "Barbe Blanche", role: "Empereur", bio: "Capitaine de l'équipage le plus puissant des mers.", group: "pirate", first: 234, place: "marineford", w: 2 },
  { id: "marco", name: "Marco", role: "Commandant de Barbe Blanche", bio: "Premier commandant de l'équipage de Barbe Blanche.", group: "pirate", first: 234, place: "marineford", w: 1 },
  { id: "sengoku", name: "Sengoku", role: [[234, "Amiral en chef de la Marine"], [650, "Inspecteur général de la Marine"]], bio: "Chef suprême de la Marine, calme et redoutable.", group: "marine", first: 234, place: "marineford", w: 2 },
  { id: "sabo", name: "Sabo", role: [[583, "Frère juré de Luffy"], [737, "Chef d'état-major"]], bio: [[583, "Frère juré de Luffy et d'Ace, que Luffy croit mort depuis l'enfance."], [737, "Chef d'état-major de l'Armée révolutionnaire, bien vivant."]], group: "civil", to: [[737, "revolution"]], first: 583, w: 2 },

  // --- Île des Hommes-Poissons ---
  { id: "hody", name: "Hody Jones", role: "Capitaine pirate", bio: "Capitaine homme-poisson haineux envers les humains.", group: "pirate", first: 608, place: "fishman", w: 2 },
  { id: "fukaboshi", name: "Fukaboshi", role: "Prince", bio: "Prince homme-poisson et fils aîné du roi.", group: "civil", first: 609, place: "fishman", w: 1 },
  { id: "neptune", name: "Roi Neptune", role: "Roi de Ryugu", bio: "Roi du royaume sous-marin, à la voix de tonnerre.", group: "civil", first: 611, place: "fishman", w: 1 },
  { id: "shirahoshi", name: "Shirahoshi", role: "Princesse sirène", bio: "Gigantesque princesse sirène, retenue dans une tour.", group: "civil", first: 612, place: "fishman", w: 2 },

  // --- Punk Hazard et Dressrosa ---
  { id: "kinemon", name: "Kin'emon", role: "Samouraï de Wano", bio: "Samouraï venu du pays de Wano, séparé de son jeune maître.", group: "civil", first: 656, place: "punkhazard", w: 2 },
  { id: "monet", name: "Monet", role: "Assistante de Caesar", bio: "Femme-oiseau mystérieuse, assistante de Caesar.", group: "pirate", first: 657, place: "punkhazard", w: 1 },
  { id: "caesar", name: "Caesar Clown", role: "Scientifique", bio: "Savant excentrique qui manipule les gaz.", group: "pirate", first: 658, place: "punkhazard", w: 2 },
  { id: "vergo", name: "Vergo", role: "Officier de la Marine", bio: "Officier de la Marine impassible, qui maîtrise le haki.", group: "marine", first: 671, place: "punkhazard", w: 1 },
  { id: "momo", name: "Kozuki Momonosuke", role: "Jeune enfant de Wano", bio: "Petit garçon courageux, protégé par Kin'emon.", group: "civil", first: 684, place: "punkhazard", w: 1 },
  { id: "doflamingo", name: "Donquixote Doflamingo", role: "Grand Corsaire", bio: "Pirate au sourire carnassier et au manteau de plumes roses.", group: "pirate", first: 233, place: "dressrosa", w: 2 },
  { id: "issho", name: "Fujitora", role: "Amiral de la Marine", bio: "Amiral aveugle au pouvoir de la gravité.", group: "marine", first: 701, place: "dressrosa", w: 2 },
  { id: "kyros", name: "Kyros", role: "Gladiateur", bio: "Gladiateur manchot, ancien soldat du royaume.", group: "civil", first: 702, place: "dressrosa", w: 1 },
  { id: "rebecca", name: "Rebecca", role: "Gladiatrice", bio: "Jeune gladiatrice du Colisée.", group: "civil", first: 704, place: "dressrosa", w: 1 },
  { id: "cavendish", name: "Cavendish", role: "Capitaine pirate", bio: "Capitaine pirate narcissique, escrimeur redoutable.", group: "pirate", first: 704, place: "dressrosa", w: 1 },
  { id: "bartolomeo", name: "Bartolomeo", role: "Capitaine pirate", bio: "Capitaine pirate au rire fou, fan inconditionnel de Luffy.", group: "pirate", first: 705, place: "dressrosa", w: 1 },
  { id: "hajrudin", name: "Hajrudin", role: [[706, "Mercenaire géant"], [800, "Capitaine des Nouveaux Guerriers Géants"]], bio: [[706, "Géant d'Elbaf, mercenaire, venu se battre au Colisée."], [800, "Capitaine des Nouveaux Guerriers Géants, qui s'est rangé sous la bannière de Luffy."]], group: "pirate", first: 706, place: "dressrosa", w: 1 },

  // --- Zou et Whole Cake Island ---
  { id: "jack", name: "Jack", role: "Équipage de Kaido", bio: "L'un des trois fléaux de Kaido, qui s'attaque aux Minks.", group: "pirate", first: 801, place: "zou", w: 1 },
  { id: "carrot", name: "Carrot", role: "Guerrière mink", bio: "Jeune mink lapine énergique et curieuse.", group: "civil", first: 804, place: "zou", w: 1 },
  { id: "pedro", name: "Pedro", role: "Guerrier mink", bio: "Guerrier mink à la crinière de lion, fidèle protecteur.", group: "civil", first: 805, place: "zou", w: 1 },
  { id: "inuarashi", name: "Inuarashi", role: "Seigneur des chiens mink", bio: "Seigneur des chiens mink, qui règne la nuit sur Zou.", group: "civil", first: 808, place: "zou", w: 1 },
  { id: "nekomamushi", name: "Nekomamushi", role: "Seigneur des chats mink", bio: "Seigneur des chats mink, qui règne le jour sur Zou.", group: "civil", first: 809, place: "zou", w: 1 },
  { id: "raizo", name: "Raizo", role: "Ninja de Wano", bio: "Ninja de Wano, fidèle compagnon de Kin'emon.", group: "civil", first: 817, place: "zou", w: 1 },
  { id: "bigmom", name: "Big Mom", role: "Empereur", bio: "Empereur des mers à l'appétit légendaire.", group: "pirate", first: 651, place: "wholecake", w: 2 },
  { id: "reiju", name: "Vinsmoke Reiju", role: "Princesse du Germa 66", bio: "Fille aînée de Judge et sœur de Sanji.", group: "pirate", first: 826, place: "wholecake", w: 1 },
  { id: "judge", name: "Vinsmoke Judge", role: "Roi du Germa 66", bio: "Roi du Germa 66 et père de Sanji.", group: "pirate", first: 832, place: "wholecake", w: 1 },
  { id: "katakuri", name: "Charlotte Katakuri", role: "Commandant de Big Mom", bio: "Fils de Big Mom, le plus redoutable de ses commandants, au pouvoir du mochi.", group: "pirate", first: 860, place: "wholecake", w: 2 },
  { id: "stussy", name: "Stussy", role: [[861, "Reine du quartier des plaisirs"], [1068, "Agente du CP0"]], bio: [[861, "Figure de la pègre, invitée au goûter de Big Mom."], [1068, "Agente du CP0, envoyée sur Egghead avec Lucci et Kaku."], [1072, "Se retourne contre le CP0 pour protéger Vegapunk."]], group: "civil", to: [[1068, "government"]], first: 861, place: "wholecake", w: 1 },

  // --- Wano et Egghead ---
  { id: "kaido", name: "Kaido", role: "Empereur", bio: "Empereur considéré comme la créature la plus forte du monde.", group: "pirate", first: 795, place: "wano", w: 2 },
  { id: "oden", name: "Kozuki Oden", role: "Seigneur de Wano", bio: "Seigneur de Wano, évoqué à travers les souvenirs de ses fidèles.", group: "civil", first: 920, place: "wano", w: 1 },
  { id: "queen", name: "Queen", role: "Équipage de Kaido", bio: "L'un des trois fléaux de Kaido, au corps imposant.", group: "pirate", first: 925, place: "wano", w: 1 },
  { id: "king", name: "King", role: "Équipage de Kaido", bio: "L'un des trois fléaux de Kaido, en armure noire.", group: "pirate", first: 925, place: "wano", w: 1 },
  { id: "orochi", name: "Kurozumi Orochi", role: "Shogun de Wano", bio: "Shogun cruel qui règne sur le pays de Wano.", group: "civil", first: 927, place: "wano", w: 2 },
  { id: "yamato", name: "Yamato", role: "Enfant de Kaido", bio: "Enfant de Kaido, qui rêve de liberté.", group: "pirate", first: 971, place: "wano", w: 2 },
  { id: "vegapunk", name: "Vegapunk", role: "Savant du Gouvernement mondial", bio: "Plus grand scientifique du monde, dont les inventions ont fait avancer l'humanité.", group: "government", first: 1061, place: "egghead", w: 2 },
  { id: "lilith", name: "Vegapunk Lilith", role: "Satellite de Vegapunk", bio: [[1061, "Savante aux commandes d'un robot géant, qui se présente comme Vegapunk."], [1065, "L'un des six satellites entre lesquels Vegapunk a réparti son esprit : « le Mal »."]], group: "government", first: 1061, place: "egghead", w: 1 },
  { id: "atlas", name: "Vegapunk Atlas", role: "Satellite de Vegapunk", bio: "Satellite de Vegapunk, « la Violence » : une force colossale et un appétit à sa mesure.", group: "government", first: 1063, place: "egghead", w: 1 },
  { id: "shaka", name: "Vegapunk Shaka", role: "Satellite de Vegapunk", bio: "Satellite de Vegapunk, « le Bien » : le plus posé des six, qui veille sur le laboratoire.", group: "government", first: 1065, place: "egghead", w: 1 },
  { id: "edison", name: "Vegapunk Edison", role: "Satellite de Vegapunk", bio: "Satellite de Vegapunk, « la Pensée » : un inventeur dont les idées fusent sans arrêt.", group: "government", first: 1065, place: "egghead", w: 1 },
  { id: "pythagoras", name: "Vegapunk Pythagoras", role: "Satellite de Vegapunk", bio: "Satellite de Vegapunk, « la Sagesse » : il garde les données du laboratoire.", group: "government", first: 1065, place: "egghead", w: 1 },
  { id: "york", name: "Vegapunk York", role: "Satellite de Vegapunk", bio: [[1065, "Satellite de Vegapunk, « le Désir » : elle mange et dort pour tous les autres."], [1078, "A trahi les siens pour rester la seule Vegapunk."]], group: "government", first: 1065, place: "egghead", w: 1 },
  { id: "emet", name: [[1067, "Robot géant antique"], [1112, "Emet"]], role: "Robot géant antique", bio: [[1067, "Robot géant vieux de plusieurs siècles, à l'arrêt, que Vegapunk étudie sans avoir pu le réveiller."], [1112, "S'est réveillé au son des tambours pour protéger Luffy."]], group: "civil", first: 1067, place: "egghead", w: 1 },
  { id: "sbear", name: "S-Bear", role: "Séraphin", bio: "Arme humaine du Gouvernement mondial, aux traits d'un ancien Grand Corsaire redevenu enfant.", group: "government", first: 1070, place: "egghead", w: 1 },
  { id: "sshark", name: "S-Shark", role: "Séraphin", bio: "Arme humaine du Gouvernement mondial, aux traits d'un ancien Grand Corsaire redevenu enfant.", group: "government", first: 1070, place: "egghead", w: 1 },
  { id: "saturn", name: "Saint Jaygarcia Saturn", role: "L'un des cinq Doyens", bio: [[1073, "L'un des cinq Doyens à la tête du Gouvernement mondial, qui fait route vers Egghead en personne."], [1094, "Débarque sur Egghead sous une forme monstrueuse."]], group: "government", first: 1073, place: "egghead", w: 2 },
  { id: "mars", name: "Saint Marcus Mars", role: "L'un des cinq Doyens", bio: "L'un des cinq Doyens à la tête du Gouvernement mondial, appelé en renfort sur Egghead.", group: "government", first: 1110, place: "egghead", w: 1 },
  { id: "warcury", name: "Saint Topman Warcury", role: "L'un des cinq Doyens", bio: "L'un des cinq Doyens à la tête du Gouvernement mondial, appelé en renfort sur Egghead.", group: "government", first: 1110, place: "egghead", w: 1 },
  { id: "nusjuro", name: "Saint Ethanbaron V. Nusjuro", role: "L'un des cinq Doyens", bio: "L'un des cinq Doyens à la tête du Gouvernement mondial, appelé en renfort sur Egghead.", group: "government", first: 1110, place: "egghead", w: 1 },
  { id: "jupeter", name: "Saint Shepherd Ju Peter", role: "L'un des cinq Doyens", bio: "L'un des cinq Doyens à la tête du Gouvernement mondial, appelé en renfort sur Egghead.", group: "government", first: 1110, place: "egghead", w: 1 },

  // --- Elbaf ---
  { id: "road", name: "Road", role: "Navigateur des Nouveaux Guerriers Géants", bio: "Géant de l'équipage de Hajrudin, bricoleur passionné.", group: "pirate", first: 1128, place: "elbaf", w: 1 },
  { id: "gerd", name: "Gerd", role: "Médecin des Nouveaux Guerriers Géants", bio: "Géante médecin de l'équipage de Hajrudin.", group: "pirate", first: 1128, place: "elbaf", w: 1 },
  { id: "goldberg", name: "Goldberg", role: "Cuisinier des Nouveaux Guerriers Géants", bio: "Géant cuisinier de l'équipage de Hajrudin.", group: "pirate", first: 1128, place: "elbaf", w: 1 },
  { id: "stansen", name: "Stansen", role: "Charpentier des Nouveaux Guerriers Géants", bio: "Géant charpentier de l'équipage de Hajrudin.", group: "pirate", first: 1128, place: "elbaf", w: 1 },
  { id: "loki", name: "Loki", role: "Prince d'Elbaf", bio: "Prince maudit d'Elbaf, enchaîné depuis des années pour le meurtre de son père, le roi.", group: "civil", first: 1131, place: "elbaf", w: 2 },
  { id: "jarul", name: "Jarul", role: "Doyen des géants", bio: "Le plus vieux guerrier d'Elbaf, une épée plantée dans le crâne.", group: "civil", first: 1134, place: "elbaf", w: 1 },
  { id: "ange", name: "Ange", role: "Institutrice", bio: "Géante qui fait la classe aux enfants d'Elbaf.", group: "civil", first: 1134, place: "elbaf", w: 1 },
  { id: "colon", name: "Colon", role: "Écolier d'Elbaf", bio: "Jeune géant turbulent, qui rêve de devenir un guerrier.", group: "civil", first: 1134, place: "elbaf", w: 1 },
  { id: "ripley", name: "Ripley", role: "Géante d'Elbaf", bio: "Géante au caractère bien trempé, mère de Colon.", group: "civil", first: 1135, place: "elbaf", w: 1 },
  { id: "shamrock", name: "Figarland Shamrock", role: "Commandant des Chevaliers divins", bio: "Chef des Chevaliers divins de Marie-Joie, venu à Elbaf. Il ressemble trait pour trait à Shanks.", group: "government", first: 1138, place: "elbaf", w: 2 },
  { id: "gunko", name: "Gunko", role: "Chevalier divin", bio: "Membre des Chevaliers divins, qui accompagne Shamrock à Elbaf.", group: "government", first: 1138, place: "elbaf", w: 1 },
  { id: "gaban", name: "Scopper Gaban", role: "Ancien de l'équipage de Roger", bio: "Ancien bras gauche du Roi des pirates, retiré à Elbaf.", group: "pirate", first: 1140, place: "elbaf", w: 2 },
  { id: "sommers", name: "Saint Shepherd Sommers", role: "Chevalier divin", bio: "Chevalier divin envoyé à Elbaf, qui se délecte de la souffrance des autres.", group: "government", first: 1143, place: "elbaf", w: 1 },
  { id: "killingham", name: "Saint Rimoshifu Killingham", role: "Chevalier divin", bio: "Chevalier divin envoyé à Elbaf, qui donne corps aux rêves.", group: "government", first: 1143, place: "elbaf", w: 1 },
  { id: "harald", name: "Harald", role: "Ancien roi d'Elbaf", bio: "Roi d'Elbaf et père de Loki, évoqué à travers les souvenirs des géants.", group: "civil", first: 1147, place: "elbaf", w: 1 },
];

export const CHARACTERS: readonly MapCharacter[] = RAW.map((r) => ({
  id: r.id,
  name: text(r.name, r.first),
  role: text(r.role, r.first),
  bio: text(r.bio, r.first),
  group: r.group,
  groupFrom: r.to ?? [],
  first: r.first,
  place: r.place,
  weight: r.w,
}));
