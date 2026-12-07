// Fichier écrit par tools/islands/build.py : ne pas le modifier à la main.

/** Gabarit d'une île modelée dans Blender : de quoi poser l'anneau, l'étiquette et l'écume avant que le modèle n'arrive. */
export interface IslandModel {
  radius: number;
  top: number;
  coast: { radius: number; amp: readonly [number, number, number]; phase: readonly [number, number, number] } | null;
  /** Empreinte du fichier, pour que le navigateur ne garde pas une ancienne version. */
  version: string;
}

export const ISLAND_MODELS: Readonly<Record<string, IslandModel>> = {
  alabasta: {"radius": 6.9, "top": 8.54, "coast": {"radius": 6.796, "amp": [0.11, 0.07, 0.045], "phase": [0.6, 1.7, 3.9]}, "version": "48a28883"},
  amazonlily: {"radius": 7.2, "top": 11.17, "coast": {"radius": 7.092, "amp": [0.11, 0.07, 0.045], "phase": [1.1, 0.4, 2.6]}, "version": "28a96742"},
  baratie: {"radius": 5.2, "top": 7.86, "coast": null, "version": "c4b24705"},
  boin: {"radius": 6.8, "top": 10.79, "coast": {"radius": 6.698, "amp": [0.045, 0.03, 0.02], "phase": [1.2, 0.4, 2.6]}, "version": "3722a99e"},
  cocoyasi: {"radius": 7.2, "top": 8.1, "coast": {"radius": 7.092, "amp": [0.08, 0.04, 0.03], "phase": [0.33, 2.74, 0.0]}, "version": "272bf09a"},
  dressrosa: {"radius": 7.2, "top": 10.66, "coast": {"radius": 7.092, "amp": [0.05, 0.04, 0.02], "phase": [0.9, 2.4, 4.0]}, "version": "3415fac6"},
  drum: {"radius": 6.8, "top": 11.55, "coast": {"radius": 6.698, "amp": [0.13, 0.08, 0.05], "phase": [1.3, 0.2, 3.0]}, "version": "9813045e"},
  egghead: {"radius": 6.7, "top": 11.91, "coast": {"radius": 6.599, "amp": [0.11, 0.07, 0.045], "phase": [0.9, 2.6, 4.0]}, "version": "bea4b0cf"},
  elbaf: {"radius": 7.5, "top": 15.09, "coast": {"radius": 7.388, "amp": [0.07, 0.05, 0.04], "phase": [2.2, 0.6, 3.4]}, "version": "2420daf1"},
  enies: {"radius": 6.7, "top": 11.1, "coast": {"radius": 6.599, "amp": [0.02, 0.015, 0.01], "phase": [0.3, 1.2, 2.5]}, "version": "cce389c5"},
  fishman: {"radius": 6.4, "top": 9.41, "coast": {"radius": 6.304, "amp": [0.04, 0.03, 0.02], "phase": [0.6, 2.0, 4.1]}, "version": "d4a63a3e"},
  foosha: {"radius": 6.5, "top": 9.34, "coast": {"radius": 6.402, "amp": [0.11, 0.07, 0.045], "phase": [0.4, 2.1, 4.4]}, "version": "89b036e0"},
  hachinosu: {"radius": 7.3, "top": 10.01, "coast": {"radius": 6.107, "amp": [0.16, 0.11, 0.03], "phase": [-1.5708, -1.5708, -1.5708]}, "version": "9ae1f206"},
  impeldown: {"radius": 6.2, "top": 8.95, "coast": null, "version": "02ec5c2d"},
  jaya: {"radius": 6.9, "top": 8.42, "coast": {"radius": 5.812, "amp": [0.2, 0.2, 0.06], "phase": [-1.5708, -1.5708, -1.5708]}, "version": "c2f53dba"},
  kamabakka: {"radius": 6.5, "top": 10.8, "coast": {"radius": 6.402, "amp": [0.1, 0.16, 0.06], "phase": [-1.5708, 1.5708, 1.5708]}, "version": "abedff1f"},
  karakuri: {"radius": 7.4, "top": 10.77, "coast": {"radius": 7.289, "amp": [0.06, 0.04, 0.03], "phase": [2.2, 0.6, 3.0]}, "version": "fc13a785"},
  kuraigana: {"radius": 7.3, "top": 11.84, "coast": {"radius": 7.191, "amp": [0.07, 0.05, 0.035], "phase": [4.4, 2.2, 4.0]}, "version": "0105cad5"},
  littlegarden: {"radius": 6.8, "top": 10.41, "coast": {"radius": 6.698, "amp": [0.11, 0.07, 0.045], "phase": [2.0, 0.6, 3.4]}, "version": "f4fffe78"},
  loguetown: {"radius": 7.5, "top": 7.46, "coast": {"radius": 7.388, "amp": [0.06, 0.04, 0.03], "phase": [1.2, 0.5, 2.0]}, "version": "6ebd0ce5"},
  longring: {"radius": 6.9, "top": 10.81, "coast": {"radius": 6.796, "amp": [0.08, 0.05, 0.03], "phase": [1.9, 0.7, 3.6]}, "version": "98e083e6"},
  marineford: {"radius": 6.8, "top": 7.77, "coast": {"radius": 5.122, "amp": [0.14, 0.3, 0.03], "phase": [-1.5708, -1.5708, -1.5708]}, "version": "d8dda655"},
  namakura: {"radius": 7.0, "top": 9.6, "coast": {"radius": 6.895, "amp": [0.07, 0.05, 0.03], "phase": [0.9, 2.3, 4.1]}, "version": "ffb93e0e"},
  ohara: {"radius": 7.3, "top": 11.99, "coast": {"radius": 7.191, "amp": [0.07, 0.05, 0.04], "phase": [1.1, 3.6, 0.7]}, "version": "e6103c02"},
  onigashima: {"radius": 7.0, "top": 11.58, "coast": {"radius": 6.895, "amp": [0.06, 0.04, 0.03], "phase": [1.2, 0.4, 2.0]}, "version": "8618863a"},
  orange: {"radius": 6.6, "top": 8.12, "coast": {"radius": 6.501, "amp": [0.11, 0.07, 0.045], "phase": [2.2, 0.6, 5.0]}, "version": "9e946d5b"},
  punkhazard: {"radius": 6.6, "top": 9.12, "coast": {"radius": 6.501, "amp": [0.12, 0.05, 0.03], "phase": [-1.5708, 1.5708, 1.5708]}, "version": "b9824dbb"},
  reverse: {"radius": 6.2, "top": 10.51, "coast": {"radius": 6.107, "amp": [0.1, 0.08, 0.03], "phase": [1.5708, 1.5708, 0.6]}, "version": "0e4e812e"},
  rusukaina: {"radius": 6.6, "top": 11.19, "coast": {"radius": 6.501, "amp": [0.11, 0.07, 0.045], "phase": [2.2, 0.6, 4.0]}, "version": "bbfae7e4"},
  sabaody: {"radius": 7.2, "top": 11.25, "coast": null, "version": "ccf0b1ec"},
  shells: {"radius": 6.8, "top": 10.77, "coast": {"radius": 6.698, "amp": [0.11, 0.07, 0.045], "phase": [0.9, 2.6, 4.0]}, "version": "ed9cfe41"},
  skypiea: {"radius": 6.4, "top": 11.61, "coast": null, "version": "1f4740da"},
  sorbet: {"radius": 7.0, "top": 9.97, "coast": {"radius": 6.895, "amp": [0.08, 0.05, 0.035], "phase": [4.71, 0.6, 2.2]}, "version": "ce4f6a87"},
  syrup: {"radius": 7.5, "top": 7.63, "coast": {"radius": 7.388, "amp": [0.05, 0.08, 0.04], "phase": [1.57, 1.57, 1.0]}, "version": "7317e677"},
  tequilawolf: {"radius": 7.5, "top": 10.04, "coast": null, "version": "cb02e2e6"},
  thriller: {"radius": 6.8, "top": 11.8, "coast": {"radius": 6.698, "amp": [0.035, 0.025, 0.015], "phase": [0.6, 1.9, 4.0]}, "version": "c50b0efe"},
  torino: {"radius": 7.2, "top": 10.8, "coast": {"radius": 7.092, "amp": [0.05, 0.07, 0.045], "phase": [1.3, 3.3, 5.2]}, "version": "6e56e986"},
  wano: {"radius": 7.0, "top": 11.72, "coast": {"radius": 6.895, "amp": [0.05, 0.035, 0.02], "phase": [0.6, 2.2, 4.1]}, "version": "eb01b9d5"},
  water7: {"radius": 6.7, "top": 9.68, "coast": {"radius": 6.599, "amp": [0.03, 0.02, 0.012], "phase": [0.5, 1.7, 3.0]}, "version": "81d934b0"},
  weatheria: {"radius": 6.5, "top": 10.53, "coast": null, "version": "9c1aa8fb"},
  whisky: {"radius": 6.6, "top": 8.9, "coast": {"radius": 6.501, "amp": [0.1, 0.07, 0.04], "phase": [0.9, 1.9, 4.0]}, "version": "479d8684"},
  wholecake: {"radius": 6.8, "top": 8.57, "coast": {"radius": 6.698, "amp": [0.06, 0.04, 0.03], "phase": [0.9, 2.6, 4.0]}, "version": "cd3629e9"},
  zou: {"radius": 6.6, "top": 12.52, "coast": null, "version": "f8953dc4"},
};
