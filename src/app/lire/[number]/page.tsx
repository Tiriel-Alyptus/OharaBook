import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Reader } from "@/components/reader/Reader";
import { Spinner } from "@/components/ui";
import { getArcOf, getChapter, getComments, getPages, getSeries } from "@/lib/data";

type Params = { number: string };
type Props = {
  params: Promise<Params>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Images du chapitre suivant préchargées en fin de lecture. */
const PRELOAD_PAGES = 3;

async function load({ number }: Params) {
  const n = Number(number);
  const [manga, chapter] = await Promise.all([getSeries(), getChapter(n)]);
  if (!chapter) return null;
  const [pages, comments, arc, nextChapter, nextPages, nextArc] = await Promise.all([
    getPages(n),
    getComments(n),
    getArcOf(n),
    getChapter(n + 1),
    getPages(n + 1),
    getArcOf(n + 1),
  ]);
  const next = nextChapter
    ? {
        number: nextChapter.number,
        title: nextChapter.title,
        newArc: nextArc && nextArc.slug !== arc?.slug ? nextArc.title : undefined,
      }
    : null;
  const nextPreload = nextPages.slice(0, PRELOAD_PAGES).map((p) => p.url);
  return { manga, chapter, pages, comments, arc, next, nextPreload };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(await params);
  if (!data) return {};
  return { title: `Chapitre ${data.chapter.number} · ${data.chapter.title}` };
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

/** Liseuse : /lire/[number] (?page=Y pour reprendre à une page). */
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
