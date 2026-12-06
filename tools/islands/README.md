# Îles de la carte de l'équipage

Chaque île de la carte est un petit diorama low-poly modelé par un script Blender : `models/<id>.py`
(`<id>` = identifiant du lieu dans `src/data/crew-map/places.ts`). Un lieu sans modèle garde le décor
générique de son type (`src/components/crew-map/islands.ts`).

## Construire

Blender 4.2 ou plus récent, en ligne de commande :

```sh
blender -b -P tools/islands/build.py -- foosha drum      # publie ces îles
blender -b -P tools/islands/build.py -- all              # publie toutes les îles
blender -b -P tools/islands/build.py -- foosha --dry     # aperçu seul (tools/islands/preview/foosha.png)
blender -b -P tools/islands/build.py -- foosha --dry --top --back --side   # autres points de vue
```

Publier écrit `public/models/islands/<id>.glb` (compressé Draco, couleurs par sommet, ni normales ni textures),
`tools/islands/meta/<id>.json` (rayon, hauteur, contour de la rive) et refait `src/data/crew-map/island-models.ts`,
la table que lit la carte. Les aperçus ne sont pas versionnés.

## Écrire une île

```python
"""Nom du lieu : ce qu'on y voit."""
from motifs import house, tree

def build(k):
    k.ground(6.5, 1.4, "grass", cliff="rockWarm", coves=[(0.9, 0.6)])   # d'abord le sol
    house(k, 1.0, -2.0, roof="roofRed")
    k.scatter(12, 2.0, 6.0, 1.0, lambda x, y, i: tree(k, x, y))
```

Repère : celui de Blender. x vers la droite, y vers le fond, z vers le haut. **Le lecteur regarde depuis -y**,
d'un peu plus haut : ce qui compte se place devant (y négatif) ou assez haut pour dépasser. Unités : une île fait
6 à 7,5 de rayon, une maison environ 1,2 de large. Sur la carte, chaque île est ramenée à la place disponible :
seules les proportions comptent.

### L'atelier `k` (`lib.py`)

- Pièces : `k.box(w, d, h, color)`, `k.cyl(r_haut, r_bas, h, color, seg=8)`, `k.cone(r, h, color, seg=6)`,
  `k.lathe([(rayon, z), …], color, seg)`, `k.massif(profil, color, rough=…)` (roche cabossée : montagnes, mesas),
  `k.prism(points, h, color)`, `k.gable`, `k.hip`, `k.ball`, `k.dome`, `k.blob` (boule bosselée : feuillage, rocher,
  nuage), `k.tube(chemin, rayons, color)`, `k.torus`, `k.loft(sections, color)` (peau entre des sections : coques,
  corps), `k.add(Piece(sommets, faces), color)` pour tout le reste. Aides : `arc`, `ellipse`, `mix`.
- Placement, commun à toutes : `x, y, z, rx, ry, rz, s` (un nombre ou un triplet). L'origine d'une pièce est au centre
  de sa base. Hors repère local, la pièce est posée sur le relief (`ground=False` pour une altitude absolue ; c'est
  le défaut de `k.tube`).
- `with k.at(x, y, z=0, rz=0, s=1):` ouvre un repère local posé sur le relief : dedans, les coordonnées sont
  relatives, z = 0 est le sol à cet endroit, et les repères s'emboîtent. C'est la façon d'écrire un bâtiment.
- Couleurs : un nom de `PALETTE` ou `"#rrggbb"`. Chaque pièce est assombrie en bas et éclaircie en haut
  (`shade=(0.78, 1.08)`). `top="…"` : dégradé vers une seconde teinte ; `cap=("snow", 0.8)` : teinte franche au-dessus
  de 80 % de la hauteur.
- Matières : `bucket="lit"` (défaut), `"glow"` (non éclairée : fenêtres, lave, lanternes — avec parcimonie),
  `"glass"` (translucide : bulles, dômes).
- Sol : `k.ground(r, h, top, shore=…, cliff=…, coves=[(angle, demi-ouverture)], hills=[(x, y, hauteur, rayon)],
  patch=…, amp=…, east={…})`. Sans `cliff`, une grève ; avec, une falaise, sauf dans les criques. Les angles se
  comptent depuis le lecteur : 0 devant, π/2 à droite. `k.point(angle, part)` donne un point de la rive,
  `k.height(x, y)` l'altitude, `k.inside(x, y)` dit si l'on est sur le plateau.
  Décor sans terre (navire, île sur les nuages) : `k.footprint(r)` à la place de `k.ground`.
- Semis : `k.scatter(n, r_min, r_max, écart, lambda x, y, i: …)` évite les zones réservées par `k.reserve(x, y, r)`.

### Les motifs (`motifs.py`)

`tree`, `bush`, `pine`, `palm`, `rock`, `crag`, `flowers`, `patch` (plaque au sol : place, champ, mare), `path`,
`fence`, `house`, `hall`, `tower`, `lighthouse`, `windmill`, `rampart`, `pagoda`, `flag`, `well`, `crates`, `dock`,
`boat`, `cloud`. Un motif propre à une île s'écrit dans le fichier de l'île.

### Règles

- **Chaque pièce est un volume fermé.** La carte n'affiche que les faces avant : une feuille plate serait invisible
  d'un côté. L'aperçu fait de même, un trou s'y voit donc.
- Une île se reconnaît de loin à **un** repère démesuré (le moulin de Foosha, les pics de Drum), entouré de deux ou
  trois éléments secondaires et de végétation. Mieux vaut peu de formes, grandes et lisibles.
- Rien que le lecteur n'ait vu à sa première visite : des paysages et des bâtiments, aucun personnage, aucun texte,
  aucun emblème d'équipage.
- Budget : 3 000 à 9 000 triangles par île.
