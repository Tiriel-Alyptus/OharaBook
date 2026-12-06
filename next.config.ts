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
