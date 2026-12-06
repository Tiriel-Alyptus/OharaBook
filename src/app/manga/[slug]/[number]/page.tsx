import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Reader } from "@/components/reader/Reader";
import { Spinner } from "@/components/ui";
import { getChapter, getChapters, getComments, getMangaBySlug, getPages } from "@/lib/data";

type Params = { slug: string; number: string };
type Props = {
  params: Promise<Params>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function load({ slug, number }: Params) {
  const manga = await getMangaBySlug(slug);
  const n = Number(number);
  if (!manga || !Number.isInteger(n)) return null;
  const chapter = await getChapter(manga.id, n);
  if (!chapter) return null;
  const [chapters, pages, comments] = await Promise.all([
    getChapters(manga.id),
    getPages(chapter.id),
    getComments(chapter.id),
  ]);
  return { manga, chapter, chapters, pages, comments };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(await params);
  if (!data) return {};
  return { title: `${data.manga.title} · Chapitre ${data.chapter.number}` };
}

async function ReaderContent({ params, searchParams }: Props) {
  const [data, query] = await Promise.all([params.then(load), searchParams]);
  if (!data) notFound();
  const requested = Number(Array.isArray(query.page) ? query.page[0] : query.page);
  const initialPage = Number.isInteger(requested)
    ? Math.min(Math.max(requested, 1), data.pages.length) - 1
    : 0;
  // `key` : changer de chapitre remonte la liseuse avec un état neuf.
  return <Reader key={data.chapter.id} {...data} initialPage={Math.max(0, initialPage)} />;
}

/** Liseuse : /manga/[slug]/[number] (?page=Y pour reprendre à une page). */
export default function ReaderPage(props: Props) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh flex-1 items-center justify-center bg-black">
          <Spinner size={28} />
        </div>
      }
    >
      <ReaderContent {...props} />
    </Suspense>
  );
}
