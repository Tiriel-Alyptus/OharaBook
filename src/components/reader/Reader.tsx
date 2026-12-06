"use client";

import { ArrowLeft, ChevronLeft, ChevronRight, MessageSquare } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Button, Dropdown, IconButton, ProgressBar } from "@/components/ui";
import { cn } from "@/lib/cn";
import { markChapterRead, saveProgress, useReadChapters, useReaderSettings } from "@/lib/progress";
import { CHAPTERS_PATH, arcHref, chapterHref } from "@/lib/routes";
import { useReadingTimer } from "@/lib/stats";
import type { Arc, Chapter, Comment, Manga, Page } from "@/lib/types";
import { BookmarkButton } from "./BookmarkButton";
import { CommentsPanel } from "./CommentsPanel";
import { EndOfChapter, type NextChapter } from "./EndOfChapter";
import { SettingsMenu } from "./SettingsMenu";
import { VERTICAL_BASE_WIDTH, clampZoom } from "./zoom";

type ReaderProps = {
  manga: Manga;
  arc: Arc | null;
  chapter: Chapter;
  pages: Page[];
  comments: Comment[];
  next: NextChapter | null;
  /** Premières images du chapitre suivant, préchargées en fin de chapitre. */
  nextPreload: string[];
  /** Page d'ouverture, à partir de 0 (paramètre ?page=). */
  initialPage: number;
};

/** Agrandissement du double-tap. */
const MAGNIFY = 2;
/** Délai maximal entre deux appuis d'un double-tap. */
const DOUBLE_TAP_MS = 280;
/** Distance minimale d'un swipe, en pixels. */
const SWIPE_PX = 50;
/** Pages restantes à partir desquelles le chapitre suivant est préchargé. */
const PRELOAD_FROM_END = 3;

const squareLink =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-button border border-border bg-bg-secondary " +
  "text-text-secondary transition-all duration-300 ease-ui hover:border-border-hover hover:text-text-primary " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&>svg]:size-[1.15rem]";

function subscribeFullscreen(cb: () => void) {
  document.addEventListener("fullscreenchange", cb);
  return () => document.removeEventListener("fullscreenchange", cb);
}

