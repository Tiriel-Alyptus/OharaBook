import Link from "next/link";
import { SITE } from "@/config/site";
import { cn } from "@/lib/cn";

/** Logo original : carré rouge arrondi avec l'initiale, puis le nom (une partie en rouge). */
export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      aria-label={`${SITE.name}, accueil`}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-button focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
        className,
      )}
    >
      <span
        aria-hidden
        className="flex size-9 items-center justify-center rounded-[10px] bg-accent text-lg font-black text-text-primary shadow-glow"
      >
        {SITE.logo.initial}
      </span>
      <span aria-hidden className="text-xl font-black tracking-tight uppercase">
        <span className="text-text-primary">{SITE.logo.plain}</span>
        <span className="text-accent">{SITE.logo.accent}</span>
      </span>
    </Link>
  );
}
