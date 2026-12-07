"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Suit une media query (ex. `(max-width: 1023px)`). Côté serveur, ou avant l'hydratation, renvoie `fallback` :
 * à n'utiliser que là où l'écart d'un premier rendu est sans conséquence (composants chargés côté navigateur).
 */
export function useMediaQuery(query: string, fallback = false): boolean {
  const subscribe = useCallback(
    (notify: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => fallback,
  );
}
