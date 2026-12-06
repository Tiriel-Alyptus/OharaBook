import type { Metadata } from "next";
import { Suspense } from "react";
import { ChapterBrowser } from "@/components/series/ChapterBrowser";
import { Skeleton } from "@/components/ui";
import { getArcs, getChapters, getSeries } from "@/lib/data";
import { toSummary } from "@/lib/summaries";

export const metadata: Metadata = { title: "Chapitres" };

async function Browser() {
  const [series, arcs, chapters] = await Promise.all([getSeries(), getArcs(), getChapters()]);
  return (
    <ChapterBrowser mangaId={series.id} arcs={arcs} chapters={[...chapters].reverse().map(toSummary)} />
  );
}

function BrowserSkeleton() {
  return (
    <div className="flex flex-col gap-10" aria-hidden>
      <Skeleton className="h-10 w-56" />
      <div className="flex gap-4 overflow-hidden">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-60 w-60 shrink-0 rounded-card sm:w-64" />
        ))}
      </div>
      <div className="space-y-2">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-14 w-full rounded-card" />
        ))}
      </div>
    </div>
  );
}

export default function ChaptersPage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-28 pb-20 md:px-10">
      {/* Suspense : la liste lit ?arc= et ?q= dans l'URL. */}
      <Suspense fallback={<BrowserSkeleton />}>
        <Browser />
      </Suspense>
    </main>
  );
}
