"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/cn";

type MangaCoverProps = {
  title: string;
  src?: string;
  /** Tailles pour next/image (attribut `sizes`). */
  sizes: string;
  priority?: boolean;
  /** Texte alternatif ; vide par défaut quand le titre est déjà écrit à côté. */
  alt?: string;
  className?: string;
};

/**
 * Image de couverture qui remplit son parent (positionné, avec son propre cadre).
 * Sans image, ou si elle ne charge pas, affiche un dégradé tiré des tokens
 * avec l'initiale du titre (aucune image protégée dans le projet).
 */
export function MangaCover({ title, src, sizes, priority, alt = "", className }: MangaCoverProps) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        onError={() => setFailed(true)}
        className={cn("object-cover", className)}
      />
    );
  }
  return (
    <div
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={cn(
        "absolute inset-0 grid place-items-center bg-linear-to-br from-accent-deep via-bg-secondary to-bg-primary",
        className,
      )}
    >
      <span className="text-5xl font-black text-text-primary/10">{title.charAt(0)}</span>
    </div>
  );
}
