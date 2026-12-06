import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type SectionTitleProps = {
  children: ReactNode;
  as?: "h1" | "h2" | "h3";
  /** Lien à droite, en rouge (ex. « Tout voir »). */
  action?: { label: string; href: string };
  /** Contenu libre à droite (ex. flèches de carrousel). */
  aside?: ReactNode;
  className?: string;
  id?: string;
};

/** Titre de section précédé d'une barre verticale rouge de 4 px. */
export function SectionTitle({
  children,
  as: Tag = "h2",
  action,
  aside,
  className,
  id,
}: SectionTitleProps) {
  return (
    <div className={cn("flex items-center justify-between gap-4", className)}>
      <Tag id={id} className="flex items-center gap-3 text-2xl font-bold text-text-primary">
        <span aria-hidden className="h-6 w-1 shrink-0 rounded-full bg-accent" />
        {children}
      </Tag>
      {(action || aside) && (
        <div className="flex items-center gap-3">
          {aside}
          {action && (
            <Link
              href={action.href}
              className="text-sm font-semibold text-accent transition-colors duration-300 hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-accent rounded"
            >
              {action.label}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
