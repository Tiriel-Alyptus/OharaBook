import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChapterList, type ChapterRow } from "@/components/manga/ChapterList";
import { MangaHeader } from "@/components/manga/MangaHeader";
import { getAllMangas, getChapters, getMangaBySlug } from "@/lib/data";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const mangas = await getAllMangas();
  return mangas.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const manga = await getMangaBySlug((await params).slug);
  return manga ? { title: manga.title, description: manga.synopsis } : {};
}

const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Europe/Paris",
});

export default async function MangaPage({ params }: Props) {
  const { slug } = await params;
  const manga = await getMangaBySlug(slug);
  if (!manga) notFound();

  const chapters = (await getChapters(manga.id)).toSorted((a, b) => b.number - a.number);
  const rows: ChapterRow[] = chapters.map((c) => ({
    number: c.number,
    title: c.title,
    date: dateFormat.format(new Date(c.publishedAt)),
    dateTime: c.publishedAt,
  }));

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pt-24 pb-16 sm:px-6 animate-fade-in-zoom">
      <MangaHeader
        manga={manga}
        firstChapter={chapters.at(-1)?.number}
        lastChapter={chapters.at(0)?.number}
      />
      <ChapterList slug={manga.slug} chapters={rows} />
    </main>
  );
}
