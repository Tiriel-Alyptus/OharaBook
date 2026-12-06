"use client";

/**
 * Lecture hors ligne par arc. Les pages et images d'un arc sont rangées dans
 * un cache dédié (Cache API) ; le service worker (public/sw.js) les sert quand
 * le réseau manque. Disponible seulement en production et en contexte sécurisé
 * (HTTPS ou localhost), là où le service worker est enregistré.
 */
import { useSyncExternalStore } from "react";
import { readStore, snapshotStore, subscribeStore, writeStore } from "./storage";

const KEY = "oharabook:offline";
const CACHE_PREFIX = "ohara-arc-";
const BATCH = 6;

type Saved = Record<string, { savedAt: string; count: number }>;
const EMPTY: Saved = {};

/* Téléchargements en cours (en mémoire, survivent à la navigation côté client). */
const running = new Map<string, number>();
const listeners = new Set<() => void>();
let runningSnapshot: ReadonlyMap<string, number> = new Map();
const emit = () => {
  runningSnapshot = new Map(running);
  listeners.forEach((l) => l());
};

export const offlineSupported = () =>
  process.env.NODE_ENV === "production" &&
  typeof window !== "undefined" &&
  window.isSecureContext &&
  "serviceWorker" in navigator &&
  "caches" in window;

/** `undefined` avant hydratation. */
export function useOfflineSupport(): boolean | undefined {
  return useSyncExternalStore(
    () => () => {},
    offlineSupported,
    () => undefined,
  );
}

/** Arcs disponibles hors ligne, et avancement (0 à 1) de ceux en cours. */
export function useOfflineArcs() {
  const saved = useSyncExternalStore(subscribeStore, () => snapshotStore(KEY, EMPTY), () => EMPTY);
  const progress = useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => runningSnapshot,
    () => runningSnapshot,
  );
  return { saved, progress };
}

/** Fichiers JS et CSS référencés par une page HTML, pour l'afficher sans réseau. */
function assetsOf(html: string) {
  return [...html.matchAll(/\/_next\/static\/[^"'\s)\\]+/g)].map((m) => m[0]);
}

export async function downloadArc(slug: string) {
  if (running.has(slug)) return;
  running.set(slug, 0);
  emit();
  try {
    const res = await fetch(`/hors-ligne/${slug}`);
    if (!res.ok) throw new Error("Arc introuvable");
    const urls: string[] = await res.json();
    const cache = await caches.open(CACHE_PREFIX + slug);
    const queue = [...urls];
    const seen = new Set(urls);
    let done = 0;
    while (queue.length) {
      await Promise.all(
        queue.splice(0, BATCH).map(async (url) => {
          const r = await fetch(url, { credentials: "same-origin" });
          if (!r.ok) throw new Error(`Échec : ${url}`);
          if (r.headers.get("content-type")?.includes("text/html")) {
            for (const asset of assetsOf(await r.clone().text())) {
              if (!seen.has(asset)) {
                seen.add(asset);
                queue.push(asset);
              }
            }
          }
          await cache.put(url, r);
          done++;
        }),
      );
      running.set(slug, done / seen.size);
      emit();
    }
    writeStore(KEY, { ...readStore(KEY, EMPTY), [slug]: { savedAt: new Date().toISOString(), count: done } });
  } catch (error) {
    await caches.delete(CACHE_PREFIX + slug);
    throw error;
  } finally {
    running.delete(slug);
    emit();
  }
}

export async function removeArc(slug: string) {
  await caches.delete(CACHE_PREFIX + slug);
  const saved = { ...readStore(KEY, EMPTY) };
  delete saved[slug];
  writeStore(KEY, saved);
}
