import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { VolumeGrid } from "@/components/library/VolumeGrid";
import { Spinner } from "@/components/ui";
import { getLocalSeries } from "@/lib/local-library";

type Props = { params: Promise<{ serie: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const series = await getLocalSeries((await params).serie);
  return series ? { title: series.title } : {};
}

async function SeriesContent({ params }: Props) {
  await connection();
  const series = await getLocalSeries((await params).serie);
  if (!series) notFound();
  return (
    <>
      <header className="space-y-2">
        <p className="label-tech text-accent">Bibliothèque</p>
        <h1 className="text-3xl font-black md:text-4xl">{series.title}</h1>
        <p className="text-text-secondary">
          {series.volumes.length} tome{series.volumes.length > 1 ? "s" : ""}
        </p>
      </header>
      <VolumeGrid slug={series.slug} volumes={series.volumes.map((v) => v.number)} />
    </>
  );
}

/** Série de la bibliothèque locale : la liste de ses tomes. */
export default function LibrarySeriesPage(props: Props) {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-5 pt-[calc(var(--spacing-navbar)+2rem)] pb-16 md:px-10">
      <Suspense fallback={<Spinner size={28} />}>
        <SeriesContent {...props} />
      </Suspense>
    </main>
  );
}
