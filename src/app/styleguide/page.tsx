import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Info,
  Maximize,
  Play,
  User,
  UserRound,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import {
  Badge,
  Button,
  Card,
  CoverSkeleton,
  IconButton,
  Pill,
  ProgressBar,
  PulseDot,
  SearchField,
  SectionTitle,
  Skeleton,
  Spinner,
} from "@/components/ui";
import { SITE } from "@/config/site";
import { DrawerDemo, DropdownDemo, FadeInZoomDemo, ReaderToolbarDemo } from "./InteractiveDemos";
import { Swatches } from "./Swatches";

export const metadata: Metadata = { title: "Style guide" };

const sections = [
  ["couleurs", "Couleurs"],
  ["typographie", "Typographie"],
  ["formes", "Rayons et effets"],
  ["boutons", "Boutons"],
  ["icones", "Boutons icône"],
  ["badges", "Badges et pastilles"],
  ["cartes", "Cartes"],
  ["progression", "Progression"],
  ["chargement", "Chargement"],
  ["animations", "Animations"],
  ["recherche", "Recherche"],
  ["dropdown", "Liste déroulante"],
  ["drawer", "Tiroir"],
] as const;

function Section({ id, title, children, note }: { id: string; title: string; children: ReactNode; note?: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-8 space-y-6 animate-fade-in-zoom">
      <SectionTitle id={`${id}-title`}>{title}</SectionTitle>
      {note && <p className="max-w-3xl text-sm text-text-description">{note}</p>}
      {children}
    </section>
  );
}

function Spec({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-2 border-b border-border py-5 last:border-0 md:grid-cols-[200px_1fr] md:items-center">
      <span className="label-tech text-text-muted">{label}</span>
      <div>{children}</div>
    </div>
  );
}

/** Couverture de remplacement : dégradé tiré des tokens, aucune image protégée. */
function CoverPlaceholder({ title, chapter }: { title: string; chapter: number }) {
  return (
    <div className="group w-40 cursor-pointer sm:w-44">
      <div className="relative aspect-[2/3] overflow-hidden rounded-cover border border-border bg-linear-to-br from-accent-deep via-bg-secondary to-bg-primary transition-all duration-300 ease-ui group-hover:scale-[1.03] group-hover:border-accent">
        <span className="absolute inset-0 flex items-center justify-center text-5xl font-black text-border-hover">
          {title[0]}
        </span>
        <Badge variant="dark" className="absolute top-2 left-2">
          Ch. {chapter}
        </Badge>
        <div className="absolute inset-0 bg-overlay opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <div className="absolute inset-x-2 bottom-2 flex translate-y-4 flex-col gap-1.5 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <Button variant="glass" size="sm" uppercase>
            Chapitres
          </Button>
          <Button variant="primary-red" size="sm" uppercase>
            Dernier chap.
          </Button>
        </div>
      </div>
      <p className="mt-2 truncate text-sm font-bold text-text-primary transition-colors duration-300 group-hover:text-accent">
        {title}
      </p>
      <p className="text-xs text-text-muted">Il y a 2 h</p>
    </div>
  );
}

