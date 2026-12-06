import { cn } from "@/lib/cn";

type ProgressBarProps = {
  /** Valeur courante. */
  value: number;
  max?: number;
  size?: "thin" | "md";
  /** Nom accessible (ex. « Progression du chapitre »). */
  label: string;
  className?: string;
};

/** Barre de progression rouge sur rail gris. */
export function ProgressBar({ value, max = 100, size = "md", label, className }: ProgressBarProps) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={cn(
        "w-full overflow-hidden rounded-full bg-bg-input",
        size === "thin" ? "h-1" : "h-1.5",
        className,
      )}
    >
      <div
        className="h-full rounded-full bg-accent transition-[width] duration-300 ease-ui"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
