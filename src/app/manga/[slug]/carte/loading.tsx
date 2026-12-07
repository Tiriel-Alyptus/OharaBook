import { Spinner } from "@/components/ui";

export default function Loading() {
  return (
    <main className="grid h-dvh place-items-center bg-bg-primary">
      <Spinner size={28} label="Chargement de la carte" />
    </main>
  );
}
