import { Button, Card } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import { chapterHref, mangaHref } from "@/lib/routes";
import type { Manga } from "@/lib/types";

/** Grand bloc d'appel à la lecture, avec le nombre total de chapitres. */
export function CatalogBlock({ manga }: { manga: Manga }) {
  return (
    <Card
      as="section"
      variant="block"
      aria-labelledby="catalog-title"
      className="flex flex-col gap-10 p-8 md:flex-row md:items-center md:justify-between md:p-12"
    >
      <div className="max-w-lg space-y-4">
        <h2 id="catalog-title" className="text-3xl leading-tight font-black md:text-4xl">
          Toute l&apos;aventure,
          <br />
          du premier au dernier chapitre.
        </h2>
        <p className="text-text-muted">
          Embarquez avec Luffy et l&apos;équipage du Chapeau de paille : {formatNumber(manga.chapterCount)} chapitres
          à lire en français.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Button href={chapterHref(manga.slug, 1)} variant="primary-red">
            Commencer la lecture
          </Button>
          <Button href={mangaHref(manga.slug)} variant="outline-red">
            Voir tous les chapitres
          </Button>
        </div>
      </div>
      <div className="md:text-right">
        <p className="text-6xl leading-none font-black tabular-nums md:text-8xl">{formatNumber(manga.chapterCount)}</p>
        <p className="label-tech mt-2 text-text-muted">Chapitres</p>
      </div>
    </Card>
  );
}
