"use client";

import { Lock } from "lucide-react";
import { SectionTitle } from "@/components/ui";
import { MangaCover } from "@/components/series/MangaCover";
import { useFurthestChapter } from "@/lib/progress";
import type { Character, GlossaryEntry } from "@/lib/types";

type UniverseViewProps = {
  mangaId: string;
  characters: Character[];
  glossary: GlossaryEntry[];
};

/**
 * Personnages et glossaire sans spoiler : chaque fiche se dévoile une fois
 * atteint le chapitre où elle apparaît. Avant hydratation, tout reste masqué.
 */
export function UniverseView({ mangaId, characters, glossary }: UniverseViewProps) {
  const furthest = useFurthestChapter(mangaId) ?? 0;
  const known = (first: number) => furthest >= first;
  const hidden = characters.filter((c) => !known(c.firstChapter)).length + glossary.filter((g) => !known(g.firstChapter)).length;

  return (
    <div className="flex flex-col gap-14">
      <header className="max-w-2xl space-y-3">
        <h1 className="text-3xl font-black tracking-hero sm:text-4xl">Univers</h1>
        <p className="text-text-description">
          Les fiches se dévoilent au fil de ta lecture : rien de ce qui se passe après{" "}
          {furthest > 0 ? `le chapitre ${furthest}` : "ton premier chapitre"} n&apos;apparaît ici.
          {hidden > 0 && ` ${hidden} fiches restent à découvrir.`}
        </p>
      </header>

      <section aria-labelledby="characters-title" className="space-y-6">
        <SectionTitle id="characters-title">Personnages</SectionTitle>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {characters.map((c) =>
            known(c.firstChapter) ? (
              <li key={c.slug} className="flex gap-4 rounded-card border border-border bg-bg-secondary p-4 animate-fade-in-zoom">
                <div className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-button">
                  <MangaCover src={c.imageUrl} title={c.name} sizes="80px" />
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="font-bold">{c.name}</p>
                  <p className="text-sm text-accent">{c.role}</p>
                  <p className="text-sm leading-relaxed text-text-description">{c.description}</p>
                </div>
              </li>
            ) : (
              <LockedCard key={c.slug} chapter={c.firstChapter} />
            ),
          )}
        </ul>
      </section>

      <section aria-labelledby="glossary-title" className="space-y-6">
        <SectionTitle id="glossary-title">Glossaire</SectionTitle>
        <dl className="divide-y divide-border rounded-card border border-border bg-bg-secondary">
          {glossary.map((g) =>
            known(g.firstChapter) ? (
              <div key={g.term} className="grid gap-1 px-5 py-4 sm:grid-cols-[14rem_1fr] sm:gap-6">
                <dt className="font-bold">{g.term}</dt>
                <dd className="text-sm leading-relaxed text-text-description">{g.definition}</dd>
              </div>
            ) : (
              <div key={g.term} className="flex items-center gap-3 px-5 py-4 text-sm text-text-muted">
                <dt className="sr-only">Terme masqué</dt>
                <dd className="flex items-center gap-3">
                  <Lock aria-hidden className="size-4" />
                  Se dévoile au chapitre {g.firstChapter}
                </dd>
              </div>
            ),
          )}
        </dl>
      </section>
    </div>
  );
}

function LockedCard({ chapter }: { chapter: number }) {
  return (
    <li className="flex items-center gap-4 rounded-card border border-dashed border-border p-4 text-text-muted">
      <div className="grid aspect-[4/5] w-20 shrink-0 place-items-center rounded-button bg-bg-secondary">
        <Lock aria-hidden className="size-5" />
      </div>
      <p className="text-sm">Se dévoile au chapitre {chapter}</p>
    </li>
  );
}
