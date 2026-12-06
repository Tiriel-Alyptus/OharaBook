import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type CardVariant = "default" | "interactive" | "block";

const variants: Record<CardVariant, string> = {
  /** Carte standard : #161616, rayon 16 px. */
  default: "rounded-card bg-bg-secondary border border-border",
  /** Carte cliquable : bordure et fond qui réagissent au survol. */
  interactive:
    "rounded-card bg-bg-secondary border border-border transition-all duration-300 ease-ui hover:border-border-hover hover:bg-bg-elevated",
  /** Grand bloc très arrondi avec halo rouge (catalogue, en-tête de fiche). */
  block: "rounded-block bg-bg-secondary border border-border halo-accent",
};

type CardProps<T extends ElementType> = {
  as?: T;
  variant?: CardVariant;
  /** Désactive le halo sur un bloc. */
  noHalo?: boolean;
  className?: string;
  children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "className" | "children">;

export function Card<T extends ElementType = "div">({
  as,
  variant = "default",
  noHalo,
  className,
  children,
  ...rest
}: CardProps<T>) {
  const Tag = (as ?? "div") as ElementType;
  return (
    <Tag
      className={cn(variants[variant], noHalo && "[&::before]:hidden", className)}
      {...rest}
    >
      {children}
    </Tag>
  );
}
