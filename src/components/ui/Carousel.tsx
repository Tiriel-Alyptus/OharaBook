"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { IconButton } from "./IconButton";
import { SectionTitle } from "./SectionTitle";

type CarouselProps = {
  children: ReactNode;
  /** Titre de section ; sans titre, les flèches se posent sur les bords de la piste. */
  title?: ReactNode;
  titleId?: string;
  action?: { label: string; href: string };
  /** Élément à amener en vue (ex. arc en cours), sans faire défiler la page. */
  focusIndex?: number;
  className?: string;
};

/** Piste horizontale à défilement aimanté, avec flèches rondes. */
export function Carousel({ children, title, titleId, action, focusIndex, className }: CarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const placed = useRef(false);

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft <= 1,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1,
    });
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [update]);

  useEffect(() => {
    const el = trackRef.current;
    const item = focusIndex !== undefined ? (el?.children[focusIndex] as HTMLElement | undefined) : undefined;
    if (!el || !item) return;
    const left = item.offsetLeft - (el.clientWidth - item.offsetWidth) / 2;
    // Placement immédiat au premier rendu, glissé ensuite.
    el.scrollTo({ left, behavior: placed.current ? "smooth" : "instant" });
    placed.current = true;
  }, [focusIndex]);

  const scroll = (dir: 1 | -1) => {
    const el = trackRef.current;
    el?.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  const arrows = (
    <>
      <IconButton size="sm" label="Précédent" icon={<ChevronLeft />} onClick={() => scroll(-1)} disabled={edges.start} />
      <IconButton size="sm" label="Suivant" icon={<ChevronRight />} onClick={() => scroll(1)} disabled={edges.end} />
    </>
  );

  return (
    <div className={cn("space-y-6", className)}>
      {title && (
        <SectionTitle id={titleId} action={action} aside={<div className="flex gap-2 max-md:hidden">{arrows}</div>}>
          {title}
        </SectionTitle>
      )}
      <div className="relative">
        {/* Marge interne pour laisser la place au zoom et à la bordure au survol. */}
        <div
          ref={trackRef}
          onScroll={update}
          className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 py-2 [scrollbar-width:none] md:-mx-10 md:scroll-px-10 md:px-10 [&::-webkit-scrollbar]:hidden"
        >
          {children}
        </div>
        {!title && (
          <div className="pointer-events-none absolute inset-y-0 -inset-x-4 flex items-center justify-between max-md:hidden [&>button]:pointer-events-auto [&>button:disabled]:opacity-0">
            {arrows}
          </div>
        )}
      </div>
    </div>
  );
}
