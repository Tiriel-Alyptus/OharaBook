import { Button, Card } from "@/components/ui";
import { formatNumber } from "@/lib/format";

/** Grand bloc d'appel vers le catalogue, avec le nombre total de chapitres. */
export function CatalogBlock({ series, chapters }: { series: number; chapters: number }) {
  return (
    <Card
      as="section"
      variant="block"
      aria-labelledby="catalog-title"
      className="flex flex-col gap-10 p-8 md:flex-row md:items-center md:justify-between md:p-12"
    >
      <div className="max-w-lg space-y-4">
        <h2 id="catalog-title" className="text-3xl leading-tight font-black md:text-4xl">
          Tout le catalogue,
          <br />
          un seul endroit.
        </h2>
        <p className="text-text-muted">
          {formatNumber(series)} séries à lire du premier au dernier chapitre.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Button href="/explorer" variant="primary-red">
            Explorer le catalogue
          </Button>
          <Button href="/genres" variant="outline-red">
            Voir les genres
          </Button>
        </div>
      </div>
      <div className="md:text-right">
        <p className="text-6xl leading-none font-black tabular-nums md:text-8xl">{formatNumber(chapters)}</p>
        <p className="label-tech mt-2 text-text-muted">Chapitres</p>
      </div>
    </Card>
  );
}
