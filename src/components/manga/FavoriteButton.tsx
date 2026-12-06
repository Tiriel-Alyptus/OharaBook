"use client";

import { Heart } from "lucide-react";
import { useSyncExternalStore } from "react";
import { IconButton } from "@/components/ui";
import { cn } from "@/lib/cn";

const KEY = "oharabook:favorites";
const listeners = new Set<() => void>();

function read(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Cœur dans un cercle. Favoris mémorisés en local (pas de compte pour l'instant). */
export function FavoriteButton({ slug, title }: { slug: string; title: string }) {
  const isFavorite = useSyncExternalStore(
    subscribe,
    () => read().includes(slug),
    () => false,
  );

  const toggle = () => {
    const current = read().filter((s) => s !== slug);
    localStorage.setItem(KEY, JSON.stringify(isFavorite ? current : [...current, slug]));
    listeners.forEach((l) => l());
  };

  return (
    <IconButton
      label={isFavorite ? `Retirer ${title} des favoris` : `Ajouter ${title} aux favoris`}
      icon={<Heart className={cn(isFavorite && "fill-current")} />}
      variant="glass"
      active={isFavorite}
      onClick={toggle}
    />
  );
}
