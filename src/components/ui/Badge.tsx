import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeVariant = "accent" | "dark" | "solid";

const variants: Record<BadgeVariant, string> = {
  /** Pilule à contour rouge : « TENDANCE ». */
  accent: "bg-bg-accent text-accent border border-border-accent hover:bg-bg-accent-hover",
  /** Sombre, posé sur une image : « CH. 128 ». */
  dark: "bg-overlay text-text-primary border border-border backdrop-blur-[var(--blur-glass)]",
  /** Rouge plein : « NOUVEAU ». */
  solid: "bg-accent text-text-primary",
};

type BadgeProps = {
  children: ReactNode;
  variant?: BadgeVariant;
  /** Ajoute un point qui pulse (animation `pulse-dot`). */
  dot?: boolean;
  icon?: ReactNode;
  className?: string;
};

/** Étiquette courte en petites majuscules. */
export function Badge({ children, variant = "accent", dot, icon, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.6875rem] font-bold uppercase tracking-label",
        "transition-colors duration-300 ease-ui",
        variants[variant],
        className,
      )}
    >
      {dot && <PulseDot />}
      {icon && <span aria-hidden className="[&>svg]:size-3">{icon}</span>}
      {children}
    </span>
  );
}

/** Point rouge qui pulse toutes les 2 s, pour signaler une nouveauté. */
export function PulseDot({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-2 rounded-full bg-accent animate-pulse-dot", className)}
    />
  );
}
