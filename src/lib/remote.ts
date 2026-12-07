/**
 * Client de l'API chapitres hébergée sur le VPS (voir `backend/`).
 * Côté serveur uniquement : la clé d'API et le secret de signature ne doivent
 * jamais atteindre le navigateur, qui ne reçoit que des URL d'images signées.
 *
 * Variables d'environnement (`.env.local`) :
 *   OHARA_API_URL         https://<domaine-de-l-api>   (sans « / » final)
 *   OHARA_IMAGES_URL      (optionnel) domaine des images ; par défaut OHARA_API_URL
 *   OHARA_API_KEY         clé envoyée dans l'en-tête X-Api-Key
 *   OHARA_SIGNING_SECRET  secret de signature des URL d'images
 */
import { createHash } from "node:crypto";

/** Mangas dont les chapitres viennent de l'API (les autres sont simulés). */
export const REMOTE_MANGA_IDS: ReadonlySet<string> = new Set(["one-piece"]);

export interface RemoteChapterSummary {
  number: number;
  pageCount: number;
}

export interface RemoteChapter {
  number: number;
  folder: string;
  pageCount: number;
  pages: { index: number; file: string; width: number; height: number }[];
}

function env(name: "OHARA_API_URL" | "OHARA_API_KEY" | "OHARA_SIGNING_SECRET") {
  const value = process.env[name];
  if (!value) throw new Error(`Variable d'environnement manquante : ${name} (voir backend/README.md)`);
  return value;
}

/** Domaine des images (couvertures, pages) : OHARA_IMAGES_URL, sinon celui de l'API. */
export function imagesBaseUrl(): string {
  return process.env.OHARA_IMAGES_URL || env("OHARA_API_URL");
}

/** GET sur l'API ; `null` si la ressource n'existe pas. */
async function apiGet<T>(path: string): Promise<T | null> {
  const res = await fetch(`${env("OHARA_API_URL")}${path}`, {
    headers: { "X-Api-Key": env("OHARA_API_KEY") },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API chapitres : ${res.status} sur ${path}`);
  return (await res.json()) as T;
}

export async function fetchRemoteChapters(): Promise<RemoteChapterSummary[]> {
  const data = await apiGet<{ chapters: RemoteChapterSummary[] }>("/v1/chapters.json");
  return data?.chapters ?? [];
}

export function fetchRemoteChapter(number: number): Promise<RemoteChapter | null> {
  return apiGet<RemoteChapter>(`/v1/chapters/${number}.json`);
}

const DAY_S = 86_400;

/**
 * URL d'image signée pour nginx (`secure_link_md5`).
 * L'expiration est arrondie au jour : l'URL reste identique toute la journée
 * (le cache du navigateur fonctionne) et valable entre 24 h et 48 h, donc plus
 * longtemps que la durée de vie du cache des pages (voir `getPages`).
 */
export function signedPageUrl(folder: string, file: string): string {
  const path = `/pages/${folder}/${file}`;
  const expires = (Math.floor(Date.now() / 1000 / DAY_S) + 2) * DAY_S;
  const signature = createHash("md5")
    .update(`${expires}${path} ${env("OHARA_SIGNING_SECRET")}`)
    .digest("base64url");
  return `${imagesBaseUrl()}${path}?e=${expires}&s=${signature}`;
}
