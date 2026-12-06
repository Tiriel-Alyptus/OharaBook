"use client";

import Link from "next/link";
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from "pdfjs-dist";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Reader } from "@/components/reader/Reader";
import { Spinner, buttonClasses } from "@/components/ui";
import {
  libraryFileHref,
  librarySeriesHref,
  libraryVolumeHref,
  localSeriesId,
} from "@/lib/routes";
import type { Chapter, Page } from "@/lib/types";

type LocalReaderProps = {
  series: { slug: string; title: string };
  /** Numéros de tous les tomes de la série, dans l'ordre. */
  volumes: number[];
  volume: number;
  /** Taille du PDF en octets : permet à pdf.js de ne lire que les morceaux utiles. */
  size: number;
  /** Page demandée (à partir de 1, paramètre ?page=), ou `null`. */
  requestedPage: number | null;
};

/** Largeur des pages rendues, en pixels : nette jusqu'au zoom 200 %. */
const RENDER_WIDTH = 1600;
const MAX_SCALE = 4;
const JPEG_QUALITY = 0.9;
/**
 * Taille d'un morceau de PDF demandé au serveur. Petite exprès : pdf.js lit le
 * dictionnaire de chaque page à l'ouverture, souvent éparpillés dans le fichier ;
 * des morceaux contigus sont de toute façon regroupés en une seule requête.
 */
const RANGE_CHUNK = 64 * 1024;

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; doc: PDFDocumentProxy; pages: Page[] };

/**
 * Liseuse d'un tome PDF de la bibliothèque locale.
 * Le PDF est lu par morceaux (pdf.js et requêtes partielles) et chaque page est
 * rendue à la demande en image, autour de la page courante. Rien n'est stocké :
 * les images n'existent qu'en mémoire, le temps de la lecture.
 */
export function LocalReader({ series, volumes, volume, size, requestedPage }: LocalReaderProps) {
  const [state, setState] = useState<State>({ status: "loading" });
  const docRef = useRef<PDFDocumentProxy | null>(null);
  const urls = useRef(new Map<number, string>());
  const queue = useRef<number[]>([]);
  const busy = useRef(false);

  /* Ouverture du PDF : nombre de pages et format de la première, appliqué à toutes en attendant. */
  useEffect(() => {
    let cancelled = false;
    const rendered = urls.current;
    const aborter = new AbortController();
    let loadingTask: PDFDocumentLoadingTask | null = null;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString();
        if (cancelled) return;
        // Lecture par petits morceaux (en-tête Range) : seuls les octets utiles sont
        // transférés, même pour un tome de plusieurs centaines de Mo.
        const url = libraryFileHref(series.slug, volume);
        const transport = new (class extends pdfjs.PDFDataRangeTransport {
          requestDataRange(begin: number, end: number) {
            fetch(url, { headers: { Range: `bytes=${begin}-${end - 1}` }, signal: aborter.signal })
              .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.arrayBuffer();
              })
              .then((buffer) => this.onDataRange(begin, new Uint8Array(buffer)))
              .catch(() => {
                // Tome fermé, ou serveur arrêté : la page reste en préparation.
              });
          }
        })(size, null);
        loadingTask = pdfjs.getDocument({
          range: transport,
          disableAutoFetch: true,
          rangeChunkSize: RANGE_CHUNK,
        });
        const doc = await loadingTask.promise;
        if (cancelled) return;
        docRef.current = doc;
        const first = (await doc.getPage(1)).getViewport({ scale: 1 });
        const pages = Array.from({ length: doc.numPages }, (_, i) => ({
          index: i + 1,
          url: "",
          width: Math.round(first.width),
          height: Math.round(first.height),
        }));
        if (!cancelled) setState({ status: "ready", doc, pages });
      } catch {
        if (!cancelled) setState({ status: "error" });
      }
    })();
    return () => {
      cancelled = true;
      aborter.abort();
      queue.current = [];
      void loadingTask?.destroy();
      docRef.current = null;
      rendered.forEach((url) => URL.revokeObjectURL(url));
      rendered.clear();
    };
  }, [series.slug, volume, size]);

  const renderPage = useCallback(async (doc: PDFDocumentProxy, index: number) => {
    const page = await doc.getPage(index + 1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(RENDER_WIDTH / base.width, MAX_SCALE) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await page.render({ canvas, viewport }).promise;
    page.cleanup();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
    );
    canvas.width = canvas.height = 0;
    if (!blob) throw new Error("Rendu impossible");
    return { url: URL.createObjectURL(blob), width: Math.round(base.width), height: Math.round(base.height) };
  }, []);

  /* Une page à la fois, la plus urgente d'abord ; une demande plus récente remplace la file. */
  const pump = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      let index: number | undefined;
      while ((index = queue.current.shift()) !== undefined) {
        const doc = docRef.current;
        if (!doc || urls.current.has(index)) continue;
        try {
          const result = await renderPage(doc, index);
          if (docRef.current !== doc) {
            URL.revokeObjectURL(result.url);
            continue;
          }
          urls.current.set(index, result.url);
          const i = index;
          setState((s) =>
            s.status === "ready"
              ? { ...s, pages: s.pages.map((p, n) => (n === i ? { ...p, ...result } : p)) }
              : s,
          );
        } catch {
          // Document fermé ou page illisible : la page garde son emplacement vide.
        }
      }
    } finally {
      busy.current = false;
    }
  }, [renderPage]);

  const onNeedPages = useCallback(
    (indices: number[]) => {
      queue.current = indices.filter((i) => !urls.current.has(i));
      void pump();
    },
    [pump],
  );

  const mangaId = localSeriesId(series.slug);
  const chapters = useMemo<Chapter[]>(
    () =>
      volumes.map((n) => ({
        id: `${mangaId}-t${n}`,
        mangaId,
        number: n,
        title: `Tome ${n}`,
        publishedAt: "",
        pageCount: 0,
      })),
    [volumes, mangaId],
  );
  const chapterHref = useCallback((n: number) => libraryVolumeHref(series.slug, n), [series.slug]);

  if (state.status !== "ready") {
    return (
      <div className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-6 bg-black text-center">
        {state.status === "loading" ? (
          <Spinner size={28} label="Ouverture du tome" />
        ) : (
          <>
            <p className="text-text-secondary">Impossible d&apos;ouvrir ce tome.</p>
            <Link href={librarySeriesHref(series.slug)} className={buttonClasses({ variant: "dark", size: "sm" })}>
              Retour à la série
            </Link>
          </>
        )}
      </div>
    );
  }

  const total = state.pages.length;
  const initialPage = requestedPage ? Math.min(Math.max(requestedPage, 1), total) - 1 : 0;
  const chapter = chapters.find((c) => c.number === volume) ?? chapters[0];

  return (
    <Reader
      manga={{ id: mangaId, slug: series.slug, title: series.title }}
      chapter={{ ...chapter, pageCount: total }}
      chapters={chapters}
      pages={state.pages}
      initialPage={initialPage}
      backHref={librarySeriesHref(series.slug)}
      chapterHref={chapterHref}
      unitLabel="Tome"
      onNeedPages={onNeedPages}
    />
  );
}
