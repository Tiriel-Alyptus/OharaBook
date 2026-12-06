"use client";

import { CircleCheck, CloudDownload, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button, IconButton } from "@/components/ui";
import { downloadArc, removeArc, useOfflineArcs, useOfflineSupport } from "@/lib/offline";

/** Télécharge un arc pour le lire sans connexion (masqué si le navigateur ne le permet pas). */
export function OfflineButton({ slug }: { slug: string }) {
  const supported = useOfflineSupport();
  const { saved, progress } = useOfflineArcs();
  const [failed, setFailed] = useState(false);
  if (!supported) return null;

  const running = progress.get(slug);
  if (running !== undefined) {
    return (
      <Button variant="glass" size="sm" loading disabled>
        Téléchargement {Math.round(running * 100)} %
      </Button>
    );
  }
  if (saved[slug]) {
    return (
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-sm text-text-secondary">
          <CircleCheck aria-hidden className="size-4 text-accent" />
          Disponible hors ligne
        </span>
        <IconButton
          label="Retirer l'arc du stockage hors ligne"
          icon={<Trash2 />}
          variant="ghost"
          size="sm"
          onClick={() => void removeArc(slug)}
        />
      </div>
    );
  }
  return (
    <Button
      variant="glass"
      size="sm"
      leftIcon={<CloudDownload className="size-4" />}
      onClick={() => {
        setFailed(false);
        downloadArc(slug).catch(() => setFailed(true));
      }}
    >
      {failed ? "Réessayer le téléchargement" : "Lire hors ligne"}
    </Button>
  );
}
