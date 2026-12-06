"use client";

import { useSyncExternalStore } from "react";

export const COLOR_TOKENS: { name: string; usage: string; extra?: boolean }[] = [
  { name: "--color-bg-primary", usage: "fond de page" },
  { name: "--color-bg-secondary", usage: "cartes, blocs" },
  { name: "--color-bg-input", usage: "champs, boutons secondaires" },
  { name: "--color-accent", usage: "couleur de marque" },
  { name: "--color-accent-hover", usage: "survol des éléments rouges" },
  { name: "--color-bg-accent", usage: "fonds de badges rouges" },
  { name: "--color-bg-accent-hover", usage: "survol de ces badges" },
  { name: "--color-text-primary", usage: "titres, texte principal" },
  { name: "--color-text-secondary", usage: "texte secondaire" },
  { name: "--color-text-muted", usage: "dates, métadonnées" },
  { name: "--color-border", usage: "bordures par défaut" },
  { name: "--color-border-hover", usage: "bordures au survol" },
  { name: "--color-border-accent", usage: "bordures rouges" },
  { name: "--color-text-description", usage: "descriptions longues (blanc 60 %)", extra: true },
  { name: "--color-bg-input-hover", usage: "verre dépoli au survol", extra: true },
  { name: "--color-border-glass", usage: "bordure du verre dépoli", extra: true },
  { name: "--color-bg-elevated", usage: "survol des lignes #161616", extra: true },
  { name: "--color-bg-elevated-hover", usage: "survol du bouton gris sombre", extra: true },
  { name: "--color-accent-deep", usage: "fin du dégradé bordeaux", extra: true },
  { name: "--color-overlay", usage: "voiles, fond de tiroir", extra: true },
];

const noopSubscribe = () => () => {};

/** Lit la valeur réelle de la variable CSS : aucune couleur n'est dupliquée ici. */
function TokenValue({ name }: { name: string }) {
  const value = useSyncExternalStore(
    noopSubscribe,
    () => getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
    () => "…",
  );
  return <>{value}</>;
}

export function Swatches() {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {COLOR_TOKENS.map((t) => (
        <li key={t.name} className="overflow-hidden rounded-card border border-border bg-bg-secondary">
          <div
            className="h-16 border-b border-border bg-[repeating-conic-gradient(var(--color-bg-elevated)_0%_25%,var(--color-bg-primary)_0%_50%)] bg-size-[16px_16px]"
          >
            <div className="h-full w-full" style={{ background: `var(${t.name})` }} />
          </div>
          <div className="space-y-0.5 p-3">
            <p className="font-mono text-xs font-semibold text-text-primary">
              {t.name}
              {t.extra && <span className="ml-1.5 text-accent">+</span>}
            </p>
            <p className="font-mono text-xs text-text-muted"><TokenValue name={t.name} /></p>
            <p className="text-xs text-text-secondary">{t.usage}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
