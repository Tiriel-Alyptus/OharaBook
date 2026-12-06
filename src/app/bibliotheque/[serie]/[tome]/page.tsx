import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { LocalReader } from "@/components/library/LocalReader";
import { Spinner } from "@/components/ui";
import { getLocalSeries } from "@/lib/local-library";

type Params = { serie: string; tome: string };
type Props = {
  params: Promise<Params>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function load({ serie, tome }: Params) {
  await connection();
  const series = await getLocalSeries(serie);
  const number = Number(tome);
  const volume = series?.volumes.find((v) => v.number === number);
  if (!series || !volume) return null;
  return { series, number, size: volume.size };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(await params);
  return data ? { title: `${data.series.title} · Tome ${data.number}` } : {};
}

async function ReaderContent({ params, searchParams }: Props) {
  const [data, query] = await Promise.all([params.then(load), searchParams]);
  if (!data) notFound();
  const requested = Number(Array.isArray(query.page) ? query.page[0] : query.page);
  const { series, number, size } = data;
  return (
    // `key` : changer de tome remonte la liseuse avec un état neuf.
    <LocalReader
      key={`${series.slug}-${number}`}
      series={{ slug: series.slug, title: series.title }}
      volumes={series.volumes.map((v) => v.number)}
      volume={number}
      size={size}
      requestedPage={Number.isInteger(requested) ? requested : null}
    />
  );
}

/** Liseuse d'un tome PDF local : /bibliotheque/[serie]/[tome] (?page=Y pour reprendre). */
export default function LibraryReaderPage(props: Props) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh flex-1 items-center justify-center bg-black">
          <Spinner size={28} />
        </div>
      }
    >
      <ReaderContent {...props} />
    </Suspense>
  );
}
