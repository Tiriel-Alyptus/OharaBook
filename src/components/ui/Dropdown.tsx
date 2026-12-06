"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type DropdownItem = {
  value: string;
  label: ReactNode;
  /** Méta à droite (ex. date). */
  meta?: ReactNode;
  /** Affiche une coche (ex. chapitre déjà lu). */
  checked?: boolean;
  disabled?: boolean;
};

type DropdownProps = {
  items: DropdownItem[];
  value?: string;
  onChange: (value: string) => void;
  /** Contenu du déclencheur ; par défaut, le libellé de l'élément actif. */
  trigger?: ReactNode;
  /** Nom accessible de la liste. */
  label: string;
  align?: "left" | "right";
  className?: string;
  menuClassName?: string;
};

/**
 * Liste déroulante sombre. L'élément actif porte une barre rouge à gauche,
 * les éléments `checked` une coche. Navigation : flèches, Début/Fin, Entrée, Échap.
 */
export function Dropdown({
  items,
  value,
  onChange,
  trigger,
  label,
  align = "left",
  className,
  menuClassName,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const [focusIndex, setFocusIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const activeIndex = items.findIndex((i) => i.value === value);
  const current = items[activeIndex];

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  useEffect(() => {
    if (!open || focusIndex < 0) return;
    const el = listRef.current?.children[focusIndex] as HTMLElement | undefined;
    el?.focus();
    el?.scrollIntoView({ block: "nearest" });
  }, [open, focusIndex]);

  const openMenu = () => {
    setFocusIndex(activeIndex >= 0 ? activeIndex : 0);
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };
  const select = (item: DropdownItem) => {
    if (item.disabled) return;
    onChange(item.value);
    close();
  };

  const onListKey = (e: React.KeyboardEvent) => {
    const last = items.length - 1;
    if (e.key === "ArrowDown") setFocusIndex((i) => Math.min(last, i + 1));
    else if (e.key === "ArrowUp") setFocusIndex((i) => Math.max(0, i - 1));
    else if (e.key === "Home") setFocusIndex(0);
    else if (e.key === "End") setFocusIndex(last);
    else if (e.key === "Escape" || e.key === "Tab") close();
    else return;
    e.preventDefault();
  };

  return (
    <div ref={rootRef} className={cn("relative inline-block", className)}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            openMenu();
          }
        }}
        className="inline-flex items-center gap-1.5 rounded-button px-2 py-1 text-sm font-semibold text-text-primary transition-colors duration-300 hover:bg-bg-input focus-visible:outline-2 focus-visible:outline-accent cursor-pointer"
      >
        {trigger ?? current?.label ?? label}
        <ChevronDown
          aria-hidden
          className={cn("size-4 text-text-muted transition-transform duration-300", open && "rotate-180")}
        />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={label}
          onKeyDown={onListKey}
          className={cn(
            "absolute top-full z-40 mt-2 max-h-80 min-w-56 overflow-y-auto rounded-card border border-border bg-bg-secondary p-1.5 shadow-2xl animate-fade-in-zoom",
            align === "right" ? "right-0 origin-top-right" : "left-0 origin-top-left",
            menuClassName,
          )}
        >
          {items.map((item) => {
            const active = item.value === value;
            return (
              <li
                key={item.value}
                role="option"
                aria-selected={active}
                aria-disabled={item.disabled}
                tabIndex={-1}
                onClick={() => select(item)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    select(item);
                  }
                }}
                className={cn(
                  "relative flex cursor-pointer items-center gap-3 rounded-button py-2.5 pr-3 pl-4 text-sm outline-none transition-colors duration-300",
                  "hover:bg-bg-input focus:bg-bg-input",
                  active ? "bg-bg-accent text-text-primary font-semibold" : "text-text-secondary",
                  item.disabled && "opacity-40 cursor-not-allowed",
                )}
              >
                {active && (
                  <span aria-hidden className="absolute inset-y-1.5 left-0 w-1 rounded-full bg-accent" />
                )}
                <span className="flex-1 truncate">{item.label}</span>
                {item.meta && <span className="text-xs text-text-muted">{item.meta}</span>}
                {item.checked && (
                  <Check aria-label="Lu" className="size-4 shrink-0 text-accent" />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
