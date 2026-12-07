import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { CrewMapLoader } from "@/components/crew-map/CrewMapLoader";
import { MAP_MANGA_ID, PORTRAIT_CREDIT, SHIPS, SHIP_LICENSE } from "@/data/crew-map";
import { getChapters, getMangaBySlug, getMangas } from "@/lib/data";

type Props = { params: Promise<{ slug: string }> };

/** Crédits des modèles 3D des navires (licence CC BY 4.0 : auteur, source, licence et mention des modifications). */
const MODEL_CREDITS = SHIPS.flatMap((ship) => (ship.credit ? [{ id: ship.id, ...ship.credit }] : []));
const LINK = "text-text-secondary underline decoration-border-hover underline-offset-2 transition-colors duration-300 hover:text-text-primary";

const DESCRIPTION =
  "Suis le voyage de l'équipage île après île : les lieux visités, les personnages rencontrés et leurs liens d'amitié ou de rivalité, sans rien dévoiler au-delà de ta lecture.";
export async function generateStaticParams() {
  const mangas = await getMangas();
  return mangas.filter((m) => m.id === MAP_MANGA_ID).map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const manga = await getMangaBySlug((await params).slug);
  if (!manga || manga.id !== MAP_MANGA_ID) return {};
  return { title: `Carte de l'équipage · ${manga.title}`, description: DESCRIPTION };
}

/**
 * Carte interactive : /manga/[slug]/carte. Elle occupe toute la page, sous la barre du site ; les onglets, le panneau,
 * le curseur de chapitre et les crédits se posent par-dessus. Tout ce qu'elle montre dépend de la progression du lecteur.
 */
export default async function CrewMapPage({ params }: Props) {
  const { slug } = await params;
  const manga = await getMangaBySlug(slug);
  if (!manga || manga.id !== MAP_MANGA_ID) notFound();

  // Du plus récent au plus ancien (ordre fourni par getChapters).
  const chapters = await getChapters(manga.id);
  const latestChapter = chapters.at(0)?.number ?? 0;

  const credits = (
    <>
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
    </>
  );

  return (
    <main className="relative lg:h-dvh lg:overflow-hidden">
      <h1 className="sr-only">Carte de l&apos;équipage · {manga.title}</h1>
      <CrewMapLoader slug={manga.slug} mangaId={manga.id} latestChapter={latestChapter} credits={credits} />
    </main>
  );
}
