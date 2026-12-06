import { cn } from "@/lib/cn";

type SkeletonProps = {
  /** Forme prédéfinie. */
  shape?: "text" | "rect" | "cover" | "circle" | "card";
  className?: string;
};

const shapes = {
  text: "h-4 w-full rounded-md",
  rect: "h-24 w-full rounded-card",
  cover: "aspect-[2/3] w-full rounded-cover",
  circle: "size-10 rounded-full",
  card: "h-28 w-full rounded-card",
};

/** Placeholder scintillant (skeleton-loading, 1,5 s en boucle). */
export function Skeleton({ shape = "text", className }: SkeletonProps) {
  return <div aria-hidden className={cn("skeleton", shapes[shape], className)} />;
}

/** Squelette d'une couverture avec son titre et sa date. */
export function CoverSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)} aria-hidden>
      <Skeleton shape="cover" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  );
}
