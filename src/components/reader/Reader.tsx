"use client";

import { ArrowLeft, ChevronLeft, ChevronRight, Download, MessageSquare } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button, Dropdown, IconButton, ProgressBar, Spinner } from "@/components/ui";
import { cn } from "@/lib/cn";
import { markChapterRead, saveProgress, useReadChapters, useReaderSettings } from "@/lib/progress";
import type { Chapter, Comment, Manga, Page } from "@/lib/types";
import { CommentsPanel } from "./CommentsPanel";
import { SettingsMenu } from "./SettingsMenu";
import { VERTICAL_BASE_WIDTH, clampZoom } from "./zoom";

type ReaderProps = {
  manga: Pick<Manga, "id" | "slug" | "title">;
  chapter: Chapter;
  /** Tous les chapitres, du plus récent au plus ancien. */
  chapters: Chapter[];
  /** Une page sans `url` est en cours de préparation (voir `onNeedPages`). */
  pages: Page[];
  /** Sans commentaires, le bouton des commentaires est masqué. */
  comments?: Comment[];
  /** Page d'ouverture, à partir de 0 (paramètre ?page=). */
  initialPage: number;
  /** Lien du bouton retour (fiche du manga par défaut). */
  backHref?: string;
  /** Lien d'un chapitre (ou d'un tome) d'après son numéro. */
  chapterHref?: (number: number) => string;
  /** Nom d'une unité de lecture : « Chapitre » par défaut, « Tome » pour un volume. */
  unitLabel?: string;
  /**
   * Pages produites à la demande : appelé avec les pages à préparer autour de la
   * page courante (indices à partir de 0, la plus urgente d'abord).
   */
  onNeedPages?: (indices: number[]) => void;
};

/** Pages préparées à l'avance autour de la page courante. */
const PREFETCH_BEHIND = 1;
const PREFETCH_AHEAD = 3;

const squareLink =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-button border border-border bg-bg-secondary " +
  "text-text-secondary transition-all duration-300 ease-ui hover:border-border-hover hover:text-text-primary " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&>svg]:size-[1.15rem]";

function subscribeFullscreen(cb: () => void) {
  document.addEventListener("fullscreenchange", cb);
  return () => document.removeEventListener("fullscreenchange", cb);
}

