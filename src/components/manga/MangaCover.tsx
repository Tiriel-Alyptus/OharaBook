import Image from "next/image";
import { cn } from "@/lib/cn";

type MangaCoverProps = {
  src: string;
  title: string;
  /** Tailles pour next/image (attribut `sizes`). */
  sizes: string;
  priority?: boolean;
  className?: string;
};

/**
 * Image de couverture qui remplit son parent (positionné).
 * Sans image, affiche un dégradé tiré des tokens avec l'initiale du titre.
 */
export function MangaCover({ src, title, sizes, priority, className }: MangaCoverProps) {
  if (src) {
    return (
      <Image
        src={src}
        alt=""
        fill
        sizes={sizes}
        priority={priority}
        className={cn("object-cover", className)}
      />
    );
  }
  return (
    <div
      aria-hidden
      className={cn(
        "absolute inset-0 grid place-items-center bg-linear-to-br from-accent-deep via-bg-secondary to-bg-primary",
        className,
      )}
    >
      <span className="text-5xl font-black text-text-primary/10">{title.charAt(0)}</span>
    </div>
  );
}
