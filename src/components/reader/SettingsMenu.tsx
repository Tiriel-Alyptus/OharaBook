"use client";

import { Maximize, Minimize, Minus, Plus, Settings2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { IconButton } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { ReaderSettings } from "@/lib/progress";
import { ZOOM, clampZoom } from "./zoom";

type ReaderPrefs = ReaderSettings;

type SettingsMenuProps = {
  prefs: ReaderPrefs;
  onChange: (patch: Partial<ReaderPrefs>) => void;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
};

const MODES: { value: ReaderPrefs["mode"]; label: string }[] = [
  { value: "vertical", label: "Vertical" },
  { value: "horizontal", label: "Horizontal" },
];

/** Un seul bouton pour le mode de lecture, le zoom et le plein écran. */
export function SettingsMenu({ prefs, onChange, fullscreen, onToggleFullscreen }: SettingsMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <IconButton
        label="Réglages de lecture"
        icon={<Settings2 />}
        variant="dark"
        shape="square"
        active={open}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      />
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Réglages de lecture"
          className="absolute top-full right-0 z-40 mt-2 w-64 origin-top-right space-y-4 rounded-card border border-border bg-bg-secondary p-4 shadow-2xl animate-fade-in-zoom"
        >
          <div className="space-y-2">
            <p className="label-tech text-text-muted">Mode</p>
            <div className="grid grid-cols-2 gap-1 rounded-button bg-black p-1">
              {MODES.map((m) => {
                const active = prefs.mode === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ mode: m.value })}
                    className={cn(
                      "h-9 cursor-pointer rounded-[9px] text-sm font-semibold transition-colors duration-300 ease-ui",
                      "focus-visible:outline-2 focus-visible:outline-accent",
                      active
                        ? "bg-bg-accent text-accent"
                        : "text-text-secondary hover:bg-bg-input hover:text-text-primary",
                    )}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <p className="label-tech text-text-muted">Zoom</p>
            <div className="flex items-center justify-between rounded-button bg-black p-1">
              <IconButton
                label="Réduire"
                icon={<Minus />}
                variant="ghost"
                shape="square"
                size="sm"
                disabled={prefs.zoom <= ZOOM.min}
                onClick={() => onChange({ zoom: clampZoom(prefs.zoom - ZOOM.step) })}
              />
              <button
                type="button"
                title="Réinitialiser le zoom"
                onClick={() => onChange({ zoom: ZOOM.default })}
                className="cursor-pointer rounded-md px-2 text-sm font-bold tabular-nums text-text-primary hover:text-accent"
              >
                {prefs.zoom} %
              </button>
              <IconButton
                label="Agrandir"
                icon={<Plus />}
                variant="ghost"
                shape="square"
                size="sm"
                disabled={prefs.zoom >= ZOOM.max}
                onClick={() => onChange({ zoom: clampZoom(prefs.zoom + ZOOM.step) })}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleFullscreen}
            className="flex h-10 w-full cursor-pointer items-center gap-3 rounded-button px-3 text-sm font-semibold text-text-secondary transition-colors duration-300 hover:bg-bg-input hover:text-text-primary focus-visible:outline-2 focus-visible:outline-accent"
          >
            {fullscreen ? <Minimize aria-hidden className="size-4" /> : <Maximize aria-hidden className="size-4" />}
            {fullscreen ? "Quitter le plein écran" : "Plein écran"}
          </button>
        </div>
      )}
    </div>
  );
}
