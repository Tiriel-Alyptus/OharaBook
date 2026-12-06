"use client";

/**
 * Progression de lecture et réglages de la liseuse, en localStorage.
 *
 * - Fonctions simples (getProgress, saveProgress…) pour les gestionnaires d'événements.
 * - Hooks (useProgress, useReadChapters…) pour l'affichage : ils renvoient
 *   la valeur serveur (`undefined`, `null` ou défaut) jusqu'à l'hydratation.
 */
import { useSyncExternalStore } from "react";
import { readStore, snapshotStore, subscribeStore, writeStore } from "./storage";
import type { ReadingProgress } from "./types";

const PROGRESS_KEY = "oharabook:progress";
const READ_KEY = "oharabook:read";
const SETTINGS_KEY = "oharabook:reader";

/** Défilement vertical, ou pages une à une de droite à gauche (sens manga) ou de gauche à droite. */
export type ReaderMode = "vertical" | "rtl" | "ltr";
export interface ReaderSettings {
  mode: ReaderMode;
  /** Zoom en pourcentage. */
  zoom: number;
}
export const DEFAULT_READER_SETTINGS: ReaderSettings = { mode: "vertical", zoom: 100 };

type ProgressMap = Record<string, ReadingProgress>;
type ReadMap = Record<string, number[]>;

const EMPTY_PROGRESS: ProgressMap = {};
const EMPTY_READ: ReadMap = {};

/* --- Progression --------------------------------------------------------- */

export function getProgress(mangaId: string): ReadingProgress | null {
  return readStore<ProgressMap>(PROGRESS_KEY, EMPTY_PROGRESS)[mangaId] ?? null;
}

/** Enregistre la position de lecture ; `updatedAt` vaut maintenant si absent. */
export function saveProgress(
  progress: Omit<ReadingProgress, "updatedAt"> & { updatedAt?: string },
) {
  const all = { ...readStore<ProgressMap>(PROGRESS_KEY, EMPTY_PROGRESS) };
  all[progress.mangaId] = { ...progress, updatedAt: progress.updatedAt ?? new Date().toISOString() };
  writeStore(PROGRESS_KEY, all);
}

/** `undefined` avant hydratation, `null` si la lecture n'a pas commencé. */
export function useProgress(mangaId: string): ReadingProgress | null | undefined {
  const map = useSyncExternalStore(
    subscribeStore,
    () => snapshotStore(PROGRESS_KEY, EMPTY_PROGRESS),
    () => undefined,
  );
  return map === undefined ? undefined : (map[mangaId] ?? null);
}

/* --- Chapitres lus -------------------------------------------------------- */

export function markChapterRead(mangaId: string, chapterNumber: number) {
  const all = readStore<ReadMap>(READ_KEY, EMPTY_READ);
  const list = all[mangaId] ?? [];
  if (list.includes(chapterNumber)) return;
  writeStore(READ_KEY, { ...all, [mangaId]: [...list, chapterNumber] });
}

const readSets = new WeakMap<number[], ReadonlySet<number>>();
const EMPTY_SET: ReadonlySet<number> = new Set();

/** Chapitres terminés (vide avant hydratation). */
export function useReadChapters(mangaId: string): ReadonlySet<number> {
  const list = useSyncExternalStore(
    subscribeStore,
    () => snapshotStore(READ_KEY, EMPTY_READ)[mangaId],
    () => undefined,
  );
  if (!list) return EMPTY_SET;
  let set = readSets.get(list);
  if (!set) readSets.set(list, (set = new Set(list)));
  return set;
}

/**
 * Chapitre le plus avancé atteint (lu ou en cours) : sert à dévoiler les
 * fiches sans spoiler. `undefined` avant hydratation, 0 sans lecture.
 */
export function useFurthestChapter(mangaId: string): number | undefined {
  const progress = useProgress(mangaId);
  const read = useReadChapters(mangaId);
  if (progress === undefined) return undefined;
  return Math.max(progress?.chapterNumber ?? 0, ...read);
}

/* --- Réglages de la liseuse (mode et zoom) ------------------------------- */

function normalize(settings: ReaderSettings): ReaderSettings {
  // Ancien mode « horizontal » : pages de gauche à droite.
  const mode = (settings.mode as string) === "horizontal" ? "ltr" : settings.mode;
  return mode === settings.mode ? settings : { ...settings, mode };
}

export function useReaderSettings(): [ReaderSettings, (patch: Partial<ReaderSettings>) => void] {
  const settings = normalize(
    useSyncExternalStore(
      subscribeStore,
      () => snapshotStore(SETTINGS_KEY, DEFAULT_READER_SETTINGS),
      () => DEFAULT_READER_SETTINGS,
    ),
  );
  const update = (patch: Partial<ReaderSettings>) =>
    writeStore(SETTINGS_KEY, { ...settings, ...patch });
  return [settings, update];
}
