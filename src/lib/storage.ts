"use client";

/**
 * Petit magasin en localStorage partagé par la progression, les marque-pages
 * et les statistiques. Les hooks qui s'en servent renvoient la valeur serveur
 * jusqu'à l'hydratation, puis se mettent à jour à chaque écriture, y compris
 * depuis un autre onglet.
 */

const EVENT = "oharabook:storage";

export function readStore<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStore(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Stockage plein ou désactivé : la lecture continue sans mémorisation.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeStore(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/** Instantanés mis en cache par valeur brute, pour rester stables entre deux rendus. */
const snapshots = new Map<string, { raw: string | null; value: unknown }>();
export function snapshotStore<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key);
  const hit = snapshots.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  const value = readStore(key, fallback);
  snapshots.set(key, { raw, value });
  return value;
}
