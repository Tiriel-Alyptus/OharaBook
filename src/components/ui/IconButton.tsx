import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type IconButtonVariant = "glass" | "dark" | "account" | "ghost";

const variants: Record<IconButtonVariant, string> = {
  /** Verre dépoli (flèches de carrousel, favori). */
  glass:
    "bg-bg-input text-text-primary border border-border-glass backdrop-blur-[var(--blur-glass)] hover:bg-bg-input-hover",
  /** Carré sombre de la liseuse. */
  dark: "bg-bg-secondary text-text-secondary border border-border hover:border-border-hover hover:text-text-primary",
  /** Bouton de compte rond à bordure rouge. */
  account:
    "bg-bg-accent text-text-primary border-2 border-accent hover:bg-bg-accent-hover",
  ghost: "bg-transparent text-text-secondary hover:bg-bg-input hover:text-text-primary",
};

type IconButtonProps = Omit<ComponentPropsWithoutRef<"button">, "children"> & {
  /** Obligatoire : un bouton icône doit avoir un nom accessible. */
  label: string;
  icon: ReactNode;
  variant?: IconButtonVariant;
  shape?: "round" | "square";
  size?: "sm" | "md" | "lg";
  /** État actif (ex. mode Vertical sélectionné) : fond et texte rouges. */
  active?: boolean;
};

const sizes = { sm: "size-8", md: "size-10", lg: "size-12" };

export function IconButton({
  label,
  icon,
  variant = "glass",
  shape = "round",
  size = "md",
  active,
  className,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={cn(
        "inline-flex shrink-0 items-center justify-center transition-all duration-300 ease-ui cursor-pointer",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        "disabled:opacity-40 disabled:cursor-not-allowed",
        shape === "round" ? "rounded-full" : "rounded-button",
        sizes[size],
        active ? "bg-bg-accent text-accent border border-border-accent" : variants[variant],
        className,
      )}
      {...rest}
    >
      <span aria-hidden className="[&>svg]:size-[1.15em] text-lg">
        {icon}
      </span>
    </button>
  );
}
