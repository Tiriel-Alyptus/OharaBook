# OharaBook

Site de lecture en français consacré à une seule série, *Les Cendres d'Ishara* (série originale fictive,
1 124 chapitres, images de remplacement générées). Style sombre et cinématographique.

## Démarrer

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start   # nécessaire pour tester la lecture hors ligne (service worker)
```

## Pages

| Route | Contenu |
|---|---|
| `/` | Hero de la série avec « Reprendre » (chapitre et page quittés), frise des arcs, derniers chapitres. |
| `/chapitres` | Chapitres rangés par arc (`?arc=slug`), progression par arc, recherche (`?q=`), « Lire hors ligne ». |
| `/lire/[n]` | Liseuse (`?page=Y`). |
| `/univers` | Personnages et glossaire, dévoilés selon le chapitre le plus avancé atteint. |
| `/ma-lecture` | Statistiques (chapitres lus, temps, jours d'affilée) et marque-pages avec notes. |

Les anciennes adresses (`/manga/...`, `/explorer`, `/ma-liste`…) redirigent vers les nouvelles (`next.config.ts`).

## Données et stockage local

- `src/data/catalog.json` : la série, ses arcs, personnages et glossaire ; `src/lib/data.ts` génère chapitres, pages et commentaires.
- `scripts/generate-placeholders.mjs` : images (couverture, bannière, arcs, portraits, pages) et icônes de l'application.
- Tout ce qui concerne le lecteur reste dans le navigateur (localStorage) : `progress.ts` (position, chapitres lus, réglages),
  `bookmarks.ts`, `stats.ts`, `offline.ts`.

## Liseuse

- Sens de lecture : vertical, droite à gauche (manga) ou gauche à droite, dans le menu Réglages.
- Tactile : swipe pour tourner la page, double-tap pour agrandir à l'endroit touché, tap au centre pour les barres.
  Les barres se masquent pendant la lecture et reviennent en remontant, au tap ou près des bords à la souris.
- Fin de chapitre : chapitre suivant mis en avant et ouvert seul après 4 s (« Rester sur ce chapitre » pour annuler).
  Le chapitre suivant est préchargé trois pages avant la fin.

## Hors ligne (PWA)

`src/app/manifest.ts` + `public/sw.js`. Le service worker n'est enregistré qu'en production et en contexte
sécurisé (HTTPS ou `localhost`) : depuis une tablette sur le réseau local en `http://192.168…`, le bouton
« Lire hors ligne » n'apparaît pas.

Stack : Next.js 16 (App Router) + TypeScript, Tailwind CSS 4, lucide-react, Inter via `next/font`.

## Design system (phase 1)

| Où | Quoi |
|---|---|
| `src/styles/tokens.css` | **Seul fichier de tokens** : couleurs `--color-*`, rayons, ombres, animations. La palette Tailwind par défaut est retirée (`--color-*: initial`), donc `bg-red-500` n'existe pas : seuls les tokens sont utilisables. |
| `src/app/globals.css` | Base, classes `.skeleton`, `.halo-accent`, `.label-tech`, `prefers-reduced-motion`. |
| `src/config/site.ts` | Nom du site et découpage du logo. Pour renommer, ne modifier que ce fichier. |
| `src/components/ui/` | Composants de base, exportés par `@/components/ui`. |
| `src/components/brand/Logo.tsx` | Logo original (carré rouge + nom). |
| `/styleguide` | Page qui montre chaque composant. |

### Utilitaires générés par les tokens

`bg-bg-primary`, `bg-bg-secondary`, `bg-bg-input`, `bg-accent`, `text-text-primary`, `text-text-secondary`,
`text-text-muted`, `text-text-description`, `border-border`, `border-border-hover`, `border-border-accent`,
`rounded-button`, `rounded-cover`, `rounded-card`, `rounded-block`, `shadow-glow`, `tracking-label`, `tracking-hero`,
`animate-fade-in-zoom`, `animate-pulse-dot`, `animate-spin`.

### Composants

- `Button` : variantes `primary-red`, `white`, `glass`, `outline-red`, `ghost` (+ `dark`, `gradient-red`), tailles `sm|md|lg`, `href` (rend un `Link`), `loading`, `uppercase`, `active`.
- `IconButton` : `label` obligatoire, variantes `glass|dark|account|ghost`, `shape` `round|square`, `active`.
- `Badge` (+ `PulseDot`), `Pill`, `SectionTitle` (barre rouge, `action` « Tout voir »), `Card` (`default|interactive|block` avec halo),
  `ProgressBar`, `Skeleton` / `CoverSkeleton`, `Spinner`, `SearchField`, `Drawer` (portail, Échap, piège du focus), `Dropdown` (listbox clavier).

![Style guide](docs/styleguide/styleguide-desktop.png)
