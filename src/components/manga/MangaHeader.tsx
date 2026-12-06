import { ChevronRight, Compass, PenLine } from "lucide-react";
import Link from "next/link";
import { Button, Card, Pill } from "@/components/ui";
import type { Manga } from "@/lib/types";
import { FavoriteButton } from "./FavoriteButton";
import { MangaCover } from "./MangaCover";

type MangaHeaderProps = {
  manga: Manga;
  firstChapter?: number;
  lastChapter?: number;
  /** Lien vers la carte interactive, pour les mangas qui en ont une. */
  mapHref?: string;
};

/** Carte d'en-tête de la fiche : couverture, titre, auteur, statut, synopsis, accès rapides. */
export function MangaHeader({ manga, firstChapter, lastChapter, mapHref }: MangaHeaderProps) {
  const chapterHref = (n: number) => `/manga/${manga.slug}/${n}`;

  return (
    <Card
      as="section"
      variant="block"
      aria-labelledby="manga-title"
      className="grid gap-6 p-5 sm:grid-cols-[200px_1fr] sm:gap-8 sm:p-8 lg:grid-cols-[240px_1fr]"
    >
      <div className="relative mx-auto aspect-[2/3] w-3/5 overflow-hidden rounded-cover border border-border shadow-2xl sm:w-full">
        <MangaCover
          title={manga.title}
          src={manga.coverUrl || undefined}
          alt={`Couverture de ${manga.title}`}
          sizes="(min-width: 1024px) 240px, (min-width: 640px) 200px, 60vw"
          priority
        />
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        <nav aria-label="Fil d'Ariane">
          <ol className="flex items-center gap-1.5 text-xs text-text-muted">
            <li>
              <Link href="/" className="transition-colors duration-300 hover:text-text-primary">
                Accueil
              </Link>
            </li>
            <li aria-hidden>
              <ChevronRight className="size-3" />
            </li>
            <li>Mangas</li>
          </ol>
        </nav>

        <div className="flex items-start justify-between gap-4">
          <h1
            id="manga-title"
            className="text-3xl font-black leading-tight tracking-hero text-text-primary sm:text-4xl lg:text-5xl"
          >
            {manga.title}
          </h1>
          <FavoriteButton slug={manga.slug} title={manga.title} />
        </div>

        <div className="flex flex-wrap gap-2">
          <Pill icon={<PenLine />}>
            <span className="sr-only">Auteur : </span>
            {manga.author}
          </Pill>
          {manga.status === "ongoing" ? (
            <Pill variant="accent">En cours</Pill>
          ) : (
            <Pill>Terminé</Pill>
          )}
        </div>

        <p className="max-w-3xl leading-relaxed text-text-description">{manga.synopsis}</p>

        {((firstChapter !== undefined && lastChapter !== undefined) || mapHref) && (
          <div className="mt-auto flex flex-wrap gap-3">
            {firstChapter !== undefined && lastChapter !== undefined && (
              <>
                <Button href={chapterHref(firstChapter)} variant="dark">
                  Premier chapitre
                </Button>
                <Button href={chapterHref(lastChapter)} variant="gradient-red">
                  Dernier chapitre
                </Button>
              </>
            )}
            {mapHref && (
              <Button href={mapHref} variant="glass" leftIcon={<Compass className="size-4" />}>
                Carte de l&apos;équipage
              </Button>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
