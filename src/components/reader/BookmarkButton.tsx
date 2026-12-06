"use client";

import { Bookmark } from "lucide-react";
import { useId, useState } from "react";
import { Button, IconButton } from "@/components/ui";
import { addBookmark, findBookmark, removeBookmark, setBookmarkNote, useBookmarks } from "@/lib/bookmarks";
import { cn } from "@/lib/cn";
import { usePopover } from "./usePopover";

type BookmarkButtonProps = {
  chapter: number;
  /** Page courante, à partir de 1. */
  page: number;
  onOpenChange?: (open: boolean) => void;
};

/** Marque-page sur la page courante, avec une note facultative. */
export function BookmarkButton({ chapter, page, onOpenChange }: BookmarkButtonProps) {
  const { open, setOpen, rootRef } = usePopover(onOpenChange);
  const bookmarks = useBookmarks();
  // La page suivie est figée à l'ouverture : le défilement ne la change pas.
  const [target, setTarget] = useState(page);
  const shown = open ? target : page;
  const current = findBookmark(bookmarks, chapter, shown);
  const panelId = useId();

  const toggle = () => {
    if (open) return setOpen(false);
    setTarget(page);
    addBookmark(chapter, page);
    setOpen(true);
  };

  return (
    <div ref={rootRef} className="relative">
      <IconButton
        label={current ? `Page ${shown} marquée` : `Marquer la page ${shown}`}
        icon={<Bookmark className={cn(current && "fill-current")} />}
        variant="dark"
        shape="square"
        active={!!current}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
      />
      {open && current && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Marque-page"
          className="absolute top-full right-0 z-40 mt-2 w-72 origin-top-right space-y-3 rounded-card border border-border bg-bg-secondary p-4 shadow-2xl animate-fade-in-zoom"
        >
          <p className="label-tech text-text-muted">Page {shown} marquée</p>
          <textarea
            autoFocus
            rows={3}
            value={current.note}
            placeholder="Ajouter une note…"
            aria-label="Note"
            onChange={(e) => setBookmarkNote(chapter, shown, e.target.value)}
            className="w-full resize-none rounded-button border border-border bg-bg-input p-3 text-sm outline-none placeholder:text-text-muted focus:border-border-accent"
          />
          <div className="flex justify-between gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                removeBookmark(chapter, shown);
                setOpen(false);
              }}
            >
              Retirer
            </Button>
            <Button variant="primary-red" size="sm" onClick={() => setOpen(false)}>
              OK
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
