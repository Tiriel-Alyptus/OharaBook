import type { NextConfig } from "next";

/** Domaine des images (couvertures One Piece), lu dans OHARA_IMAGES_URL ou OHARA_API_URL. */
function imageHosts() {
  const url = process.env.OHARA_IMAGES_URL || process.env.OHARA_API_URL;
  if (!url) return [];
  const { protocol, hostname } = new URL(url);
  return [{ protocol: protocol.slice(0, -1) as "http" | "https", hostname, pathname: "/covers/**" }];
}

const nextConfig: NextConfig = {
  /* config options here */
  images: { remotePatterns: imageHosts() },
  // Portraits des personnages de la carte : hébergés avec les autres visuels (/covers/characters/ sur le VPS),
  // mais servis par le site lui-même pour rester de même origine (textures WebGL sans CORS).
  rewrites() {
    const base = (process.env.OHARA_IMAGES_URL || process.env.OHARA_API_URL)?.replace(/\/$/, "");
    return base ? [{ source: "/portraits/:file", destination: `${base}/covers/characters/:file` }] : [];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
