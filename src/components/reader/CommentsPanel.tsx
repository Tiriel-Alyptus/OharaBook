"use client";

import { Drawer, Button } from "@/components/ui";
import type { Comment } from "@/lib/types";
import { relativeTime } from "@/lib/format";

type CommentsPanelProps = {
  open: boolean;
  onClose: () => void;
  comments: Comment[];
};

/** Tiroir des commentaires du chapitre, depuis la droite. */
export function CommentsPanel({ open, onClose, comments }: CommentsPanelProps) {
  return (
    <Drawer open={open} onClose={onClose} title={`Commentaires (${comments.length})`}>
      <div className="space-y-3 rounded-card border border-border bg-bg-primary p-4">
        <p className="text-sm text-text-description">Connecte-toi pour participer à la discussion.</p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="primary-red" size="sm">
            Se connecter
          </Button>
          <Button variant="glass" size="sm">
            Créer un compte
          </Button>
        </div>
      </div>

      <ul className="mt-6 space-y-5">
        {comments.map((c) => (
          <li key={c.id} className="flex gap-3">
            <Avatar name={c.author} url={c.avatarUrl} />
            <div className="min-w-0 flex-1">
              <p className="flex items-baseline gap-2">
                <span className="truncate text-sm font-bold text-text-primary">{c.author}</span>
                <time dateTime={c.createdAt} className="shrink-0 text-xs text-text-muted">
                  {relativeTime(c.createdAt)}
                </time>
              </p>
              <p className="mt-1 text-sm leading-relaxed text-text-secondary">{c.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </Drawer>
  );
}

function Avatar({ name, url }: { name: string; url: string }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" className="size-9 shrink-0 rounded-full object-cover" />;
  }
  return (
    <span
      aria-hidden
      className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border-accent bg-bg-accent text-sm font-bold text-accent"
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
