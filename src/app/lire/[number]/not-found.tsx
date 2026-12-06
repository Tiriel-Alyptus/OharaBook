import { Button } from "@/components/ui";
import { CHAPTERS_PATH } from "@/lib/routes";

export default function ChapterNotFound() {
  return (
    <main className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-black px-6 text-center">
      <p className="text-2xl font-black">Ce chapitre n&apos;existe pas.</p>
      <Button href={CHAPTERS_PATH} variant="glass">
        Tous les chapitres
      </Button>
    </main>
  );
}
