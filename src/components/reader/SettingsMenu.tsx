"use client";

import { Maximize, Minimize, Minus, Plus, Settings2 } from "lucide-react";
import { useId } from "react";
import { IconButton } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { ReaderMode, ReaderSettings } from "@/lib/progress";
import { usePopover } from "./usePopover";
import { ZOOM, clampZoom } from "./zoom";

type SettingsMenuProps = {
  prefs: ReaderSettings;
  onChange: (patch: Partial<ReaderSettings>) => void;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenChange?: (open: boolean) => void;
};

const MODES: { value: ReaderMode; label: string; hint: string }[] = [
  { value: "vertical", label: "Vertical", hint: "Défilement continu" },
  { value: "rtl", label: "Droite à gauche", hint: "Sens manga, page par page" },
  { value: "ltr", label: "Gauche à droite", hint: "Page par page" },
];

const row =
  "flex w-full cursor-pointer items-center gap-3 rounded-button px-3 text-left text-sm transition-colors duration-300 ease-ui " +
  "focus-visible:outline-2 focus-visible:outline-accent";

/** Un seul bouton pour le sens de lecture, le zoom et le plein écran. */
export function SettingsMenu({ prefs, onChange, fullscreen, onToggleFullscreen, onOpenChange }: SettingsMenuProps) {
  const { open, setOpen, rootRef } = usePopover(onOpenChange);
  const panelId = useId();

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
        onClick={() => setOpen(!open)}
      />
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Réglages de lecture"
          className="absolute top-full right-0 z-40 mt-2 w-72 origin-top-right space-y-4 rounded-card border border-border bg-bg-secondary p-4 shadow-2xl animate-fade-in-zoom"
        >
          <div className="space-y-2">
            <p className="label-tech text-text-muted">Sens de lecture</p>
            <div role="radiogroup" aria-label="Sens de lecture" className="space-y-1 rounded-button bg-black p-1">
              {MODES.map((m) => {
                const active = prefs.mode === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChange({ mode: m.value })}
                    className={cn(
                      row,
                      "flex-col items-start gap-0 rounded-[9px] py-2",
                      active ? "bg-bg-accent" : "hover:bg-bg-input",
                    )}
                  >
                    <span className={cn("font-semibold", active ? "text-accent" : "text-text-primary")}>{m.label}</span>
                    <span className="text-xs text-text-muted">{m.hint}</span>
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
            <p className="text-xs text-text-muted">Sur écran tactile, touche deux fois une page pour l&apos;agrandir.</p>
          </div>

          <button
            type="button"
            onClick={onToggleFullscreen}
            className={cn(row, "h-10 font-semibold text-text-secondary hover:bg-bg-input hover:text-text-primary")}
          >
            {fullscreen ? <Minimize aria-hidden className="size-4" /> : <Maximize aria-hidden className="size-4" />}
            {fullscreen ? "Quitter le plein écran" : "Plein écran"}
          </button>
        </div>
      )}
    </div>
  );
}
