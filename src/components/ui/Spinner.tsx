import { cn } from "@/lib/cn";

type SpinnerProps = { size?: number; className?: string; label?: string };

/** Indicateur de chargement (animation `spin`). */
export function Spinner({ size = 20, className, label = "Chargement" }: SpinnerProps) {
  return (
    <span role="status" aria-label={label} className={cn("inline-flex", className)}>
      <span
        aria-hidden
        className="animate-spin rounded-full border-2 border-border-hover border-t-accent"
        style={{ width: size, height: size }}
      />
    </span>
  );
}
