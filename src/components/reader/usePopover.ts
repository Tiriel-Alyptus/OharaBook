"use client";

import { useEffect, useRef, useState } from "react";

/** Ouverture d'un petit panneau : fermeture au clic extérieur et à Échap. */
export function usePopover(onOpenChange?: (open: boolean) => void) {
  const [open, setOpenState] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const callback = useRef(onOpenChange);
  useEffect(() => {
    callback.current = onOpenChange;
  });

  const setOpen = (value: boolean) => {
    setOpenState(value);
    callback.current?.(value);
  };

  useEffect(() => {
    if (!open) return;
    const close = () => {
      setOpenState(false);
      callback.current?.(false);
    };
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return { open, setOpen, rootRef };
}