export function Reader({ manga, arc, chapter, pages, comments, next, nextPreload, initialPage }: ReaderProps) {
  const router = useRouter();
  const [settings, updateSettings] = useReaderSettings();
  const zoom = clampZoom(settings.zoom);
  const vertical = settings.mode === "vertical";
  const rtl = settings.mode === "rtl";
  const readChapters = useReadChapters(manga.id);
  const fullscreen = useSyncExternalStore(
    subscribeFullscreen,
    () => document.fullscreenElement !== null,
    () => false,
  );
  useReadingTimer();

  const total = pages.length;
  const last = total - 1;
  /** En mode page à page, l'index `total` est l'écran de fin de chapitre. */
  const [page, setPage] = useState(initialPage);
  const [endVisible, setEndVisible] = useState(false);
  const [chrome, setChrome] = useState(true);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [magnified, setMagnified] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<(HTMLImageElement | null)[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const lastScrollTop = useRef(0);

  const current = Math.min(page, last);
  const ending = vertical ? endVisible : page === total;
  const showChrome = chrome || ending || popoverOpen || commentsOpen;

  const goToChapter = useCallback((n: number) => router.push(chapterHref(n)), [router]);
  const goNext = useCallback(() => next && goToChapter(next.number), [next, goToChapter]);

  /* --- Position et progression ------------------------------------------ */

  /* Mode vertical : se placer sur la page courante (ouverture, changement de mode). */
  useEffect(() => {
    if (!vertical) return;
    pageRefs.current[current]?.scrollIntoView({ block: "start" });
    lastScrollTop.current = scrollRef.current?.scrollTop ?? 0; // Ce saut ne masque pas les barres.
    // Seulement au changement de mode : le défilement met lui-même `page` à jour.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vertical]);

  /*
   * Hors ligne, la page servie depuis le cache ignore ?page= : on relit
   * l'adresse dans le navigateur pour reprendre au bon endroit.
   */
  useEffect(() => {
    const requested = Number(new URLSearchParams(window.location.search).get("page"));
    if (!Number.isInteger(requested) || requested < 1) return;
    const target = Math.min(requested, total) - 1;
    if (target === initialPage) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(target);
    if (vertical) {
      pageRefs.current[target]?.scrollIntoView({ block: "start" });
      lastScrollTop.current = scrollRef.current?.scrollTop ?? 0;
    }
    // Une seule fois, à l'ouverture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Mode vertical : fin de chapitre visible. */
  useEffect(() => {
    const el = endRef.current;
    if (!vertical || !el) return;
    const observer = new IntersectionObserver(([entry]) => setEndVisible(entry.isIntersecting), {
      root: scrollRef.current,
      threshold: 0.6,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [vertical]);

  /* Progression mémorisée en local ; chapitre coché une fois la dernière page atteinte. */
  useEffect(() => {
    saveProgress({
      mangaId: manga.id,
      chapterId: chapter.id,
      chapterNumber: chapter.number,
      page: current + 1,
      totalPages: total,
    });
    if (current === last) markChapterRead(manga.id, chapter.number);
  }, [current, last, total, manga.id, chapter.id, chapter.number]);

  /* Préchargement du chapitre suivant à l'approche de la fin. */
  const preloaded = useRef(false);
  useEffect(() => {
    if (!next || preloaded.current || current < total - PRELOAD_FROM_END) return;
    preloaded.current = true;
    router.prefetch(chapterHref(next.number));
    for (const src of nextPreload) new Image().src = src;
  }, [current, total, next, nextPreload, router]);

  /* --- Navigation -------------------------------------------------------- */

  /** Avance (+1) ou recule (-1) dans l'ordre de lecture. */
  const turn = useCallback(
    (delta: 1 | -1) => {
      if (vertical) {
        if (delta > 0) goNext();
        else if (chapter.number > 1) goToChapter(chapter.number - 1);
        return;
      }
      const target = page + delta;
      if (target > total) return goNext();
      if (target < 0) return chapter.number > 1 ? goToChapter(chapter.number - 1) : undefined;
      setPage(target);
      setMagnified(false);
      setChrome(false);
      scrollRef.current?.scrollTo({ top: 0, left: 0 });
    },
    [vertical, page, total, chapter.number, goNext, goToChapter],
  );

  /* Mode page à page : flèches du clavier, dans le sens de lecture. */
  useEffect(() => {
    if (vertical || commentsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, [role=listbox], [role=dialog]")) return;
      if (e.key === "ArrowLeft") turn(rtl ? 1 : -1);
      else if (e.key === "ArrowRight") turn(rtl ? -1 : 1);
      else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [vertical, rtl, commentsOpen, turn]);

  /* Mode vertical : page courante au milieu de l'écran ; barres masquées en descendant. */
  const onScroll = () => {
    const el = scrollRef.current;
    if (!vertical || !el) return;
    const middle = el.scrollTop + el.clientHeight / 2;
    let found = 0;
    pageRefs.current.forEach((img, i) => {
      if (img && img.offsetTop <= middle) found = i;
    });
    setPage(found);

    const delta = el.scrollTop - lastScrollTop.current;
    lastScrollTop.current = el.scrollTop;
    if (delta > 6 && el.scrollTop > 80) setChrome(false);
    else if (delta < -6) setChrome(true);
  };

  /* --- Gestes : tap, double-tap, swipe ------------------------------------ */

  const pointer = useRef<{ x: number; y: number; t: number } | null>(null);
  const lastTap = useRef<{ x: number; y: number; t: number } | null>(null);
  const tapTimer = useRef<number | undefined>(undefined);
  const anchor = useRef<{ fx: number; fy: number; px: number; py: number } | null>(null);

  useEffect(() => () => clearTimeout(tapTimer.current), []);

  const singleTap = (x: number) => {
    const el = scrollRef.current;
    if (vertical || magnified || !el) return setChrome((c) => !c);
    const { left, width } = el.getBoundingClientRect();
    const f = (x - left) / width;
    // Tiers gauche et droit : tourner la page ; centre : afficher ou masquer les barres.
    if (f < 1 / 3) turn(rtl ? 1 : -1);
    else if (f > 2 / 3) turn(rtl ? -1 : 1);
    else setChrome((c) => !c);
  };

  /** Agrandit (ou rétablit) en gardant le point touché sous le doigt. */
  const toggleMagnify = (x: number, y: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = x - r.left;
    const py = y - r.top;
    anchor.current = {
      fx: (el.scrollLeft + px) / el.scrollWidth,
      fy: (el.scrollTop + py) / el.scrollHeight,
      px,
      py,
    };
    setMagnified((m) => !m);
  };

  useLayoutEffect(() => {
    const el = scrollRef.current;
    const a = anchor.current;
    if (!el || !a) return;
    anchor.current = null;
    el.scrollLeft = a.fx * el.scrollWidth - a.px;
    el.scrollTop = a.fy * el.scrollHeight - a.py;
  }, [magnified]);

  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.button === 0) pointer.current = { x: e.clientX, y: e.clientY, t: Date.now() };
  };

  const onPointerUp = (e: ReactPointerEvent) => {
    const start = pointer.current;
    pointer.current = null;
    if (!start || (e.target as HTMLElement).closest("a, button")) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    // Swipe horizontal en mode page à page : vers la gauche pour avancer, à l'inverse en sens manga.
    if (!vertical && !magnified && Math.abs(dx) > SWIPE_PX && Math.abs(dx) > 1.5 * Math.abs(dy)) {
      turn(dx < 0 === !rtl ? 1 : -1);
      return;
    }
    if (Math.hypot(dx, dy) > 10) return;

    if (e.pointerType === "mouse") return singleTap(e.clientX);

    const now = Date.now();
    const prev = lastTap.current;
    if (prev && now - prev.t < DOUBLE_TAP_MS && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 40) {
      clearTimeout(tapTimer.current);
      lastTap.current = null;
      toggleMagnify(e.clientX, e.clientY);
      return;
    }
    lastTap.current = { x: e.clientX, y: e.clientY, t: now };
    const x = e.clientX;
    tapTimer.current = window.setTimeout(() => {
      lastTap.current = null;
      singleTap(x);
    }, DOUBLE_TAP_MS);
  };

  /* Souris près d'un bord : les barres reviennent. */
  const onPointerMove = (e: ReactPointerEvent) => {
    if (e.pointerType === "mouse" && (e.clientY < 80 || e.clientY > window.innerHeight - 90)) setChrome(true);
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  };

  const hasPrevious = vertical ? chapter.number > 1 : page > 0 || chapter.number > 1;
  const hasNext = vertical ? !!next : page < total || !!next;
  const scale = magnified ? MAGNIFY : 1;
  const PrevIcon = rtl ? ChevronRight : ChevronLeft;
  const NextIcon = rtl ? ChevronLeft : ChevronRight;

  const chromeClass = "absolute inset-x-0 z-20 bg-black/90 backdrop-blur-[var(--blur-glass)] transition-transform duration-300 ease-ui";

  return (
    <div className="fixed inset-0 z-30 bg-black" onPointerMove={onPointerMove}>
      {/* --- Zone de lecture --- */}
      <main className="absolute inset-0">
        <div
          ref={scrollRef}
          onScroll={onScroll}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (pointer.current = null)}
          className="h-full overflow-auto overscroll-contain [container-type:size]"
          style={{ touchAction: !vertical && !magnified && zoom <= 100 ? "pinch-zoom" : "manipulation" }}
        >
          {vertical ? (
            <div className="flex w-max min-w-full flex-col items-center gap-4 px-4 pt-20 pb-6">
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
                  draggable={false}
                  className="h-auto max-w-none bg-bg-secondary select-none"
                  style={{
                    width: `calc(min(100cqw - 2rem, ${(VERTICAL_BASE_WIDTH * zoom) / 100}px) * ${scale})`,
                    aspectRatio: `${p.width} / ${p.height}`,
                  }}
                />
              ))}
              <div ref={endRef} className="w-full pb-24">
                <EndOfChapter
                  chapter={chapter.number}
                  next={next}
                  active={endVisible && !commentsOpen && !popoverOpen}
                  onNext={goNext}
                />
              </div>
            </div>
          ) : page === total ? (
            <div className="flex min-h-full items-center justify-center">
              <EndOfChapter
                chapter={chapter.number}
                next={next}
                active={!commentsOpen && !popoverOpen}
                onNext={goNext}
              />
            </div>
          ) : (
            <div className="flex min-h-full w-max min-w-full cursor-pointer p-4">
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
                    height: `calc((100cqh - 2rem) * ${(zoom / 100) * scale})`,
                    aspectRatio: `${pages[page].width} / ${pages[page].height}`,
                  }}
                />
              )}
              {/* Pages voisines chargées d'avance. */}
              <div hidden>
                {[pages[page + 1], pages[page - 1]].map(
                  (p) =>
                    // eslint-disable-next-line @next/next/no-img-element
                    p && <img key={p.index} src={p.url} alt="" />,
                )}
              </div>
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

      {/* --- Barre du haut (masquée pendant la lecture) --- */}
      <header
        onFocusCapture={() => setChrome(true)}
        className={cn(
          chromeClass,
          "top-0 flex h-16 items-center gap-3 border-b border-border px-3 sm:px-4",
          !showChrome && "-translate-y-full",
        )}
      >
        <Link
          href={arc ? arcHref(arc.slug) : CHAPTERS_PATH}
          aria-label="Retour aux chapitres"
          title="Retour aux chapitres"
          className={squareLink}
        >
          <ArrowLeft aria-hidden />
        </Link>
        <span aria-hidden className="h-8 w-px bg-border" />

        <div className="min-w-0 flex-1">
          {arc && (
            <p className="truncate pl-1 text-[0.6875rem] font-bold uppercase tracking-label text-accent">
              Arc {arc.number} · {arc.title}
            </p>
          )}
          <div className="flex items-center">
            <IconButton
              label="Chapitre précédent"
              icon={<ChevronLeft />}
              variant="ghost"
              shape="square"
              size="sm"
              disabled={chapter.number <= 1}
              onClick={() => goToChapter(chapter.number - 1)}
            />
            <Dropdown
              label="Chapitres"
              value={String(chapter.number)}
              onChange={(n) => goToChapter(Number(n))}
              menuClassName="w-64"
              items={Array.from({ length: manga.chapterCount }, (_, i) => {
                const n = manga.chapterCount - i;
                return {
                  value: String(n),
                  label: `Chapitre ${n}`,
                  checked: readChapters.has(n) && n !== chapter.number,
                };
              })}
            />
            <IconButton
              label="Chapitre suivant"
              icon={<ChevronRight />}
              variant="ghost"
              shape="square"
              size="sm"
              disabled={!next}
              onClick={goNext}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <BookmarkButton chapter={chapter.number} page={current + 1} onOpenChange={setPopoverOpen} />
          <IconButton
            label="Commentaires"
            icon={<MessageSquare />}
            variant="dark"
            shape="square"
            active={commentsOpen}
            onClick={() => setCommentsOpen(true)}
            className="max-sm:hidden"
          />
          <SettingsMenu
            prefs={{ mode: settings.mode, zoom }}
            onChange={updateSettings}
            fullscreen={fullscreen}
            onToggleFullscreen={toggleFullscreen}
            onOpenChange={setPopoverOpen}
          />
        </div>
      </header>

      {/* --- Barre du bas (masquée pendant la lecture) --- */}
      <footer
        onFocusCapture={() => setChrome(true)}
        className={cn(
          chromeClass,
          "bottom-0 flex items-center gap-3 border-t border-border px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:gap-6 sm:px-4",
          rtl && "flex-row-reverse",
          !showChrome && "translate-y-full",
        )}
      >
        <Button
          variant="dark"
          size="sm"
          uppercase
          leftIcon={rtl ? undefined : <PrevIcon aria-hidden className="size-4" />}
          rightIcon={rtl ? <PrevIcon aria-hidden className="size-4" /> : undefined}
          disabled={!hasPrevious}
          onClick={() => turn(-1)}
        >
          <span className="max-sm:sr-only">Précédent</span>
        </Button>

        <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
          <div dir={rtl ? "rtl" : undefined} className="flex w-full max-w-xl justify-center">
            <ProgressBar value={current + 1} max={total} size="thin" label="Progression du chapitre" />
          </div>
          <p className="label-tech text-text-muted tabular-nums" aria-live="polite">
            {ending ? "Fin du chapitre" : `Page ${current + 1} / ${total}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <IconButton
            label="Commentaires"
            icon={<MessageSquare />}
            variant="dark"
            shape="square"
            size="sm"
            onClick={() => setCommentsOpen(true)}
            className="sm:hidden"
          />
          <Button
            variant="primary-red"
            size="sm"
            uppercase
            leftIcon={rtl ? <NextIcon aria-hidden className="size-4" /> : undefined}
            rightIcon={rtl ? undefined : <NextIcon aria-hidden className="size-4" />}
            disabled={!hasNext}
            onClick={() => turn(1)}
          >
            <span className="max-sm:sr-only">Suivant</span>
          </Button>
        </div>
      </footer>

      <CommentsPanel open={commentsOpen} onClose={() => setCommentsOpen(false)} comments={comments} />
    </div>
  );
}
