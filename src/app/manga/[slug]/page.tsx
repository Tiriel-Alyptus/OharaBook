import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArcChapterList, type ChapterRow } from "@/components/manga/ArcChapterList";
import { MangaHeader } from "@/components/manga/MangaHeader";
import { getChapters, getMangaBySlug, getMangas } from "@/lib/data";
import { shortDate } from "@/lib/format";
import { REMOTE_MANGA_IDS, imagesBaseUrl } from "@/lib/remote";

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
  const rows: ChapterRow[] = chapters.map((c) => ({
    number: c.number,
    title: c.title,
    date: shortDate(c.publishedAt),
    dateTime: c.publishedAt,
  }));

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pt-24 pb-16 sm:px-6 animate-fade-in-zoom">
      <MangaHeader
        manga={manga}
        firstChapter={chapters.at(-1)?.number}
        lastChapter={chapters.at(0)?.number}
      />
      <ArcChapterList
        mangaId={manga.id}
        slug={manga.slug}
        chapters={rows}
        artBase={REMOTE_MANGA_IDS.has(manga.id) ? `${imagesBaseUrl()}/covers/arcs` : undefined}
      />
    </main>
  );
}
