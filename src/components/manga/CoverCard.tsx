import Link from "next/link";
import { Badge, buttonClasses } from "@/components/ui";
import { cn } from "@/lib/cn";
import { chapterHref, mangaHref } from "@/lib/routes";
import type { Manga } from "@/lib/types";
import { MangaCover } from "./MangaCover";
import { RelativeTime } from "./RelativeTime";

/**
 * Couverture 2:3 avec badge « CH. N », titre et date.
 * Au survol (ou au focus clavier) : zoom léger, bordure rouge, voile sombre
 * et deux actions qui montent, titre en rouge.
 */
export function CoverCard({ manga, className }: { manga: Manga; className?: string }) {
  const last = chapterHref(manga.slug, manga.chapterCount);
  return (
    <article className={cn("group relative", className)}>
      <div
        className={cn(
          "relative aspect-[2/3] overflow-hidden rounded-cover border border-border bg-bg-secondary",
          "transition-all duration-300 ease-ui",
          "group-hover:scale-[1.03] group-hover:border-accent group-focus-within:scale-[1.03] group-focus-within:border-accent",
        )}
      >
        <MangaCover src={manga.coverUrl} title={manga.title} sizes="(min-width: 640px) 176px, 160px" />
        <Badge variant="dark" className="absolute top-2 left-2">
          Ch. {manga.chapterCount}
        </Badge>

        {/* Lien principal : toute la carte mène à la fiche. */}
        <Link
          href={mangaHref(manga.slug)}
          className="absolute inset-0 z-10 rounded-cover focus-visible:outline-none"
        >
          <span className="sr-only">{manga.title}</span>
        </Link>

        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 bg-overlay opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100"
        />
        <div
          className={cn(
            "absolute inset-x-2 bottom-2 z-20 flex flex-col gap-1.5",
            "pointer-events-none translate-y-4 opacity-0 transition-all duration-300 ease-ui",
            "group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100",
            "group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100",
          )}
        >
          <Link
            href={`${mangaHref(manga.slug)}#chapitres`}
            className={buttonClasses({ variant: "glass", size: "sm", uppercase: true })}
            aria-label={`Chapitres de ${manga.title}`}
          >
            Chapitres
          </Link>
          <Link
            href={last}
            className={buttonClasses({ variant: "primary-red", size: "sm", uppercase: true })}
            aria-label={`Lire le chapitre ${manga.chapterCount} de ${manga.title}`}
          >
            Dernier chap.
          </Link>
        </div>
      </div>
      <h3 className="mt-2 truncate text-sm font-bold transition-colors duration-300 group-hover:text-accent">
        {manga.title}
      </h3>
      <RelativeTime date={manga.updatedAt} className="block text-xs text-text-muted" />
    </article>
  );
}
