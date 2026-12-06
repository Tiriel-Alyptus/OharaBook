/**
 * Accès aux données simulé.
 * Stub minimal conforme au contrat : remplacé par la version du thread
 * « données fictives » (JSON local) au moment du merge.
 */
import type { Chapter, Manga } from "./types";

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 6);

const MANGAS: Manga[] = [
  {
    id: "m1",
    slug: "lames-de-brume",
    title: "Lames de Brume",
    author: "Aya Morinaga",
    synopsis:
      "Dans une cité portuaire noyée sous un brouillard éternel, Kaïto, apprenti forgeron, découvre que les lames qu'il façonne gardent la mémoire de ceux qui les manient. Traqué par une confrérie qui convoite ce secret, il s'embarque pour les îles du Nord, là où la brume prend sa source.",
    status: "ongoing",
    genres: ["Action", "Fantasy"],
    coverUrl: "",
    bannerUrl: "",
    chapterCount: 142,
    updatedAt: new Date(NOW - DAY).toISOString(),
  },
  {
    id: "m2",
    slug: "le-jardin-des-heures",
    title: "Le Jardin des Heures",
    author: "Ren Takeuchi",
    synopsis:
      "Une horlogère solitaire hérite d'un jardin où chaque fleur fait reculer le temps d'une heure. Un récit calme sur le deuil, les choix et les secondes chances.",
    status: "completed",
    genres: ["Drame", "Tranche de vie"],
    coverUrl: "",
    bannerUrl: "",
    chapterCount: 24,
    updatedAt: new Date(NOW - 40 * DAY).toISOString(),
  },
];

function buildChapters(manga: Manga): Chapter[] {
  return Array.from({ length: manga.chapterCount }, (_, i) => {
    const number = i + 1;
    return {
      id: `${manga.id}-c${number}`,
      mangaId: manga.id,
      number,
      title: `Épisode ${number}`,
      publishedAt: new Date(
        Date.parse(manga.updatedAt) - (manga.chapterCount - number) * 7 * DAY,
      ).toISOString(),
      pageCount: 18 + (number % 7),
    };
  });
}

export async function getAllMangas(): Promise<Manga[]> {
  return MANGAS;
}

export async function getMangaBySlug(slug: string): Promise<Manga | null> {
  return MANGAS.find((m) => m.slug === slug) ?? null;
}

export async function getChapters(mangaId: string): Promise<Chapter[]> {
  const manga = MANGAS.find((m) => m.id === mangaId);
  return manga ? buildChapters(manga) : [];
}
