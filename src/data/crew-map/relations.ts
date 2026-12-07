import type { MapRelation, RelationType, Timeline } from "./types";

/**
 * Liens entre personnages, un par ligne : `a b étape étape…`.
 * Chaque étape est une lettre suivie du chapitre à partir duquel elle s'applique
 * (la dernière étape atteinte par le lecteur fait foi) :
 *   c équipage · a allié · f famille · r rival · e ennemi · n plus de lien
 * Exemple : `luffy robin e114 c217` → ennemis dès le chapitre 114, nakamas dès le 217.
 * Un lien n'apparaît que si les deux personnages sont déjà connus du lecteur.
 * Un lien de circonstance se referme (`n`) quand elle cesse : sans cela, un allié d'un arc le resterait pour toujours.
 */
const RAW = `
# East Blue
luffy zoro a4 c5
luffy nami r8 c21
luffy usopp a24 c41
luffy sanji a44 c68
luffy shanks a1
luffy makino a1
luffy alvida e2
luffy koby a2
alvida koby e2
koby helmeppo a432
koby garp a432
zoro helmeppo e3 n432
helmeppo morgan f3
luffy morgan e4
luffy buggy e9 a527 n598
shanks buggy r19
buggy alvida a98
buggy mr3 a528
buggy crocodile a1058
buggy mihawk a1058
crocodile mihawk a1058
usopp kaya a26
luffy kuro e30
kaya kuro e30
zeff sanji f56
luffy krieg e45
mihawk krieg e49
zoro mihawk r49 a597
mihawk shanks r52
sanji zoro r50
nami arlong e69
luffy arlong e75
arlong hatchan a69
luffy hatchan e75 a493
hatchan camie a491
nami nojiko f70
nami bellemere f77
nojiko bellemere f77
luffy smoker e97 a680
smoker tashigi a96
zoro tashigi r97
luffy dragon a100 f432
dragon garp f432
luffy garp f431

# Alabasta
luffy vivi r103 a114
vivi cobra f142
vivi koza a163
vivi pell a155
pell cobra a155
vivi crocodile e166
luffy cobra a210
luffy crocodile e166 a540 n598
crocodile robin a154 e203
luffy robin e114 c217
luffy laboon a102
luffy crocus a102
brook laboon a459
luffy mr3 e117 a537 n598
mr3 crocodile a117 e175
bonclay crocodile a129 n216
luffy bonclay e129 a215
daz crocodile a160
zala daz a155
luffy dorry a129
dorry brogy a115
usopp brogy a117
luffy wapol e131
wapol dalton e132
luffy dalton a132
kureha chopper f144
hiriluk chopper f143
hiriluk kureha a143
luffy chopper a140 c153
luffy ace a154 f159
ace whitebeard f234
ace blackbeard e234
blackbeard whitebeard e440
ace akainu e574
whitebeard marco a234
sengoku whitebeard e234

# Jaya et Skypiea
luffy bellamy e222 r706 a770
bellamy doflamingo a303 n770
luffy blackbeard r223 e441
luffy cricket a227
luffy conis a239
wyper enel e237
ganfall enel e237
luffy enel e254
luffy wyper r237 a290
luffy ganfall a255

# Water Seven
luffy aokiji r303 e550 n650
akainu aokiji r650
aokiji blackbeard a925
aokiji garp e1081
luffy iceburg a324
iceburg lucci a323 e346
lucci kaku a323
lucci kalifa a323
lucci blueno a325
luffy kaku a323 e346
luffy kalifa e346
luffy blueno e346
spandam lucci a355
luffy lucci e346
luffy spandam e355
robin spandam e355
luffy franky e329 a388 c439
franky iceburg r329 a358
sengoku akainu a397
sengoku aokiji a398 n650
sengoku garp a431

# Thriller Bark
luffy brook a444 c489
luffy moria e449
brook moria e460
perona moria a442
absalom moria a444
nami absalom e444
usopp perona e461
zoro perona a597
perona mihawk a597
luffy kuma e484 a603
ivankov kuma a560
dragon kuma a1064
bonney kuma f1064

# Sabaody, Amazon Lily, Impel Down, Marineford
luffy camie a490
luffy shakky a498
shakky rayleigh a498
luffy rayleigh a500
luffy kizaru e504
sengoku kizaru a504
luffy kid r498 a978 r1057
kid killer a498
luffy law r498 a668 r1057
luffy bonney r498 a1061
luffy hawkins r498 e913
luffy drake r498 e936 a991
luffy bege r498 e813 a859
luffy charlos e502
luffy hancock e518 a522
luffy hannyabal e525
luffy magellan e528
hannyabal magellan a525
luffy jinbe a540 c976
luffy ivankov a537
ivankov dragon a543
luffy sengoku e234
luffy akainu e550
luffy whitebeard a552
luffy marco a571
garp ace f551
luffy sabo f583
sabo ace f583

# Île des Hommes-Poissons
luffy fukaboshi a609
luffy hody e608
hody neptune e611
hody shirahoshi e612
luffy neptune a611
luffy shirahoshi a612
neptune shirahoshi f612
neptune fukaboshi f611

# Punk Hazard et Dressrosa
luffy kinemon a656
luffy caesar e658
caesar monet a657
law caesar e658
smoker vergo e671
vergo doflamingo a682
caesar doflamingo a682
monet doflamingo a682
kinemon momo a684
luffy momo a684
luffy doflamingo e700
law doflamingo e700
luffy issho r701
luffy kyros a702
luffy rebecca a704
kyros rebecca a704 f742
luffy cavendish r704 a750
luffy bartolomeo a705
sabo dragon a737
sabo issho r750

# Zou et Whole Cake Island
luffy jack e801
luffy carrot a804
luffy pedro a805
luffy inuarashi a808
luffy nekomamushi a809
nekomamushi inuarashi r808 a817
luffy raizo a817
luffy bigmom e651
sanji reiju f826
reiju judge f826
sanji judge f832
luffy judge e832
bigmom katakuri f860
luffy katakuri e860 r900

# Wano et Egghead
luffy kaido e795
bigmom kaido a954
jack kaido a801
oden kaido e920
oden momo f920
oden kinemon a920
oden orochi e920
oden whitebeard a920
kaido queen a925
kaido king a925
queen king a925
luffy orochi e927
kaido orochi a927 e985
kaido yamato f971
luffy yamato a986
luffy vegapunk a1062
vegapunk lilith f1065
vegapunk atlas f1065
vegapunk shaka f1065
vegapunk edison f1065
vegapunk pythagoras f1065
vegapunk york f1065 e1078
luffy lilith e1061 a1065
luffy atlas a1063
luffy shaka a1065
luffy york e1078
vegapunk sentomaru a1065
luffy sentomaru e512 a1065
kizaru sentomaru a512 e1091
lucci stussy a1068 e1072
kaku stussy a1068 e1072
vegapunk stussy a1072
luffy stussy a1072
luffy sbear e1070
luffy sshark e1070
luffy emet a1112
luffy saturn e1094
vegapunk saturn e1094
bonney saturn e1095
kuma saturn e1095
saturn mars a1110
saturn warcury a1110
saturn nusjuro a1110
saturn jupeter a1110
luffy mars e1110
luffy warcury e1110
luffy nusjuro e1110
luffy jupeter e1110

# Elbaf
robin saul a392
luffy saul a1134
luffy hajrudin r706 a800
hajrudin road a1128
hajrudin gerd a1128
hajrudin goldberg a1128
hajrudin stansen a1128
luffy road a1128
luffy gerd a1128
hajrudin loki f1140
loki harald f1147
hajrudin harald f1147
luffy jarul a1134
ange colon a1134
ripley colon f1135
gaban ripley f1140
gaban colon f1140
gaban rayleigh a1140
luffy gaban a1140
shanks shamrock f1140
shamrock gunko a1138
gunko sommers a1143
gunko killingham a1143
luffy gunko e1143
luffy sommers e1143
luffy killingham e1143
`;

const LETTERS: Record<string, RelationType | null> = {
  c: "crew",
  a: "ally",
  f: "family",
  r: "rival",
  e: "enemy",
  n: null,
};

function parse(raw: string): MapRelation[] {
  const list: MapRelation[] = [];
  for (const line of raw.split("\n")) {
    const parts = line.trim().split(/\s+/);
    if (parts.length < 3 || parts[0].startsWith("#")) continue;
    const [a, b, ...rest] = parts;
    const steps: Array<readonly [number, RelationType | null]> = rest.map((s) => {
      const type = LETTERS[s[0]];
      const from = Number(s.slice(1));
      if (type === undefined || !Number.isFinite(from)) throw new Error(`Relation invalide : ${line}`);
      return [from, type] as const;
    });
    list.push({ a, b, steps: steps.sort((x, y) => x[0] - y[0]) as Timeline<RelationType | null> });
  }
  return list;
}

export const RELATIONS: readonly MapRelation[] = parse(RAW);
