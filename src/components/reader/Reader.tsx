"use client";

import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Maximize,
  MessageSquare,
  Minimize,
  PanelTop,
  PanelTopClose,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Dropdown, IconButton, ProgressBar } from "@/components/ui";
import { cn } from "@/lib/cn";
import { markChapterRead, saveProgress, useReadChapters, useReaderSettings } from "@/lib/progress";
import type { Chapter, Comment, Manga, Page } from "@/lib/types";
import { CommentsPanel } from "./CommentsPanel";
import { SettingsMenu } from "./SettingsMenu";
import { VERTICAL_BASE_WIDTH, clampZoom } from "./zoom";

type ReaderProps = {
  manga: Manga;
  chapter: Chapter;
  /** Tous les chapitres, du plus récent au plus ancien. */
  chapters: Chapter[];
  pages: Page[];
  comments: Comment[];
  /** Page d'ouverture, à partir de 0 (paramètre ?page=). */
  initialPage: number;
};

const chapterHref = (slug: string, number: number) => `/manga/${slug}/${number}`;

const squareLink =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-button border border-border bg-bg-secondary " +
  "text-text-secondary transition-all duration-300 ease-ui hover:border-border-hover hover:text-text-primary " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&>svg]:size-[1.15rem]";

export function Reader({ manga, chapter, chapters, pages, comments, initialPage }: ReaderProps) {
  const router = useRouter();
  const [settings, updateSettings] = useReaderSettings();
  const zoom = clampZoom(settings.zoom);
  const vertical = settings.mode === "vertical";
  const readChapters = useReadChapters(manga.id);
  /* Plein écran : lecture immersive (barres masquées) ; le plein écran du navigateur s'y ajoute quand il existe. */
  const [fullscreen, setFullscreen] = useState(false);
  const [barsShown, setBarsShown] = useState(false);
  const immersive = fullscreen && !barsShown;

  const [page, setPage] = useState(initialPage);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<(HTMLImageElement | null)[]>([]);

  const total = pages.length;
  const last = total - 1;
  const prevChapter = chapters.find((c) => c.number === chapter.number - 1);
  const nextChapter = chapters.find((c) => c.number === chapter.number + 1);

  const goToChapter = useCallback(
    (c: Chapter | undefined) => c && router.push(chapterHref(manga.slug, c.number)),
    [router, manga.slug],
  );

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

  /*
   * Préchargement : toutes les pages du chapitre sont récupérées en arrière-plan (3 à la fois),
   * en partant de la page courante vers la fin, puis vers le début. Les pages arrivent ainsi
   * dans le cache du navigateur avant qu'on les tourne. Désactivé si l'économiseur de données est actif.
   */
  const preloadState = useRef<{ chapterId: string; requested: Set<number>; inflight: number; images: HTMLImageElement[] }>(null);
  useEffect(() => {
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    if (!preloadState.current || preloadState.current.chapterId !== chapter.id) {
      preloadState.current = { chapterId: chapter.id, requested: new Set(), inflight: 0, images: [] };
    }
    const state = preloadState.current;
    const MAX_PARALLEL = 3;

    const nextIndex = () => {
      for (let i = page; i < total; i++) if (!state.requested.has(i)) return i;
      for (let i = page - 1; i >= 0; i--) if (!state.requested.has(i)) return i;
      return -1;
    };
    const pump = () => {
      while (state.inflight < MAX_PARALLEL) {
        const i = nextIndex();
        if (i < 0) return;
        state.requested.add(i);
        state.inflight++;
        const img = new Image();
        img.decoding = "async";
        const done = () => {
          state.inflight--;
          pump();
        };
        img.onload = done;
        img.onerror = done;
        img.src = pages[i].url;
        state.images.push(img); // garde une référence tant que le chapitre est ouvert
      }
    };
    pump();
  }, [page, total, pages, chapter.id]);

  /* Fin de chapitre proche : prépare aussi la navigation vers le suivant. */
  useEffect(() => {
    if (nextChapter && page >= last - 2) router.prefetch(chapterHref(manga.slug, nextChapter.number));
  }, [page, last, nextChapter, router, manga.slug]);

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

  const toggleFullscreen = useCallback(() => {
    setBarsShown(false);
    if (fullscreen) {
      setFullscreen(false);
      if (document.fullscreenElement) void document.exitFullscreen();
    } else {
      setFullscreen(true);
      void document.documentElement.requestFullscreen?.()?.catch(() => {});
    }
  }, [fullscreen]);

  /* Échap (ou toute sortie du plein écran navigateur) quitte aussi la lecture immersive. */
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) {
        setFullscreen(false);
        setBarsShown(false);
      }
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  /* Raccourci F : plein écran. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "f" || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement).closest("input, textarea, [role=listbox], [role=dialog]") || commentsOpen) return;
      e.preventDefault();
      toggleFullscreen();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [commentsOpen, toggleFullscreen]);

  const hasPrevious = vertical ? !!prevChapter : page > 0 || !!prevChapter;
  const hasNext = vertical ? !!nextChapter : page < last || !!nextChapter;

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-black">
      {/* --- Barre du haut --- */}
      <header
        className={cn("flex h-16 shrink-0 items-center gap-3 border-b border-border bg-black px-3 sm:px-4", immersive && "hidden")}
      >
        <Link href={`/manga/${manga.slug}`} aria-label={`Retour à ${manga.title}`} title="Retour" className={squareLink}>
          <ArrowLeft aria-hidden />
        </Link>
        <span aria-hidden className="h-8 w-px bg-border" />

        <div className="min-w-0 flex-1">
          <p className="truncate pl-1 text-[0.6875rem] font-bold uppercase tracking-label text-accent">
            {manga.title}
          </p>
          <div className="flex items-center">
            <IconButton
              label="Chapitre précédent"
              icon={<ChevronLeft />}
              variant="ghost"
              shape="square"
              size="sm"
              disabled={!prevChapter}
              onClick={() => goToChapter(prevChapter)}
            />
            <Dropdown
              label="Chapitres"
              value={String(chapter.number)}
              onChange={(n) => router.push(chapterHref(manga.slug, Number(n)))}
              menuClassName="w-64"
              items={chapters.map((c) => ({
                value: String(c.number),
                label: `Chapitre ${c.number}`,
                checked: readChapters.has(c.number) && c.number !== chapter.number,
              }))}
            />
            <IconButton
              label="Chapitre suivant"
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
          <a
            href={pages[page]?.url}
            download={`${manga.slug}-ch${chapter.number}-p${page + 1}`}
            aria-label="Télécharger la page"
            title="Télécharger la page"
            className={cn(squareLink, "max-sm:hidden")}
          >
            <Download aria-hidden />
          </a>
          {fullscreen && (
            <IconButton
              label="Masquer les barres"
              icon={<PanelTopClose />}
              variant="dark"
              shape="square"
              onClick={() => setBarsShown(false)}
            />
          )}
          <IconButton
            label={fullscreen ? "Quitter le plein écran (F)" : "Plein écran (F)"}
            icon={fullscreen ? <Minimize /> : <Maximize />}
            variant="dark"
            shape="square"
            active={fullscreen}
            onClick={toggleFullscreen}
            className="max-sm:hidden"
          />
          <IconButton
            label="Commentaires"
            icon={<MessageSquare />}
            variant="dark"
            shape="square"
            active={commentsOpen}
            onClick={() => setCommentsOpen(true)}
          />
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
              {pages.map((p, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={p.index}
                  ref={(el) => {
                    pageRefs.current[i] = el;
                  }}
                  src={p.url}
                  alt={`Page ${p.index}`}
                  width={p.width}
                  height={p.height}
                  loading={Math.abs(i - initialPage) < 3 ? "eager" : "lazy"}
                  className="h-auto bg-bg-secondary"
                  style={{
                    width: `min(100cqw - 2rem, ${(VERTICAL_BASE_WIDTH * zoom) / 100}px)`,
                    aspectRatio: `${p.width} / ${p.height}`,
                  }}
                />
              ))}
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
              {pages[page] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={pages[page].index}
                  src={pages[page].url}
                  alt={`Page ${pages[page].index}`}
                  width={pages[page].width}
                  height={pages[page].height}
                  className="m-auto w-auto max-w-none bg-bg-secondary select-none"
                  draggable={false}
                  style={{
                    height: `calc((100cqh - 2rem) * ${zoom / 100})`,
                    aspectRatio: `${pages[page].width} / ${pages[page].height}`,
                  }}
                />
              )}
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
      <footer
        className={cn("flex shrink-0 items-center gap-3 border-t border-border bg-black px-3 py-3 sm:gap-6 sm:px-4", immersive && "hidden")}
      >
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
          <ProgressBar value={page + 1} max={total} size="thin" label="Progression du chapitre" className="max-w-xl" />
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

      {immersive && (
        <>
          <div className="absolute top-3 right-3 z-10 flex gap-2 opacity-30 transition-opacity duration-300 focus-within:opacity-100 hover:opacity-100">
            <IconButton
              label="Afficher les barres"
              icon={<PanelTop />}
              variant="dark"
              shape="square"
              onClick={() => setBarsShown(true)}
            />
            <IconButton
              label="Quitter le plein écran (Échap)"
              icon={<Minimize />}
              variant="dark"
              shape="square"
              onClick={toggleFullscreen}
            />
          </div>
          <p
            aria-hidden
            className="label-tech pointer-events-none absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-text-muted tabular-nums"
          >
            Ch. {chapter.number} · {page + 1} / {total}
          </p>
        </>
      )}

      <CommentsPanel open={commentsOpen} onClose={() => setCommentsOpen(false)} comments={comments} />
    </div>
  );
}
