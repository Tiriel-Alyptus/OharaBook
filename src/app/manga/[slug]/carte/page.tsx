import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { CrewMapLoader } from "@/components/crew-map/CrewMapLoader";
import { MAP_MANGA_ID, PORTRAIT_CREDIT, SHIPS, SHIP_LICENSE } from "@/data/crew-map";
import { getChapters, getMangaBySlug, getMangas } from "@/lib/data";
import { mangaHref } from "@/lib/routes";

type Props = { params: Promise<{ slug: string }> };

/** Crédits des modèles 3D des navires (licence CC BY 4.0 : auteur, source, licence et mention des modifications). */
const MODEL_CREDITS = SHIPS.flatMap((ship) => (ship.credit ? [{ id: ship.id, ...ship.credit }] : []));
const LINK = "text-text-secondary underline decoration-border-hover underline-offset-2 transition-colors duration-300 hover:text-text-primary";

const DESCRIPTION =
  "Suis le voyage de l'équipage île après île : les lieux visités, les personnages rencontrés et leurs liens d'amitié ou de rivalité, sans rien dévoiler au-delà de ta lecture.";
/** Version courte pour téléphone : la carte doit rester le plus près possible du haut de l'écran. */
const SHORT_DESCRIPTION = "Les lieux visités, les personnages rencontrés et leurs liens, sans rien dévoiler au-delà de ta lecture.";

export async function generateStaticParams() {
  const mangas = await getMangas();
  return mangas.filter((m) => m.id === MAP_MANGA_ID).map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const manga = await getMangaBySlug((await params).slug);
  if (!manga || manga.id !== MAP_MANGA_ID) return {};
  return { title: `Carte de l'équipage · ${manga.title}`, description: DESCRIPTION };
}

/** Carte interactive : /manga/[slug]/carte. Tout ce qu'elle montre dépend de la progression du lecteur. */
export default async function CrewMapPage({ params }: Props) {
  const { slug } = await params;
  const manga = await getMangaBySlug(slug);
  if (!manga || manga.id !== MAP_MANGA_ID) notFound();

  // Du plus récent au plus ancien (ordre fourni par getChapters).
  const chapters = await getChapters(manga.id);
  const latestChapter = chapters.at(0)?.number ?? 0;

  return (
    <main className="mx-auto flex w-full max-w-[1400px] flex-col gap-5 px-4 pt-20 pb-16 sm:gap-6 sm:px-6 sm:pt-24 animate-fade-in-zoom">
      <header className="flex flex-col gap-3">
        <nav aria-label="Fil d'Ariane">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-text-muted">
            <li>
              <Link href="/" className="transition-colors duration-300 hover:text-text-primary">
                Accueil
              </Link>
            </li>
            <li aria-hidden>
              <ChevronRight className="size-3" />
            </li>
            <li>
              <Link href={mangaHref(manga.slug)} className="transition-colors duration-300 hover:text-text-primary">
                {manga.title}
              </Link>
            </li>
            <li aria-hidden>
              <ChevronRight className="size-3" />
            </li>
            <li aria-current="page">Carte de l&apos;équipage</li>
          </ol>
        </nav>
        <h1 className="text-3xl font-black leading-tight tracking-hero text-text-primary sm:text-4xl">
          Carte de l&apos;équipage
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-text-description sm:text-base">
          <span className="sm:hidden">{SHORT_DESCRIPTION}</span>
          <span className="max-sm:hidden">{DESCRIPTION}</span>
        </p>
      </header>

      <CrewMapLoader slug={manga.slug} mangaId={manga.id} latestChapter={latestChapter} />

      <footer className="flex max-w-3xl flex-col gap-2 text-xs leading-relaxed text-text-muted">
        <p>
          Modèles 3D des navires, allégés pour le web (maillage simplifié, textures compressées) :{" "}
          {MODEL_CREDITS.map((credit, i) => (
            <Fragment key={credit.id}>
              {i > 0 && " et "}
              <a href={credit.sourceUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
                « {credit.title} »
              </a>{" "}
              par{" "}
              <a href={credit.authorUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
                {credit.author}
              </a>
            </Fragment>
          ))}
          , sur Sketchfab, sous licence{" "}
          <a href={SHIP_LICENSE.url} target="_blank" rel="noopener noreferrer" className={LINK}>
            {SHIP_LICENSE.name}
          </a>
          .
        </p>
        <p>
          Portraits des personnages : illustrations d&apos;
          <a href={PORTRAIT_CREDIT.url} target="_blank" rel="noopener noreferrer" className={LINK}>
            {PORTRAIT_CREDIT.name}
          </a>
          , © Eiichiro Oda / Shueisha / Toei Animation.
        </p>
      </footer>
    </main>
  );
}
