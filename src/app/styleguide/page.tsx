import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, Download, Heart, Info, Play, User, UserRound } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import {
  Badge,
  Button,
  Card,
  CoverSkeleton,
  IconButton,
  Pill,
  ProgressBar,
  SearchField,
  SectionTitle,
  Spinner,
} from "@/components/ui";
import { DrawerDemo, DropdownDemo } from "./InteractiveDemos";
import { Swatches } from "./Swatches";

export const metadata: Metadata = { title: "Style guide" };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-6">
      <SectionTitle>{title}</SectionTitle>
      {children}
    </section>
  );
}

/** Couverture de remplacement : dégradé tiré des tokens, aucune image protégée. */
function Cover({ title, chapter, date }: { title: string; chapter: number; date: string }) {
  return (
    <div className="group w-40 shrink-0 sm:w-44">
      <div className="relative aspect-[2/3] overflow-hidden rounded-cover border border-border bg-linear-to-br from-accent-deep via-bg-secondary to-bg-primary transition-all duration-300 ease-ui group-hover:scale-[1.03] group-hover:border-accent">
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
      <p className="mt-2 truncate text-sm font-bold transition-colors duration-300 group-hover:text-accent">{title}</p>
      <p className="text-xs text-text-muted">{date}</p>
    </div>
  );
}

export default function StyleguidePage() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-16 px-5 py-8 md:px-10">
      {/* Barre de navigation : logo, recherche, compte */}
      <header className="flex items-center justify-between gap-4">
        <Logo />
        <div className="flex items-center gap-3">
          <SearchField className="hidden w-64 sm:flex" />
          <IconButton label="Mon compte" variant="account" icon={<UserRound />} />
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden rounded-block border border-border bg-linear-to-br from-accent-deep via-bg-secondary to-bg-primary p-8 md:p-14">
        <div className="max-w-2xl space-y-5">
          <Badge>Tendance</Badge>
          <h1 className="text-5xl leading-none font-black tracking-hero uppercase md:text-8xl">Aster</h1>
          <p className="text-lg font-light text-text-secondary italic">Hana Morisaki</p>
          <p className="line-clamp-3 text-text-description">
            Dans une cité suspendue au-dessus des nuages, une apprentie cartographe découvre une carte qui se
            redessine chaque nuit. Pour comprendre ce qu&apos;elle annonce, elle devra traverser des archipels que
            personne n&apos;a jamais tracés.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button variant="white" leftIcon={<Play className="size-4 fill-current" />}>
              Lire Chapitre 128
            </Button>
            <Button variant="glass" leftIcon={<Info className="size-4" />}>
              Plus d&apos;infos
            </Button>
          </div>
        </div>
      </section>

      <Section title="Continuer la lecture">
        <Card variant="interactive" className="flex max-w-xl items-center gap-4 p-4">
          <div className="h-20 w-14 shrink-0 rounded-button bg-linear-to-br from-accent-deep to-bg-primary" />
          <div className="min-w-0 flex-1 space-y-2">
            <p className="truncate font-bold">Les Chroniques d&apos;Aster</p>
            <p className="text-sm text-text-secondary">Chapitre 127 • Page 14</p>
            <ProgressBar label="Progression du chapitre" value={14} max={20} />
            <p className="text-xs text-text-muted">Il y a 8 min</p>
          </div>
        </Card>
      </Section>

      <section className="space-y-6">
        <SectionTitle
          action={{ label: "Tout voir", href: "#" }}
          aside={
            <div className="flex gap-2">
              <IconButton size="sm" label="Précédent" icon={<ChevronLeft />} />
              <IconButton size="sm" label="Suivant" icon={<ChevronRight />} />
            </div>
          }
        >
          Dernières sorties
        </SectionTitle>
        <div className="flex gap-5 overflow-x-auto pb-2">
          <Cover title="Les Chroniques d'Aster" chapter={128} date="Il y a 2 h" />
          <Cover title="Brume sur Kanaé" chapter={42} date="Hier" />
          <Cover title="Le Dernier Forgeron" chapter={7} date="Il y a 3 j" />
          <CoverSkeleton className="w-40 shrink-0 sm:w-44" />
        </div>
      </section>

      <Card variant="block" className="flex flex-col gap-8 p-8 md:flex-row md:items-center md:justify-between md:p-12">
        <div className="space-y-4">
          <p className="text-3xl leading-tight font-black md:text-4xl">
            Tout le catalogue,
            <br />
            un seul endroit.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button variant="primary-red">Explorer</Button>
            <Button variant="outline-red">Genres</Button>
          </div>
        </div>
        <div className="md:text-right">
          <p className="text-6xl font-black tabular-nums md:text-7xl">12 480</p>
          <p className="label-tech mt-1 text-text-muted">Chapitres</p>
        </div>
      </Card>

      <Section title="Fiche manga">
        <div className="flex flex-wrap items-center gap-3">
          <Pill icon={<User />}>Hana Morisaki</Pill>
          <Pill variant="accent">En cours</Pill>
          <IconButton label="Ajouter aux favoris" icon={<Heart />} />
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="dark">Premier chapitre</Button>
          <Button variant="gradient-red">Dernier chapitre</Button>
        </div>
        <ul className="max-w-2xl space-y-2">
          {[
            [128, "Le phare des marées inversées", "3 déc."],
            [127, "Ce que la carte oublie", "26 nov."],
          ].map(([n, title, date]) => (
            <li key={n}>
              <Card variant="interactive" className="flex items-center gap-4 p-4">
                <span className="font-bold text-accent tabular-nums">{n}</span>
                <span className="flex-1 truncate text-sm">{title}</span>
                <span className="text-xs text-text-muted">{date}</span>
                <Download aria-hidden className="size-4 text-text-muted" />
                <ChevronRight aria-hidden className="size-4 text-text-muted" />
              </Card>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Liseuse">
        <DropdownDemo />
        <div className="flex max-w-xl items-center gap-4">
          <Button variant="dark" uppercase size="sm" leftIcon={<ChevronLeft className="size-4" />}>
            Précédent
          </Button>
          <div className="flex-1 space-y-1.5">
            <ProgressBar size="thin" label="Progression de lecture" value={7} max={20} />
            <p className="label-tech text-center text-text-muted">Page 7 / 20</p>
          </div>
          <Button variant="primary-red" uppercase size="sm" rightIcon={<ChevronRight className="size-4" />}>
            Suivant
          </Button>
        </div>
        <DrawerDemo />
        <Spinner />
      </Section>

      <Section title="Couleurs">
        <Swatches />
      </Section>
    </div>
  );
}
