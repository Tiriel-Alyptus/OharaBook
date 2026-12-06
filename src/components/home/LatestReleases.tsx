"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { IconButton, SectionTitle } from "@/components/ui";

/**
 * Section « Dernières sorties » : carrousel horizontal avec flèches rondes.
 * Les cartes sont rendues côté serveur et passées en `children`.
 */
export function LatestReleases({ children }: { children: ReactNode }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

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

  const scroll = (dir: 1 | -1) => {
    const el = trackRef.current;
    el?.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <section aria-labelledby="latest-title" className="space-y-6">
      <SectionTitle
        id="latest-title"
        aside={
          <div className="flex gap-2">
            <IconButton
              size="sm"
              label="Précédent"
              icon={<ChevronLeft />}
              onClick={() => scroll(-1)}
              disabled={edges.start}
            />
            <IconButton
              size="sm"
              label="Suivant"
              icon={<ChevronRight />}
              onClick={() => scroll(1)}
              disabled={edges.end}
            />
          </div>
        }
      >
        Dernières sorties
      </SectionTitle>
      {/* Marge interne pour laisser la place au zoom et à la bordure au survol. */}
      <div
        ref={trackRef}
        onScroll={update}
        className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 py-2 [scrollbar-width:none] md:-mx-10 md:scroll-px-10 md:px-10 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </section>
  );
}
