import { Button } from "@/components/ui";

export default function MangaNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-6 px-4 pt-24 pb-16 text-center">
      <h1 className="text-3xl font-black text-text-primary">Manga introuvable</h1>
      <p className="text-text-description">Ce titre n&apos;existe pas ou a été retiré du catalogue.</p>
      <Button href="/" variant="dark">
        Retour à l&apos;accueil
      </Button>
    </main>
  );
}
