"use client";

/** Marque-pages posés sur une page précise, avec une note facultative. */
import { useSyncExternalStore } from "react";
import { readStore, snapshotStore, subscribeStore, writeStore } from "./storage";

const KEY = "oharabook:bookmarks";

export interface Bookmark {
  chapter: number;
  /** Page, à partir de 1. */
  page: number;
  note: string;
  createdAt: string;
}

const EMPTY: Bookmark[] = [];
const same = (b: Bookmark, chapter: number, page: number) => b.chapter === chapter && b.page === page;

export function addBookmark(chapter: number, page: number) {
  const all = readStore<Bookmark[]>(KEY, EMPTY);
  if (all.some((b) => same(b, chapter, page))) return;
  writeStore(KEY, [...all, { chapter, page, note: "", createdAt: new Date().toISOString() }]);
}

export function removeBookmark(chapter: number, page: number) {
  writeStore(KEY, readStore<Bookmark[]>(KEY, EMPTY).filter((b) => !same(b, chapter, page)));
}

export function setBookmarkNote(chapter: number, page: number, note: string) {
  writeStore(
    KEY,
    readStore<Bookmark[]>(KEY, EMPTY).map((b) => (same(b, chapter, page) ? { ...b, note } : b)),
  );
}

/** Marque-pages dans l'ordre de lecture ; `null` avant hydratation. */
export function useBookmarks(): Bookmark[] | null {
  const list = useSyncExternalStore(
    subscribeStore,
    () => snapshotStore(KEY, EMPTY),
    () => null,
  );
  return list;
}

export function findBookmark(list: Bookmark[] | null, chapter: number, page: number) {
  return list?.find((b) => same(b, chapter, page)) ?? null;
}

export function sortBookmarks(list: Bookmark[]) {
  return [...list].sort((a, b) => a.chapter - b.chapter || a.page - b.page);
}
