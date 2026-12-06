"use client";

import dynamic from "next/dynamic";
import { Spinner } from "@/components/ui";
import type { CrewMapProps } from "./CrewMap";

/** La carte occupe toute la page : son attente aussi. */
function Placeholder() {
  return (
    <div className="grid h-dvh place-items-center bg-bg-primary" aria-busy>
      <Spinner size={28} label="Chargement de la carte" />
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