export default function StyleguidePage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-10 md:px-10">
      <header className="mb-12 flex flex-col gap-6 border-b border-border pb-10 md:flex-row md:items-end md:justify-between">
        <div className="space-y-4">
          <Logo />
          <h1 className="text-4xl font-black tracking-hero md:text-5xl">Style guide</h1>
          <p className="max-w-2xl text-text-description">
            Design system de {SITE.name}, phase 1. Toutes les valeurs viennent de{" "}
            <code className="rounded bg-bg-input px-1.5 py-0.5 text-sm text-text-secondary">
              src/styles/tokens.css
            </code>
            . Les tokens marqués <span className="text-accent">+</span> complètent la spécification.
          </p>
        </div>
        <Badge dot>Phase 1 · à valider</Badge>
      </header>

      <div className="grid gap-12 lg:grid-cols-[200px_1fr]">
        <nav aria-label="Sommaire" className="hidden lg:block">
          <ul className="sticky top-8 space-y-1 text-sm font-medium text-text-muted">
            {sections.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="block rounded-md px-2 py-1 transition-colors duration-300 hover:bg-bg-input hover:text-text-primary">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <main className="min-w-0 space-y-20">
          <Section id="couleurs" title="Couleurs">
            <Swatches />
          </Section>

          <Section id="typographie" title="Typographie" note="Inter (next/font) partout, boutons et champs compris.">
            <Card className="px-6">
              <Spec label="Hero · 96/48 px · 900">
                <p className="text-5xl leading-none font-black tracking-hero uppercase md:text-8xl">Aster</p>
              </Spec>
              <Spec label="Section · 24 px · 700">
                <SectionTitle action={{ label: "Tout voir", href: "#typographie" }}>Dernières sorties</SectionTitle>
              </Spec>
              <Spec label="Navigation · 14 px · 500">
                <div className="flex gap-6 text-sm font-medium text-text-secondary">
                  {["Explorer", "Populaire", "Genres", "Ma Liste"].map((l) => (
                    <span key={l} className="cursor-pointer transition-colors duration-300 hover:text-text-primary">{l}</span>
                  ))}
                </div>
              </Spec>
              <Spec label="Label technique">
                <div className="flex flex-wrap gap-6 text-text-secondary">
                  <span className="label-tech">Suivant</span>
                  <span className="label-tech">Page 1 / 20</span>
                  <span className="label-tech">Chapitres</span>
                </div>
              </Spec>
              <Spec label="Auteur (hero)">
                <p className="text-lg font-light text-text-secondary italic">par Hana Morisaki</p>
              </Spec>
              <Spec label="Description (60 %)">
                <p className="line-clamp-3 max-w-2xl text-text-description">
                  Dans une cité suspendue au-dessus des nuages, une apprentie cartographe découvre une carte
                  qui se redessine chaque nuit. Pour comprendre ce qu&apos;elle annonce, elle devra quitter les
                  quais et traverser des archipels que personne n&apos;a jamais tracés. Résumé tronqué à trois
                  lignes avec line-clamp.
                </p>
              </Spec>
              <Spec label="Secondaire / muet">
                <p className="text-text-secondary">Texte secondaire <span className="ml-3 text-sm text-text-muted">Il y a 8 min</span></p>
              </Spec>
            </Card>
          </Section>

          <Section id="formes" title="Rayons et effets">
            <div className="flex flex-wrap items-end gap-6">
              {[
                ["rounded-button", "12 px · boutons, couvertures"],
                ["rounded-card", "16 px · cartes"],
                ["rounded-block", "28 px · grands blocs"],
                ["rounded-full", "pilule · badges, recherche"],
              ].map(([cls, label]) => (
                <div key={cls} className="space-y-2">
                  <div className={`size-24 border border-border-hover bg-bg-secondary ${cls}`} />
                  <p className="text-xs text-text-muted">{label}</p>
                </div>
              ))}
              <div className="space-y-2">
                <div className="flex size-24 items-center justify-center rounded-button bg-accent shadow-glow" />
                <p className="text-xs text-text-muted">lueur rouge</p>
              </div>
            </div>
          </Section>

          <Section id="boutons" title="Boutons" note="Transitions 0,3 s ease. primary-red et gradient-red ont la lueur ; glass est en verre dépoli (blur 12 px).">
            <div className="relative overflow-hidden rounded-block border border-border bg-linear-to-br from-accent-deep via-bg-secondary to-bg-primary p-8">
              <div className="flex flex-wrap gap-3">
                <Button variant="white" leftIcon={<Play className="size-4 fill-current" />}>Lire Chapitre 128</Button>
                <Button variant="glass" leftIcon={<Info className="size-4" />}>Plus d&apos;infos</Button>
              </div>
              <p className="mt-3 text-xs text-text-description">Sur une image : le verre dépoli laisse voir le fond flouté.</p>
            </div>
            <Card className="px-6">
              {(["primary-red", "white", "glass", "outline-red", "ghost", "dark", "gradient-red"] as const).map((v) => (
                <Spec key={v} label={v}>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button variant={v} size="sm">Petit</Button>
                    <Button variant={v}>Moyen</Button>
                    <Button variant={v} size="lg">Grand</Button>
                    <Button variant={v} loading>Chargement</Button>
                    <Button variant={v} disabled>Désactivé</Button>
                  </div>
                </Spec>
              ))}
              <Spec label="Liseuse">
                <div className="flex flex-wrap gap-3">
                  <Button variant="dark" uppercase leftIcon={<ChevronLeft className="size-4" />}>Précédent</Button>
                  <Button variant="primary-red" uppercase rightIcon={<ChevronRight className="size-4" />}>Suivant</Button>
                  <Button variant="dark">Premier chapitre</Button>
                  <Button variant="gradient-red">Dernier chapitre</Button>
                </div>
              </Spec>
            </Card>
          </Section>

          <Section id="icones" title="Boutons icône" note="Ronds ou carrés arrondis. Le libellé est obligatoire (aria-label).">
            <Card className="px-6">
              <Spec label="Rond">
                <div className="flex flex-wrap items-center gap-3">
                  <IconButton label="Précédent" icon={<ChevronLeft />} />
                  <IconButton label="Suivant" icon={<ChevronRight />} />
                  <IconButton label="Ajouter aux favoris" icon={<Heart />} />
                  <IconButton label="Mon compte" variant="account" icon={<UserRound />} />
                </div>
              </Spec>
              <Spec label="Carré (liseuse)">
                <div className="flex flex-wrap items-center gap-3">
                  <IconButton shape="square" variant="dark" label="Télécharger" icon={<Download />} />
                  <IconButton shape="square" variant="dark" label="Plein écran" icon={<Maximize />} />
                  <IconButton shape="square" variant="dark" label="Mode actif" active icon={<BookOpen />} />
                </div>
              </Spec>
              <Spec label="Barre de la liseuse">
                <ReaderToolbarDemo />
              </Spec>
            </Card>
          </Section>

          <Section id="badges" title="Badges et pastilles">
            <Card className="px-6">
              <Spec label="Badge">
                <div className="flex flex-wrap items-center gap-3">
                  <Badge>Tendance</Badge>
                  <Badge dot>Nouveau chapitre</Badge>
                  <Badge variant="dark">Ch. 128</Badge>
                  <Badge variant="solid">Nouveau</Badge>
                  <span className="flex items-center gap-2 text-sm text-text-secondary"><PulseDot /> pulse-dot seul</span>
                </div>
              </Spec>
              <Spec label="Pill">
                <div className="flex flex-wrap items-center gap-3">
                  <Pill icon={<User />}>Hana Morisaki</Pill>
                  <Pill variant="accent">En cours</Pill>
                  <Pill variant="count">128</Pill>
                  <Pill>Aventure</Pill>
                </div>
              </Spec>
            </Card>
          </Section>

          <Section id="cartes" title="Cartes">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Card className="p-5">
                <p className="font-bold">default</p>
                <p className="mt-1 text-sm text-text-muted">#161616, rayon 16 px, bordure 8 %.</p>
              </Card>
              <Card variant="interactive" as="a" href="#cartes" className="block p-5">
                <p className="font-bold">interactive</p>
                <p className="mt-1 text-sm text-text-muted">Survolez : la bordure et le fond s&apos;éclaircissent.</p>
              </Card>
              <Card variant="interactive" className="flex items-center gap-4 p-4">
                <span className="font-bold text-accent tabular-nums">#128</span>
                <span className="flex-1 truncate text-sm">Le phare des marées inversées</span>
                <span className="text-xs text-text-muted">3 déc.</span>
                <Download aria-hidden className="size-4 text-text-muted" />
                <ChevronRight aria-hidden className="size-4 text-text-muted" />
              </Card>
            </div>

            <Card variant="block" className="flex flex-col gap-8 p-8 md:flex-row md:items-center md:justify-between md:p-12">
              <div className="space-y-4">
                <p className="text-3xl leading-tight font-black md:text-4xl">
                  Tout le catalogue,
                  <br />
                  un seul endroit.
                </p>
                <p className="max-w-md text-text-description">Bloc catalogue : variante block, rayon 28 px et halo rouge diffus.</p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Button variant="primary-red">Explorer le catalogue</Button>
                  <Button variant="outline-red">Voir les genres</Button>
                </div>
              </div>
              <div className="text-left md:text-right">
                <p className="text-6xl font-black tabular-nums md:text-7xl">12 480</p>
                <p className="label-tech mt-1 text-text-muted">Chapitres</p>
              </div>
            </Card>

            <div>
              <SectionTitle
                className="mb-5"
                action={{ label: "Tout voir", href: "#cartes" }}
                aside={
                  <div className="flex gap-2">
                    <IconButton size="sm" label="Précédent" icon={<ChevronLeft />} />
                    <IconButton size="sm" label="Suivant" icon={<ChevronRight />} />
                  </div>
                }
              >
                Couverture (aperçu du survol)
              </SectionTitle>
              <div className="flex gap-5 overflow-x-auto pb-2">
                <CoverPlaceholder title="Les Chroniques d'Aster" chapter={128} />
                <CoverPlaceholder title="Brume sur Kanaé" chapter={42} />
                <CoverPlaceholder title="Le Dernier Forgeron" chapter={7} />
              </div>
              <p className="mt-3 text-xs text-text-muted">Aperçu seulement : la carte de couverture finale sera faite en phase 2 avec ces composants.</p>
            </div>
          </Section>

          <Section id="progression" title="Progression">
            <Card variant="interactive" className="flex max-w-xl items-center gap-4 p-4">
              <div className="h-20 w-14 shrink-0 rounded-button bg-linear-to-br from-accent-deep to-bg-primary" />
              <div className="min-w-0 flex-1 space-y-2">
                <p className="truncate font-bold">Les Chroniques d&apos;Aster</p>
                <p className="text-sm text-text-secondary">Chapitre 127 • Page 14</p>
                <ProgressBar label="Progression du chapitre" value={14} max={20} />
                <p className="text-xs text-text-muted">Il y a 8 min</p>
              </div>
            </Card>
            <div className="max-w-md space-y-2">
              <ProgressBar size="thin" label="Progression de lecture" value={7} max={20} />
              <p className="label-tech text-center text-text-muted">Page 7 / 20</p>
            </div>
          </Section>

          <Section id="chargement" title="Chargement" note="skeleton-loading : 1,5 s en boucle. Avec prefers-reduced-motion, le scintillement est coupé.">
            <div className="grid gap-6 md:grid-cols-[repeat(3,10rem)_1fr]">
              <CoverSkeleton />
              <CoverSkeleton />
              <CoverSkeleton />
              <div className="space-y-3">
                <Skeleton shape="card" />
                <div className="flex items-center gap-3">
                  <Skeleton shape="circle" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="w-1/3" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                </div>
                <div className="flex items-center gap-4 pt-2 text-sm text-text-muted">
                  <Spinner /> <Spinner size={32} /> spin
                </div>
              </div>
            </div>
          </Section>

          <Section id="animations" title="Animations">
            <div className="flex flex-wrap items-center gap-10">
              <FadeInZoomDemo />
              <Badge dot>Nouveauté</Badge>
            </div>
          </Section>

          <Section id="recherche" title="Recherche">
            <div className="flex flex-wrap items-center gap-4">
              <SearchField className="w-72" />
              <IconButton label="Mon compte" variant="account" icon={<UserRound />} />
            </div>
          </Section>

          <Section id="dropdown" title="Liste déroulante">
            <DropdownDemo />
          </Section>

          <Section id="drawer" title="Tiroir">
            <DrawerDemo />
          </Section>
        </main>
      </div>
    </div>
  );
}
