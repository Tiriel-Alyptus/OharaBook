import { Suspense } from "react";
import { CatalogBlock } from "@/components/home/CatalogBlock";
import { ContinueReading } from "@/components/home/ContinueReading";
import { Hero, HeroSkeleton } from "@/components/home/Hero";
import { LatestReleases } from "@/components/home/LatestReleases";
import { CoverCard } from "@/components/manga/CoverCard";
import { CoverSkeleton, Skeleton } from "@/components/ui";
import { getFeatured, getLatestReleases, getMangas } from "@/lib/data";

async function FeaturedHero() {
  return <Hero manga={await getFeatured()} />;
}

async function HomeSections() {
  const [mangas, latest] = await Promise.all([getMangas(), getLatestReleases()]);
  const chapters = mangas.reduce((sum, m) => sum + m.chapterCount, 0);
  return (
    <>
      <ContinueReading mangas={mangas} />
      <LatestReleases>
        {latest.map((manga) => (
          <CoverCard key={manga.id} manga={manga} className="w-40 shrink-0 snap-start sm:w-44" />
        ))}
      </LatestReleases>
      <CatalogBlock series={mangas.length} chapters={chapters} />
    </>
  );
}

function SectionsSkeleton() {
  return (
    <div className="space-y-6" aria-hidden>
      <Skeleton className="h-7 w-56" />
      <div className="flex gap-5 overflow-hidden">
        {Array.from({ length: 6 }, (_, i) => (
          <CoverSkeleton key={i} className="w-40 shrink-0 sm:w-44" />
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <main className="flex-1">
      <Suspense fallback={<HeroSkeleton />}>
        <FeaturedHero />
      </Suspense>
      <div className="relative mx-auto w-full max-w-7xl space-y-16 px-5 pb-24 md:px-10">
        <Suspense fallback={<SectionsSkeleton />}>
          <HomeSections />
        </Suspense>
      </div>
    </main>
  );
}
