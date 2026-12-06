import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArcChapterList } from "@/components/manga/ArcChapterList";
import { MangaHeader } from "@/components/manga/MangaHeader";
import { MAP_MANGA_ID } from "@/data/crew-map";
import { toChapterRows } from "@/lib/chapter-rows";
import { getChapters, getMangaBySlug, getMangas } from "@/lib/data";
import { REMOTE_MANGA_IDS, imagesBaseUrl } from "@/lib/remote";
import { mapHref } from "@/lib/routes";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const mangas = await getMangas();
  return mangas.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const manga = await getMangaBySlug((await params).slug);
  return manga ? { title: manga.title, description: manga.synopsis } : {};
}

export default async function MangaPage({ params }: Props) {
  const { slug } = await params;
  const manga = await getMangaBySlug(slug);
  if (!manga) notFound();

  // Du plus récent au plus ancien (ordre fourni par getChapters).
  const chapters = await getChapters(manga.id);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pt-24 pb-16 sm:px-6 animate-fade-in-zoom">
      <MangaHeader
        manga={manga}
        firstChapter={chapters.at(-1)?.number}
        lastChapter={chapters.at(0)?.number}
        mapHref={manga.id === MAP_MANGA_ID ? mapHref(manga.slug) : undefined}
      />
      <ArcChapterList
        mangaId={manga.id}
        slug={manga.slug}
        chapters={toChapterRows(chapters)}
        artBase={REMOTE_MANGA_IDS.has(manga.id) ? `${imagesBaseUrl()}/covers/arcs` : undefined}
      />
    </main>
  );
}
