import { Skeleton, Spinner } from "@/components/ui";

export default function Loading() {
  return (
    <main className="mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-4 pt-24 pb-16 sm:px-6">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-3 w-56" />
        <Skeleton className="h-10 w-80 max-w-full" />
        <Skeleton className="h-12 w-full max-w-3xl" />
      </div>
      <div className="flex flex-col gap-4">
        <div className="flex gap-2">
          <Skeleton className="h-11 w-32 rounded-button" />
          <Skeleton className="h-11 w-36 rounded-button" />
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="grid h-[66vh] min-h-[480px] place-items-center rounded-block border border-border bg-bg-primary lg:h-[min(78vh,820px)]">
            <Spinner size={28} label="Chargement de la carte" />
          </div>
          <Skeleton className="hidden h-[min(78vh,820px)] rounded-block lg:block" />
        </div>
      </div>
    </main>
  );
}
