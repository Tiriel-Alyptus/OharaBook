import { Check, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { chapterHref } from "@/lib/routes";

/** Chapitre tel qu'envoyé aux listes (date déjà formatée côté serveur). */
export type ChapterSummary = {
  number: number;
  title: string;
  date: string;
  dateTime: string;
};

type ChapterRowProps = {
  chapter: ChapterSummary;
  read?: boolean;
  /** Lecture en cours dans ce chapitre : page atteinte. */
  resume?: { page: number; total: number };
  isNew?: boolean;
};

/** Ligne de chapitre : numéro, titre, puis la date, la coche « lu » ou la page en cours. */
export function ChapterRow({ chapter, read, resume, isNew }: ChapterRowProps) {
  return (
    <li>
      <Link
        href={chapterHref(chapter.number, resume?.page)}
        className={cn(
          "group relative flex items-center gap-4 rounded-card border py-4 pr-4 pl-5 transition-colors duration-300 ease-ui",
          "focus-visible:outline-2 focus-visible:outline-accent",
          resume
            ? "border-border-accent bg-bg-accent hover:bg-bg-accent-hover"
            : "border-border bg-bg-secondary hover:border-border-hover hover:bg-bg-elevated",
        )}
      >
        {resume && <span aria-hidden className="absolute inset-y-3 left-0 w-1 rounded-full bg-accent" />}
        <span className="w-14 shrink-0 text-sm font-bold text-accent tabular-nums sm:w-28">
          <span className="max-sm:sr-only">Chapitre </span>
          {chapter.number}
        </span>
        <span
          className={cn(
            "min-w-0 flex-1 truncate font-medium",
            read && !resume ? "text-text-muted" : "text-text-primary",
          )}
        >
          {chapter.title}
        </span>
        {isNew && !read && (
          <span className="label-tech shrink-0 rounded-full bg-accent px-2 py-0.5 text-[0.625rem]">Nouveau</span>
        )}
        {resume ? (
          <span className="shrink-0 text-sm font-semibold text-accent tabular-nums">
            Page {resume.page}/{resume.total}
          </span>
        ) : read ? (
          <Check aria-label="Lu" className="size-4 shrink-0 text-text-muted" />
        ) : (
          <time dateTime={chapter.dateTime} className="hidden shrink-0 text-sm text-text-muted sm:block">
            {chapter.date}
          </time>
        )}
        <ChevronRight
          aria-hidden
          className="size-4 shrink-0 text-text-muted transition-colors duration-300 group-hover:text-text-primary"
        />
      </Link>
    </li>
  );
}