export function Reader({
  manga,
  chapter,
  chapters,
  pages,
  comments,
  initialPage,
  backHref = `/manga/${manga.slug}`,
  chapterHref,
  unitLabel = "Chapitre",
  onNeedPages,
}: ReaderProps) {
  const router = useRouter();
  const [settings, updateSettings] = useReaderSettings();
  const zoom = clampZoom(settings.zoom);
  const vertical = settings.mode === "vertical";
  const readChapters = useReadChapters(manga.id);
  const fullscreen = useSyncExternalStore(
    subscribeFullscreen,
    () => document.fullscreenElement !== null,
    () => false,
  );

  const [page, setPage] = useState(initialPage);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<(HTMLElement | null)[]>([]);

  const total = pages.length;
  const last = total - 1;
  const prevChapter = chapters.find((c) => c.number === chapter.number - 1);
  const nextChapter = chapters.find((c) => c.number === chapter.number + 1);

  const hrefOf = useCallback(
    (number: number) => (chapterHref ? chapterHref(number) : `/manga/${manga.slug}/${number}`),
    [chapterHref, manga.slug],
  );
  const goToChapter = useCallback(
    (c: Chapter | undefined) => c && router.push(hrefOf(c.number)),
    [router, hrefOf],
  );

  /* Pages produites à la demande : la courante, puis les suivantes, puis la précédente. */
  useEffect(() => {
    if (!onNeedPages) return;
    const wanted = [page];
    for (let i = 1; i <= PREFETCH_AHEAD; i++) wanted.push(page + i);
    for (let i = 1; i <= PREFETCH_BEHIND; i++) wanted.push(page - i);
    onNeedPages(wanted.filter((i) => i >= 0 && i <= last));
  }, [onNeedPages, page, last]);

  /* Mode vertical : se placer sur la page courante (ouverture, changement de mode). */
  useEffect(() => {
    if (!vertical) return;
    pageRefs.current[page]?.scrollIntoView({ block: "start" });
    // Seulement au changement de mode : le défilement met lui-même `page` à jour.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vertical]);

  /* Mode vertical : la page courante est celle qui occupe le milieu de l'écran. */
  const onScroll = () => {
    const el = scrollRef.current;
    if (!vertical || !el) return;
    const middle = el.scrollTop + el.clientHeight / 2;
    let current = 0;
    pageRefs.current.forEach((img, i) => {
      if (img && img.offsetTop <= middle) current = i;
    });
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) current = last;
    setPage(current);
  };

  /* Progression mémorisée en local ; chapitre coché une fois la dernière page atteinte. */
  useEffect(() => {
    saveProgress({
      mangaId: manga.id,
      chapterId: chapter.id,
      chapterNumber: chapter.number,
      page: page + 1,
      totalPages: total,
    });
    if (page === last) markChapterRead(manga.id, chapter.number);
  }, [page, last, total, manga.id, chapter.id, chapter.number]);

  const previous = useCallback(() => {
    if (!vertical && page > 0) {
      setPage(page - 1);
      scrollRef.current?.scrollTo({ top: 0 });
    } else goToChapter(prevChapter);
  }, [vertical, page, prevChapter, goToChapter]);

  const next = useCallback(() => {
    if (!vertical && page < last) {
      setPage(page + 1);
      scrollRef.current?.scrollTo({ top: 0 });
    } else goToChapter(nextChapter);
  }, [vertical, page, last, nextChapter, goToChapter]);

  /* Mode horizontal : flèches du clavier. */
  useEffect(() => {
    if (vertical || commentsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, [role=listbox], [role=dialog]")) return;
      if (e.key === "ArrowLeft") previous();
      else if (e.key === "ArrowRight") next();
      else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [vertical, commentsOpen, previous, next]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  };

  const hasPrevious = vertical ? !!prevChapter : page > 0 || !!prevChapter;
  const hasNext = vertical ? !!nextChapter : page < last || !!nextChapter;
  const current = pages[page];

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-black">
      {/* --- Barre du haut --- */}
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-border bg-black px-3 sm:px-4">
        <Link href={backHref} aria-label={`Retour à ${manga.title}`} title="Retour" className={squareLink}>
          <ArrowLeft aria-hidden />
        </Link>
        <span aria-hidden className="h-8 w-px bg-border" />

        <div className="min-w-0 flex-1">
          <p className="truncate pl-1 text-[0.6875rem] font-bold uppercase tracking-label text-accent">
            {manga.title}
          </p>
          <div className="flex items-center">
            <IconButton
              label={`${unitLabel} précédent`}
              icon={<ChevronLeft />}
              variant="ghost"
              shape="square"
              size="sm"
              disabled={!prevChapter}
              onClick={() => goToChapter(prevChapter)}
            />
            <Dropdown
              label={`${unitLabel}s`}
              value={String(chapter.number)}
              onChange={(n) => router.push(hrefOf(Number(n)))}
              menuClassName="w-64"
              items={chapters.map((c) => ({
                value: String(c.number),
                label: `${unitLabel} ${c.number}`,
                checked: readChapters.has(c.number) && c.number !== chapter.number,
              }))}
            />
            <IconButton
              label={`${unitLabel} suivant`}
              icon={<ChevronRight />}
              variant="ghost"
              shape="square"
              size="sm"
              disabled={!nextChapter}
              onClick={() => goToChapter(nextChapter)}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {current?.url && (
            <a
              href={current.url}
              download={`${manga.slug}-ch${chapter.number}-p${page + 1}`}
              aria-label="Télécharger la page"
              title="Télécharger la page"
              className={cn(squareLink, "max-sm:hidden")}
            >
              <Download aria-hidden />
            </a>
          )}
          {comments && (
            <IconButton
              label="Commentaires"
              icon={<MessageSquare />}
              variant="dark"
              shape="square"
              active={commentsOpen}
              onClick={() => setCommentsOpen(true)}
            />
          )}
          <SettingsMenu
            prefs={{ mode: settings.mode, zoom }}
            onChange={updateSettings}
            fullscreen={fullscreen}
            onToggleFullscreen={toggleFullscreen}
          />
        </div>
      </header>

      {/* --- Zone de lecture --- */}
      <main className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={onScroll}
          className="h-full overflow-auto [container-type:size]"
        >
          {vertical ? (
            <div className="flex flex-col items-center gap-4 px-4 py-6">
              {pages.map((p, i) => {
                const ref = (el: HTMLElement | null) => {
                  pageRefs.current[i] = el;
                };
                const style = {
                  width: `min(100cqw - 2rem, ${(VERTICAL_BASE_WIDTH * zoom) / 100}px)`,
                  aspectRatio: `${p.width} / ${p.height}`,
                };
                return p.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={p.index}
                    ref={ref}
                    src={p.url}
                    alt={`Page ${p.index}`}
                    width={p.width}
                    height={p.height}
                    loading={Math.abs(i - initialPage) < 3 ? "eager" : "lazy"}
                    className="h-auto bg-bg-secondary"
                    style={style}
                  />
                ) : (
                  <PagePlaceholder key={p.index} ref={ref} index={p.index} style={style} />
                );
              })}
            </div>
          ) : (
            <div
              className="flex min-h-full min-w-full w-max cursor-pointer p-4"
              onClick={(e) => {
                const { left, width } = e.currentTarget.getBoundingClientRect();
                if (e.clientX - left < width / 2) previous();
                else next();
              }}
            >
              {current &&
                (current.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={current.index}
                    src={current.url}
                    alt={`Page ${current.index}`}
                    width={current.width}
                    height={current.height}
                    className="m-auto w-auto max-w-none bg-bg-secondary select-none"
                    draggable={false}
                    style={{
                      height: `calc((100cqh - 2rem) * ${zoom / 100})`,
                      aspectRatio: `${current.width} / ${current.height}`,
                    }}
                  />
                ) : (
                  <PagePlaceholder
                    index={current.index}
                    className="m-auto"
                    style={{
                      height: `calc((100cqh - 2rem) * ${zoom / 100})`,
                      aspectRatio: `${current.width} / ${current.height}`,
                    }}
                  />
                ))}
            </div>
          )}
        </div>
        {/* Vignettage sombre sur les bords. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            boxShadow: "inset 0 0 90px 10px color-mix(in srgb, var(--color-black) 80%, transparent)",
          }}
        />
      </main>

      {/* --- Barre du bas --- */}
      <footer className="flex shrink-0 items-center gap-3 border-t border-border bg-black px-3 py-3 sm:gap-6 sm:px-4">
        <Button
          variant="dark"
          size="sm"
          uppercase
          leftIcon={<ChevronLeft aria-hidden className="size-4" />}
          disabled={!hasPrevious}
          onClick={previous}
        >
          <span className="max-sm:sr-only">Précédent</span>
        </Button>

        <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
          <ProgressBar
            value={page + 1}
            max={total}
            size="thin"
            label={`Progression du ${unitLabel.toLowerCase()}`}
            className="max-w-xl"
          />
          <p className="label-tech text-text-muted tabular-nums" aria-live="polite">
            Page {page + 1} / {total}
          </p>
        </div>

        <Button
          variant="primary-red"
          size="sm"
          uppercase
          rightIcon={<ChevronRight aria-hidden className="size-4" />}
          disabled={!hasNext}
          onClick={next}
        >
          <span className="max-sm:sr-only">Suivant</span>
        </Button>
      </footer>

      {comments && (
        <CommentsPanel open={commentsOpen} onClose={() => setCommentsOpen(false)} comments={comments} />
      )}
    </div>
  );
}

type PagePlaceholderProps = {
  index: number;
  style: React.CSSProperties;
  className?: string;
  ref?: React.Ref<HTMLDivElement>;
};

/** Emplacement d'une page encore en préparation, aux dimensions de la page. */
function PagePlaceholder({ index, style, className, ref }: PagePlaceholderProps) {
  return (
    <div ref={ref} className={cn("flex items-center justify-center bg-bg-secondary", className)} style={style}>
      <Spinner size={24} label={`Préparation de la page ${index}`} />
    </div>
  );
}
