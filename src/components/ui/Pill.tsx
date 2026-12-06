import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type PillVariant = "default" | "accent" | "count";

const variants: Record<PillVariant, string> = {
  /** Pastille neutre : auteur, genre. */
  default: "bg-bg-input text-text-secondary border border-border",
  /** Contour rouge : statut « En cours ». */
  accent: "bg-transparent text-accent border border-accent",
  /** Compteur compact : « 248 ». */
  count: "bg-bg-accent text-accent border border-border-accent font-bold tabular-nums",
};

type PillProps = {
  children: ReactNode;
  variant?: PillVariant;
  icon?: ReactNode;
  className?: string;
};

/** Pastille d'information (casse normale, contrairement à Badge). */
export function Pill({ children, variant = "default", icon, className }: PillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium",
        variants[variant],
        className,
      )}
    >
      {icon && <span aria-hidden className="[&>svg]:size-4">{icon}</span>}
      {children}
    </span>
  );
}
