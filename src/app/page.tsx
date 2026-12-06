import { Suspense } from "react";
import { CatalogBlock } from "@/components/home/CatalogBlock";
import { ContinueReading } from "@/components/home/ContinueReading";
import { Hero, HeroSkeleton } from "@/components/home/Hero";
import { ArcChapterList } from "@/components/manga/ArcChapterList";
import { Skeleton } from "@/components/ui";
import { toChapterRows } from "@/lib/chapter-rows";
import { getChapters, getFeatured, getMangas } from "@/lib/data";
import { REMOTE_MANGA_IDS, imagesBaseUrl } from "@/lib/remote";

async function FeaturedHero() {
  return <Hero manga={await getFeatured()} />;
}

async function HomeSections() {
  const featured = await getFeatured();
  const [mangas, chapters] = await Promise.all([getMangas(), getChapters(featured.id)]);
  return (
    <>
      <ContinueReading mangas={mangas} />
      {/* Les chapitres de la série à l'affiche, rangés par arc (vue par défaut), avec la progression de lecture. */}
      <ArcChapterList
        mangaId={featured.id}
        slug={featured.slug}
        chapters={toChapterRows(chapters)}
        artBase={REMOTE_MANGA_IDS.has(featured.id) ? `${imagesBaseUrl()}/covers/arcs` : undefined}
      />
      <CatalogBlock manga={featured} />
    </>
  );
}

function SectionsSkeleton() {
  return (
    <div className="space-y-5" aria-hidden>
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-24 rounded-card" />
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-44 rounded-card sm:h-48" />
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
