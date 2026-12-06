import Link from "next/link";
import { SectionTitle } from "@/components/ui";
import { shortDate } from "@/lib/format";
import { chapterHref, mangaHref } from "@/lib/routes";
import type { Chapter, Manga } from "@/lib/types";

/** Section « Derniers chapitres » : les chapitres les plus récents de la série. */
export function LatestChapters({ manga, chapters }: { manga: Manga; chapters: Chapter[] }) {
  return (
    <section aria-labelledby="latest-title" className="space-y-6">
      <SectionTitle id="latest-title" action={{ label: "Tout voir", href: `${mangaHref(manga.slug)}#chapitres` }}>
        Derniers chapitres
      </SectionTitle>
      <ul className="grid gap-3 md:grid-cols-2">
        {chapters.map((c) => (
          <li key={c.number}>
            <Link
              href={chapterHref(manga.slug, c.number)}
              className="group flex items-center gap-4 rounded-card border border-border bg-bg-secondary px-5 py-4 transition-colors duration-300 ease-ui hover:border-border-hover hover:bg-bg-elevated focus-visible:outline-2 focus-visible:outline-accent"
            >
              <span className="w-28 shrink-0 text-sm font-bold whitespace-nowrap text-accent tabular-nums">
                Chapitre {c.number}
              </span>
              <span className="min-w-0 flex-1 truncate font-medium text-text-primary">{manga.title}</span>
              <time dateTime={c.publishedAt} className="shrink-0 text-sm text-text-muted">
                {shortDate(c.publishedAt)}
              </time>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
