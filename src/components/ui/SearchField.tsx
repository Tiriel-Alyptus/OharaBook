import { Search } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/cn";

type SearchFieldProps = Omit<ComponentPropsWithoutRef<"input">, "type"> & {
  label?: string;
};

/** Recherche en pilule (icône loupe). */
export function SearchField({
  label = "Rechercher",
  placeholder = "Rechercher…",
  className,
  ...rest
}: SearchFieldProps) {
  return (
    <label
      className={cn(
        "group flex h-10 items-center gap-2 rounded-full border border-border bg-bg-input px-4",
        "backdrop-blur-[var(--blur-glass)] transition-all duration-300 ease-ui",
        "hover:border-border-hover focus-within:border-border-accent focus-within:bg-bg-input-hover",
        className,
      )}
    >
      <span className="sr-only">{label}</span>
      <Search aria-hidden className="size-4 shrink-0 text-text-muted group-focus-within:text-accent" />
      <input
        type="search"
        placeholder={placeholder}
        className="w-full min-w-0 bg-transparent text-sm text-text-primary placeholder:text-text-muted outline-none"
        {...rest}
      />
    </label>
  );
}
