import { Suspense } from "react";
import { Hero, HeroSkeleton } from "@/components/home/Hero";
import { LatestChapters } from "@/components/home/LatestChapters";
import { ArcStrip } from "@/components/series/ArcStrip";
import { Skeleton } from "@/components/ui";
import { getArcs, getChapters, getSeries } from "@/lib/data";
import { CHAPTERS_PATH } from "@/lib/routes";
import { toSummary } from "@/lib/summaries";

async function SeriesHero() {
  const [series, arcs] = await Promise.all([getSeries(), getArcs()]);
  return <Hero manga={series} arcs={arcs} />;
}

async function HomeSections() {
  const [series, arcs, chapters] = await Promise.all([getSeries(), getArcs(), getChapters()]);
  return (
    <>
      <section aria-labelledby="arcs-title">
        <ArcStrip
          mangaId={series.id}
          arcs={arcs}
          title="Arcs"
          action={{ label: "Tous les chapitres", href: CHAPTERS_PATH }}
        />
      </section>
      <LatestChapters mangaId={series.id} chapters={chapters.slice(0, 6).map(toSummary)} />
    </>
  );
}

function SectionsSkeleton() {
  return (
    <div className="space-y-6" aria-hidden>
      <Skeleton className="h-7 w-56" />
      <div className="flex gap-4 overflow-hidden">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-60 w-60 shrink-0 rounded-card sm:w-64" />
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <main className="flex-1">
      <Suspense fallback={<HeroSkeleton />}>
        <SeriesHero />
      </Suspense>
      <div className="relative mx-auto w-full max-w-7xl space-y-16 px-5 pb-24 md:px-10">
        <Suspense fallback={<SectionsSkeleton />}>
          <HomeSections />
        </Suspense>
      </div>
    </main>
  );
}
