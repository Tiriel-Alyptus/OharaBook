"use client";

import { LogIn, MessageSquare } from "lucide-react";
import { useState } from "react";
import { Button, Drawer, Dropdown, type DropdownItem } from "@/components/ui";

const chapters: DropdownItem[] = Array.from({ length: 12 }, (_, i) => {
  const n = 12 - i;
  return { value: String(n), label: `Chapitre ${n}`, checked: n < 9 };
});

const comments = [
  { user: "Kaito_R", date: "Il y a 12 min", text: "Le dernier panneau de ce chapitre, quelle claque." },
  { user: "MiraLune", date: "Il y a 1 h", text: "Le rythme s'accélère enfin, hâte de lire la suite !" },
  { user: "Tsubasa", date: "Il y a 3 h", text: "Le dessin des décors est vraiment au-dessus ici." },
];

export function DropdownDemo() {
  const [value, setValue] = useState("9");
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="flex flex-col gap-1 rounded-card border border-border bg-black px-4 py-3">
        <span className="label-tech text-[0.625rem] text-accent">Les Chroniques d&apos;Aster</span>
        <Dropdown
          label="Choisir un chapitre"
          items={chapters}
          value={value}
          onChange={setValue}
          trigger={<span>Chapitre {value}</span>}
        />
      </div>
    </div>
  );
}

export function DrawerDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Button variant="glass" leftIcon={<MessageSquare className="size-4" />} onClick={() => setOpen(true)}>
          Commentaires
        </Button>
      </div>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Commentaires (3)"
              >
        <div className="mb-6 grid gap-2">
          <Button variant="primary-red" leftIcon={<LogIn className="size-4" />}>
            Se connecter
          </Button>
          <Button variant="glass">Créer un compte</Button>
        </div>
        <ul className="space-y-5">
          {comments.map((c) => (
            <li key={c.user} className="flex gap-3">
              <span
                aria-hidden
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-bg-accent text-sm font-bold text-accent"
              >
                {c.user[0]}
              </span>
              <div className="min-w-0">
                <p className="text-sm">
                  <span className="font-bold text-text-primary">{c.user}</span>
                  <span className="ml-2 text-xs text-text-muted">{c.date}</span>
                </p>
                <p className="mt-1 text-sm text-text-secondary">{c.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Drawer>
    </>
  );
}
