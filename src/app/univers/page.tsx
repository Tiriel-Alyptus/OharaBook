import type { Metadata } from "next";
import { Suspense } from "react";
import { UniverseView } from "@/components/universe/UniverseView";
import { Skeleton } from "@/components/ui";
import { getCharacters, getGlossary, getSeries } from "@/lib/data";

export const metadata: Metadata = { title: "Univers" };

async function Universe() {
  const [series, characters, glossary] = await Promise.all([getSeries(), getCharacters(), getGlossary()]);
  return <UniverseView mangaId={series.id} characters={characters} glossary={glossary} />;
}

export default function UniversePage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-28 pb-20 md:px-10">
      <Suspense fallback={<Skeleton className="h-40 w-full rounded-card" />}>
        <Universe />
      </Suspense>
    </main>
  );
}
