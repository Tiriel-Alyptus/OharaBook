import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Spinner } from "./Spinner";

export type ButtonVariant =
  | "primary-red"
  | "white"
  | "glass"
  | "outline-red"
  | "ghost"
  | "dark"
  | "gradient-red";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-button font-semibold " +
  "transition-all duration-300 ease-ui select-none cursor-pointer " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent " +
  "disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none";

const variants: Record<ButtonVariant, string> = {
  /** Rouge plein avec lueur : action principale. */
  "primary-red":
    "bg-accent text-text-primary shadow-glow hover:bg-accent-hover hover:shadow-glow-strong",
  /** Blanc plein, texte noir : « Lire Chapitre N ». */
  white: "bg-white text-black hover:bg-text-secondary",
  /** Verre dépoli : actions secondaires. */
  glass:
    "bg-bg-input text-text-primary border border-border-glass backdrop-blur-[var(--blur-glass)] hover:bg-bg-input-hover",
  /** Contour rouge. */
  "outline-red":
    "bg-transparent text-accent border border-accent hover:bg-bg-accent hover:text-text-primary",
  /** Discret, sans fond. */
  ghost: "bg-transparent text-text-secondary hover:bg-bg-input hover:text-text-primary",
  /** Gris sombre : « Premier chapitre », « Précédent ». */
  dark: "bg-bg-secondary text-text-primary border border-border hover:bg-bg-elevated-hover hover:border-border-hover",
  /** Dégradé rouge bordeaux avec lueur : « Dernier chapitre ». */
  "gradient-red":
    "bg-linear-to-br from-accent to-accent-deep text-text-primary shadow-glow hover:shadow-glow-strong hover:brightness-110",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-xs",
  md: "h-11 px-5 text-sm",
  lg: "h-13 px-7 text-base",
};

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  loading?: boolean;
  /** Texte en petites majuscules à tracking large (labels techniques). */
  uppercase?: boolean;
  /** Bouton bascule actif (ex. mode Vertical) : fond et texte rouges. */
  active?: boolean;
  className?: string;
  children?: ReactNode;
};

type ButtonAsButton = CommonProps &
  Omit<ComponentPropsWithoutRef<"button">, keyof CommonProps> & { href?: undefined };
type ButtonAsLink = CommonProps &
  Omit<ComponentPropsWithoutRef<typeof Link>, keyof CommonProps> & { href: string };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

export function buttonClasses({
  variant = "primary-red",
  size = "md",
  uppercase,
  active,
  className,
}: Pick<CommonProps, "variant" | "size" | "uppercase" | "active" | "className">) {
  return cn(
    base,
    active ? "bg-bg-accent text-accent border border-border-accent" : variants[variant],
    sizes[size],
    uppercase && "uppercase tracking-label font-bold",
    className,
  );
}

export function Button(props: ButtonProps) {
  const { variant, size, leftIcon, rightIcon, loading, uppercase, active, className, children, ...rest } =
    props;
  const classes = buttonClasses({ variant, size, uppercase, active, className });
  const content = (
    <>
      {loading ? <Spinner size={16} /> : leftIcon}
      {children}
      {rightIcon}
    </>
  );

  if (typeof rest.href === "string") {
    return (
      <Link {...(rest as Omit<ButtonAsLink, keyof CommonProps>)} className={classes}>
        {content}
      </Link>
    );
  }
  const buttonRest = rest as Omit<ButtonAsButton, keyof CommonProps>;
  return (
    <button
      type="button"
      {...buttonRest}
      disabled={buttonRest.disabled || loading}
      aria-busy={loading || undefined}
      aria-pressed={active}
      className={classes}
    >
      {content}
    </button>
  );
}
