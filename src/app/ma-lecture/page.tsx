import type { Metadata } from "next";
import { Suspense } from "react";
import { MyReading } from "@/components/my-reading/MyReading";
import { Skeleton } from "@/components/ui";
import { getArcs, getSeries } from "@/lib/data";

export const metadata: Metadata = { title: "Ma lecture" };

async function Content() {
  const [series, arcs] = await Promise.all([getSeries(), getArcs()]);
  return <MyReading mangaId={series.id} chapterCount={series.chapterCount} arcs={arcs} />;
}

export default function MyReadingPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-5 pt-28 pb-20 md:px-10">
      <Suspense fallback={<Skeleton className="h-40 w-full rounded-card" />}>
        <Content />
      </Suspense>
    </main>
  );
}
