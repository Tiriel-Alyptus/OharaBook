"use client";

import { Bookmark as BookmarkIcon, Check, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Card, IconButton, ProgressBar, SectionTitle } from "@/components/ui";
import { removeBookmark, setBookmarkNote, sortBookmarks, useBookmarks, type Bookmark } from "@/lib/bookmarks";
import { formatDuration, formatNumber } from "@/lib/format";
import { useFurthestChapter, useReadChapters } from "@/lib/progress";
import { chapterHref } from "@/lib/routes";
import { useReadingStats } from "@/lib/stats";
import type { Arc } from "@/lib/types";

type MyReadingProps = {
  mangaId: string;
  chapterCount: number;
  arcs: Arc[];
};

/** Statistiques de lecture et marque-pages, lus dans le navigateur. */
export function MyReading({ mangaId, chapterCount, arcs }: MyReadingProps) {
  const read = useReadChapters(mangaId);
  const furthest = useFurthestChapter(mangaId) ?? 0;
  const stats = useReadingStats();
  const bookmarks = useBookmarks();
  const arcOf = (n: number) => arcs.find((a) => n >= a.start && n <= a.end);

  const tiles = [
    { label: "Chapitres lus", value: formatNumber(read.size) },
    { label: "Temps de lecture", value: stats ? formatDuration(stats.seconds) : "–" },
    {
      label: "Jours d'affilée",
      value: stats ? formatNumber(stats.streak) : "–",
      hint: stats && stats.bestStreak > stats.streak ? `Record : ${stats.bestStreak}` : undefined,
    },
  ];

  return (
    <div className="flex flex-col gap-14">
      <header className="space-y-6">
        <h1 className="text-3xl font-black tracking-hero sm:text-4xl">Ma lecture</h1>
        <div className="grid gap-4 sm:grid-cols-3">
          {tiles.map((t) => (
            <Card key={t.label} className="space-y-1 p-5">
              <p className="label-tech text-text-muted">{t.label}</p>
              <p className="text-4xl font-black tabular-nums">{t.value}</p>
              {t.hint && <p className="text-xs text-text-muted">{t.hint}</p>}
            </Card>
          ))}
        </div>
        <div className="space-y-2">
          <ProgressBar value={furthest} max={chapterCount} label="Avancée dans la série" />
          <p className="text-sm text-text-muted tabular-nums">
            {furthest > 0
              ? `Chapitre ${furthest} sur ${formatNumber(chapterCount)}${arcOf(furthest) ? ` · Arc ${arcOf(furthest)!.number}, ${arcOf(furthest)!.title}` : ""}`
              : `${formatNumber(chapterCount)} chapitres à découvrir`}
          </p>
        </div>
      </header>

      <section aria-labelledby="bookmarks-title" className="space-y-6">
        <SectionTitle id="bookmarks-title">Marque-pages</SectionTitle>
        {bookmarks && bookmarks.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {sortBookmarks(bookmarks).map((b) => (
              <BookmarkRow key={`${b.chapter}-${b.page}`} bookmark={b} arc={arcOf(b.chapter)} read={read.has(b.chapter)} />
            ))}
          </ul>
        ) : (
          <p className="flex items-center gap-3 rounded-card border border-border bg-bg-secondary px-5 py-8 text-sm text-text-muted">
            <BookmarkIcon aria-hidden className="size-4 shrink-0" />
            Pendant la lecture, l&apos;icône marque-page garde une page de côté, avec une note si tu veux.
          </p>
        )}
      </section>
    </div>
  );
}

function BookmarkRow({ bookmark, arc, read }: { bookmark: Bookmark; arc?: Arc; read: boolean }) {
  const [editing, setEditing] = useState(false);
  const { chapter, page, note } = bookmark;
  return (
    <li className="flex items-start gap-2 rounded-card border border-border bg-bg-secondary p-2 pl-5 transition-colors duration-300 hover:border-border-hover">
      <div className="min-w-0 flex-1 py-2">
        <Link
          href={chapterHref(chapter, page)}
          className="font-bold transition-colors duration-300 hover:text-accent focus-visible:outline-2 focus-visible:outline-accent rounded"
        >
          Chapitre {chapter} · page {page}
        </Link>
        <p className="flex items-center gap-1.5 text-xs text-text-muted">
          {arc && `Arc ${arc.number} · ${arc.title}`}
          {read && <Check aria-label="Chapitre lu" className="size-3.5" />}
        </p>
        {editing ? (
          <textarea
            autoFocus
            defaultValue={note}
            rows={2}
            aria-label="Note"
            onBlur={(e) => {
              setBookmarkNote(chapter, page, e.target.value.trim());
              setEditing(false);
            }}
            onKeyDown={(e) => e.key === "Escape" && e.currentTarget.blur()}
            className="mt-2 w-full resize-none rounded-button border border-border bg-bg-input p-3 text-sm outline-none focus:border-border-accent"
          />
        ) : (
          note && <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-text-secondary">{note}</p>
        )}
      </div>
      <IconButton
        label={note ? "Modifier la note" : "Ajouter une note"}
        icon={<Pencil />}
        variant="ghost"
        size="sm"
        onClick={() => setEditing(true)}
      />
      <IconButton
        label="Retirer le marque-page"
        icon={<Trash2 />}
        variant="ghost"
        size="sm"
        onClick={() => removeBookmark(chapter, page)}
      />
    </li>
  );
}
