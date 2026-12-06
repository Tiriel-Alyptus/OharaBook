import { Info, Play } from "lucide-react";
import { Badge, Button, PulseDot } from "@/components/ui";
import { MangaCover } from "@/components/manga/MangaCover";
import { chapterHref, mangaHref } from "@/lib/routes";
import type { Manga } from "@/lib/types";

/** Hero plein écran : la série à la une, sur son illustration assombrie. */
export function Hero({ manga }: { manga: Manga }) {
  const n = manga.chapterCount;
  return (
    <section className="relative isolate flex min-h-svh items-end overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <MangaCover src={manga.bannerUrl} title={manga.title} sizes="100vw" priority className="[&>span]:hidden" />
        {/* Dégradés noirs depuis la gauche et depuis le bas. */}
        <div className="absolute inset-0 bg-linear-to-r from-bg-primary via-bg-primary/70 to-transparent" />
        <div className="absolute inset-0 bg-linear-to-t from-bg-primary via-bg-primary/20 to-transparent" />
      </div>

      <div className="mx-auto w-full max-w-7xl px-5 pt-32 pb-16 md:px-10 md:pb-24">
        <div className="max-w-2xl space-y-5 animate-fade-in-zoom">
          <div className="flex flex-wrap items-center gap-3">
            <Badge>Tendance</Badge>
            <span className="inline-flex items-center gap-2 text-sm text-text-secondary">
              <PulseDot />
              Chapitre {n} disponible
            </span>
          </div>
          <h1 className="text-5xl leading-none font-black tracking-hero uppercase md:text-8xl">
            {manga.title}
          </h1>
          <p className="text-lg font-light text-text-secondary italic">{manga.author}</p>
          <p className="line-clamp-3 max-w-xl text-text-description">{manga.synopsis}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button
              href={chapterHref(manga.slug, n)}
              variant="white"
              size="lg"
              leftIcon={<Play className="size-4 fill-current" />}
            >
              Lire Chapitre {n}
            </Button>
            <Button
              href={mangaHref(manga.slug)}
              variant="glass"
              size="lg"
              leftIcon={<Info className="size-4" />}
            >
              Plus d&apos;infos
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Squelette du hero pendant le chargement. */
export function HeroSkeleton() {
  return (
    <section className="flex min-h-svh items-end bg-bg-primary" aria-hidden>
      <div className="mx-auto w-full max-w-7xl space-y-5 px-5 pb-16 md:px-10 md:pb-24">
        <div className="skeleton h-7 w-48 rounded-full" />
        <div className="skeleton h-16 w-full max-w-xl rounded-card md:h-24" />
        <div className="skeleton h-5 w-40 rounded-md" />
        <div className="skeleton h-16 w-full max-w-xl rounded-md" />
      </div>
    </section>
  );
}
