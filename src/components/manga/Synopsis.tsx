"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

/** Au-delà de ce nombre de caractères, le synopsis est replié sur téléphone (il ne tient pas sur quatre lignes). */
const FOLD_AFTER = 160;

/** Synopsis d'une fiche : replié sur quatre lignes avec « Lire la suite » sur téléphone, en entier dès `sm`. */
export function Synopsis({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > FOLD_AFTER;

  return (
    <div className="flex flex-col items-start gap-1">
      <p className={cn("max-w-3xl leading-relaxed text-text-description", long && !open && "line-clamp-4 sm:line-clamp-none")}>{text}</p>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="inline-flex min-h-9 cursor-pointer items-center text-sm font-semibold text-text-secondary underline decoration-border-hover underline-offset-4 transition-colors duration-300 hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:hidden"
        >
          {open ? "Réduire" : "Lire la suite"}
        </button>
      )}
    </div>
  );
}
