"use client";

import dynamic from "next/dynamic";
import { Skeleton, Spinner } from "@/components/ui";
import type { CrewMapProps } from "./CrewMap";

function Placeholder() {
  return (
    <div className="flex flex-col gap-4" aria-busy>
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
  );
}

// Three.js et les données de la carte ne sont téléchargés que sur cette page, et seulement côté navigateur.
const CrewMap = dynamic(() => import("./CrewMap").then((module) => module.CrewMap), {
  ssr: false,
  loading: () => <Placeholder />,
});

export function CrewMapLoader(props: CrewMapProps) {
  return <CrewMap {...props} />;
}
