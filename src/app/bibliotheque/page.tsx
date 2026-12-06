import { Library } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Spinner } from "@/components/ui";
import { getLocalSeriesList, isLibraryEnabled } from "@/lib/local-library";
import { librarySeriesHref } from "@/lib/routes";

export const metadata: Metadata = { title: "Bibliothèque" };

async function SeriesList() {
  await connection();
  if (!isLibraryEnabled()) notFound();
  const series = await getLocalSeriesList();
  // Une seule série : on l'ouvre directement.
  if (series.length === 1) redirect(librarySeriesHref(series[0].slug));

  return series.length === 0 ? (
    <p className="text-text-secondary">
      Aucun PDF trouvé dans le dossier de la bibliothèque (variable <code>LOCAL_LIBRARY_DIR</code>).
    </p>
  ) : (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {series.map((s) => (
        <li key={s.slug}>
          <Link
            href={librarySeriesHref(s.slug)}
            className="flex items-center gap-4 rounded-card border border-border bg-bg-secondary p-5 transition-all duration-300 ease-ui hover:border-border-hover hover:bg-bg-elevated focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Library aria-hidden className="size-6 shrink-0 text-accent" />
            <span className="min-w-0">
              <span className="block truncate font-bold">{s.title}</span>
              <span className="text-sm text-text-secondary">
                {s.volumes.length} tome{s.volumes.length > 1 ? "s" : ""}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Bibliothèque locale : les séries de PDF du dossier `LOCAL_LIBRARY_DIR`. */
export default function LibraryPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-5 pt-[calc(var(--spacing-navbar)+2rem)] pb-16 md:px-10">
      <h1 className="text-3xl font-black">Bibliothèque</h1>
      <Suspense fallback={<Spinner size={28} />}>
        <SeriesList />
      </Suspense>
    </main>
  );
}
