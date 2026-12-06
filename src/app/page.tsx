import { Suspense } from "react";
import { CatalogBlock } from "@/components/home/CatalogBlock";
import { ContinueReading } from "@/components/home/ContinueReading";
import { Hero, HeroSkeleton } from "@/components/home/Hero";
import { LatestChapters } from "@/components/home/LatestChapters";
import { Skeleton } from "@/components/ui";
import { getChapters, getFeatured, getMangas } from "@/lib/data";

async function FeaturedHero() {
  return <Hero manga={await getFeatured()} />;
}

async function HomeSections() {
  const featured = await getFeatured();
  const [mangas, chapters] = await Promise.all([getMangas(), getChapters(featured.id)]);
  return (
    <>
      <ContinueReading mangas={mangas} />
      <LatestChapters manga={featured} chapters={chapters.slice(0, 8)} />
      <CatalogBlock manga={featured} />
    </>
  );
}

function SectionsSkeleton() {
  return (
    <div className="space-y-6" aria-hidden>
      <Skeleton className="h-7 w-56" />
      <div className="grid gap-3 md:grid-cols-2">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-14 rounded-card" />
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
