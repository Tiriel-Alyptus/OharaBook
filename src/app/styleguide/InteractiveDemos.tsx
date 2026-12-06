"use client";

import { Download, LogIn, MessageSquare, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Button, Drawer, Dropdown, IconButton, type DropdownItem } from "@/components/ui";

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
      <p className="max-w-sm text-sm text-text-description">
        Chapitre actif : barre rouge à gauche. Chapitres lus : coche. Clavier : flèches, Début/Fin,
        Entrée, Échap.
      </p>
    </div>
  );
}

export function DrawerDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Button variant="glass" leftIcon={<MessageSquare className="size-4" />} onClick={() => setOpen(true)}>
          Ouvrir les commentaires
        </Button>
      </div>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Commentaires (3)"
        footer={<p className="text-xs text-text-muted">Démo du composant Drawer.</p>}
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

export function FadeInZoomDemo() {
  const [key, setKey] = useState(0);
  return (
    <div className="flex items-center gap-4">
      <div
        key={key}
        className="flex h-20 w-40 items-center justify-center rounded-card border border-border bg-bg-secondary text-sm text-text-secondary animate-fade-in-zoom"
      >
        fadeInZoom
      </div>
      <IconButton label="Rejouer l'animation" icon={<RotateCcw />} onClick={() => setKey((k) => k + 1)} />
    </div>
  );
}

export function ReaderToolbarDemo() {
  const [mode, setMode] = useState<"vertical" | "horizontal">("vertical");
  const [zoom, setZoom] = useState(55);
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-card border border-border bg-black p-3">
      <IconButton variant="dark" shape="square" label="Télécharger" icon={<Download />} />
      <IconButton variant="dark" shape="square" label="Commentaires" icon={<MessageSquare />} />
      <div className="flex items-center gap-1 rounded-button border border-border bg-bg-secondary px-1">
        <IconButton variant="ghost" shape="square" size="sm" label="Dézoomer" icon={<span>−</span>} onClick={() => setZoom((z) => Math.max(25, z - 5))} />
        <span className="label-tech w-12 text-center text-text-secondary tabular-nums">{zoom} %</span>
        <IconButton variant="ghost" shape="square" size="sm" label="Zoomer" icon={<span>+</span>} onClick={() => setZoom((z) => Math.min(200, z + 5))} />
      </div>
      <Button size="sm" variant="dark" uppercase onClick={() => setMode("vertical")} active={mode === "vertical"}>
        Vertical
      </Button>
      <Button size="sm" variant="dark" uppercase onClick={() => setMode("horizontal")} active={mode === "horizontal"}>
        Horizontal
      </Button>
    </div>
  );
}
