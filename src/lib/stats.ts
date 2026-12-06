"use client";

/**
 * Statistiques de lecture : temps passé dans la liseuse, jour par jour
 * (date locale AAAA-MM-JJ → secondes). Un jour présent compte dans la série.
 */
import { useEffect, useSyncExternalStore } from "react";
import { readStore, snapshotStore, subscribeStore, writeStore } from "./storage";

const KEY = "oharabook:stats";
/** Pas du chronomètre. */
const TICK_S = 15;
/** Sans geste pendant ce délai, la lecture est considérée en pause. */
const IDLE_MS = 90_000;

type Days = Record<string, number>;
const EMPTY: Days = {};

const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function addReadingTime(seconds: number) {
  const days = readStore<Days>(KEY, EMPTY);
  const today = dayKey(new Date());
  writeStore(KEY, { ...days, [today]: (days[today] ?? 0) + seconds });
}

/** Chronomètre de la liseuse : compte le temps tant que l'onglet est visible et actif. */
export function useReadingTimer() {
  useEffect(() => {
    let last = Date.now();
    const touch = () => (last = Date.now());
    const events = ["scroll", "pointerdown", "keydown", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, touch, { passive: true, capture: true }));
    addReadingTime(0); // La visite compte pour la série du jour.
    const id = setInterval(() => {
      if (document.visibilityState === "visible" && Date.now() - last < IDLE_MS) addReadingTime(TICK_S);
    }, TICK_S * 1000);
    return () => {
      clearInterval(id);
      events.forEach((e) => window.removeEventListener(e, touch, { capture: true }));
    };
  }, []);
}

export interface ReadingStats {
  /** Temps total, en secondes. */
  seconds: number;
  /** Jours consécutifs jusqu'à aujourd'hui (ou hier). */
  streak: number;
  bestStreak: number;
}

function compute(days: Days): ReadingStats {
  const keys = new Set(Object.keys(days));
  const seconds = Object.values(days).reduce((a, b) => a + b, 0);

  let bestStreak = 0;
  for (const key of keys) {
    const d = new Date(`${key}T12:00:00`);
    d.setDate(d.getDate() - 1);
    if (keys.has(dayKey(d))) continue; // Pas le début d'une série.
    let run = 0;
    const cur = new Date(`${key}T12:00:00`);
    while (keys.has(dayKey(cur))) {
      run++;
      cur.setDate(cur.getDate() + 1);
    }
    bestStreak = Math.max(bestStreak, run);
  }

  const cur = new Date();
  if (!keys.has(dayKey(cur))) cur.setDate(cur.getDate() - 1);
  let streak = 0;
  while (keys.has(dayKey(cur))) {
    streak++;
    cur.setDate(cur.getDate() - 1);
  }
  return { seconds, streak, bestStreak };
}

const cache = new WeakMap<Days, ReadingStats>();

/** `null` avant hydratation. */
export function useReadingStats(): ReadingStats | null {
  const days = useSyncExternalStore(
    subscribeStore,
    () => snapshotStore(KEY, EMPTY),
    () => null,
  );
  if (!days) return null;
  let stats = cache.get(days);
  if (!stats) cache.set(days, (stats = compute(days)));
  return stats;
}
