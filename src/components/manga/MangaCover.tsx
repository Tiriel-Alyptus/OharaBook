"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/cn";

type MangaCoverProps = {
  title: string;
  src?: string;
  /** Tailles pour next/image (attribut `sizes`). */
  sizes?: string;
  priority?: boolean;
  className?: string;
};

/**
 * Couverture au ratio 2:3. Sans image, affiche un placeholder sombre
 * avec l'initiale du titre (aucune image protégée dans le projet).
 * Même repli si l'image ne charge pas.
 */
export function MangaCover({ title, src, sizes = "240px", priority, className }: MangaCoverProps) {
  const [failed, setFailed] = useState(false);
  return (
    <div
      className={cn(
        "relative aspect-[2/3] overflow-hidden rounded-cover border border-border",
        "bg-linear-to-br from-accent-deep via-bg-secondary to-bg-primary",
        className,
      )}
    >
      {src && !failed ? (
        <Image
          src={src}
          alt={`Couverture de ${title}`}
          fill
          sizes={sizes}
          priority={priority}
          unoptimized
          onError={() => setFailed(true)}
          className="object-cover"
        />
      ) : (
        <span
          role="img"
          aria-label={`Couverture de ${title}`}
          className="absolute inset-0 grid place-items-center text-6xl font-black text-text-primary/20"
        >
          {title.charAt(0)}
        </span>
      )}
    </div>
  );
}
