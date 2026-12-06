# OharaBook

Site de lecture de mangas en français, style sombre et cinématographique.

## Démarrer

```bash
npm install
npm run dev   # http://localhost:3000 → redirige vers /styleguide en phase 1
```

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
