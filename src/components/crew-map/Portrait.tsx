"use client";

import { useState } from "react";
import { portraitUrl } from "@/data/crew-map";
import { cn } from "@/lib/cn";
import { initials } from "./three-utils";

interface PortraitProps {
  id: string;
  name: string;
  /** Couleur de l'anneau (en général celle de la position du personnage envers l'équipage). */
  color: string;
  /** Taille et texte des initiales de repli, en classes Tailwind (ex. `size-10 text-xs`). */
  className?: string;
  /** Halo lumineux de la couleur de l'anneau. */
  glow?: boolean;
}

/** Portrait rond d'un personnage, ses initiales si l'image est introuvable, cerclé de `color`. */
export function Portrait({ id, name, color, className, glow = true }: PortraitProps) {
  const [missing, setMissing] = useState<string | null>(null);
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full border-2 bg-bg-primary font-bold text-text-primary",
        className,
      )}
      style={{ borderColor: color, boxShadow: glow ? `0 0 14px ${color}55` : undefined }}
    >
      {missing === id ? (
        initials(name)
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={portraitUrl(id)}
          alt=""
          width={96}
          height={96}
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setMissing(id)}
          className="size-full object-cover"
        />
      )}
    </span>
  );
}
