"use client";

/**
 * Progression de lecture et réglages de la liseuse, en localStorage.
 *
 * - Fonctions simples (getProgress, saveProgress, getContinueReading…) pour les
 *   gestionnaires d'événements.
 * - Hooks (useProgress, useContinueReading…) pour l'affichage : ils renvoient
 *   la valeur serveur (`null` ou défaut) jusqu'à l'hydratation, puis se mettent
 *   à jour à chaque écriture, y compris depuis un autre onglet.
 */
import { useMemo, useSyncExternalStore } from "react";
import type { ReadingProgress } from "./types";

const PROGRESS_KEY = "oharabook:progress";
const READ_KEY = "oharabook:read";
const SETTINGS_KEY = "oharabook:reader";
const EVENT = "oharabook:storage";

export type ReaderMode = "vertical" | "horizontal";
export interface ReaderSettings {
  mode: ReaderMode;
  /** Zoom en pourcentage. */
  zoom: number;
}
export const DEFAULT_READER_SETTINGS: ReaderSettings = { mode: "vertical", zoom: 100 };

type ProgressMap = Record<string, ReadingProgress>;
type ReadMap = Record<string, number[]>;

/* --- Stockage ------------------------------------------------------------ */

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Stockage plein ou désactivé : la lecture continue sans mémorisation.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/** Instantanés mis en cache par valeur brute, pour rester stables entre deux rendus. */
const snapshots = new Map<string, { raw: string | null; value: unknown }>();
function snapshot<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key);
  const hit = snapshots.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  const value = read(key, fallback);
  snapshots.set(key, { raw, value });
  return value;
}

const EMPTY_PROGRESS: ProgressMap = {};
const EMPTY_READ: ReadMap = {};

function sortByRecent(map: ProgressMap) {
  return Object.values(map).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/* --- Progression --------------------------------------------------------- */

export function getProgress(mangaId: string): ReadingProgress | null {
  return read<ProgressMap>(PROGRESS_KEY, EMPTY_PROGRESS)[mangaId] ?? null;
}

/** Enregistre la position de lecture ; `updatedAt` vaut maintenant si absent. */
export function saveProgress(
  progress: Omit<ReadingProgress, "updatedAt"> & { updatedAt?: string },
) {
  const all = { ...read<ProgressMap>(PROGRESS_KEY, EMPTY_PROGRESS) };
  all[progress.mangaId] = { ...progress, updatedAt: progress.updatedAt ?? new Date().toISOString() };
  write(PROGRESS_KEY, all);
}

/** Lectures en cours, de la plus récente à la plus ancienne. */
export function getContinueReading(limit?: number): ReadingProgress[] {
  return sortByRecent(read<ProgressMap>(PROGRESS_KEY, EMPTY_PROGRESS)).slice(0, limit);
}

/** `undefined` avant hydratation, `null` si le manga n'a pas été commencé. */
export function useProgress(mangaId: string): ReadingProgress | null | undefined {
  const map = useSyncExternalStore(
    subscribe,
    () => snapshot(PROGRESS_KEY, EMPTY_PROGRESS),
    () => undefined,
  );
  return map === undefined ? undefined : (map[mangaId] ?? null);
}

/** `null` avant hydratation. */
export function useContinueReading(limit?: number): ReadingProgress[] | null {
  const map = useSyncExternalStore(
    subscribe,
    () => snapshot(PROGRESS_KEY, EMPTY_PROGRESS),
    () => null,
  );
  return map === null ? null : sortByRecent(map).slice(0, limit);
}

/* --- Chapitres lus (coches du sélecteur de chapitre) --------------------- */

export function markChapterRead(mangaId: string, chapterNumber: number) {
  const all = read<ReadMap>(READ_KEY, EMPTY_READ);
  const list = all[mangaId] ?? [];
  if (list.includes(chapterNumber)) return;
  write(READ_KEY, { ...all, [mangaId]: [...list, chapterNumber] });
}

/** Coche ou décoche plusieurs chapitres d'un coup (ex. « marquer l'arc comme lu »). */
export function setChaptersRead(mangaId: string, chapterNumbers: readonly number[], isRead: boolean) {
  const all = read<ReadMap>(READ_KEY, EMPTY_READ);
  const current = new Set(all[mangaId] ?? []);
  for (const n of chapterNumbers) {
    if (isRead) current.add(n);
    else current.delete(n);
  }
  write(READ_KEY, { ...all, [mangaId]: [...current].sort((a, b) => a - b) });
}

const EMPTY_LIST: number[] = [];

export function useReadChapters(mangaId: string): ReadonlySet<number> {
  const list = useSyncExternalStore(
    subscribe,
    () => snapshot(READ_KEY, EMPTY_READ)[mangaId] ?? EMPTY_LIST,
    () => EMPTY_LIST,
  );
  // `list` garde la même référence tant que le stockage ne change pas : le Set reste stable.
  return useMemo(() => new Set(list), [list]);
}

/* --- Réglages de la liseuse (mode et zoom) ------------------------------- */

export function useReaderSettings(): [ReaderSettings, (patch: Partial<ReaderSettings>) => void] {
  const settings = useSyncExternalStore(
    subscribe,
    () => snapshot(SETTINGS_KEY, DEFAULT_READER_SETTINGS),
    () => DEFAULT_READER_SETTINGS,
  );
  const update = (patch: Partial<ReaderSettings>) =>
    write(SETTINGS_KEY, { ...settings, ...patch });
  return [settings, update];
}
