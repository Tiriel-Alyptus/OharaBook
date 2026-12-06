import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /** Anciennes adresses du site multi-séries. */
  async redirects() {
    return [
      { source: "/manga/:slug/:number(\\d+)", destination: "/lire/:number", permanent: false },
      { source: "/manga/:slug", destination: "/chapitres", permanent: false },
      { source: "/explorer", destination: "/chapitres", permanent: false },
      { source: "/ma-liste", destination: "/ma-lecture", permanent: false },
      { source: "/populaire", destination: "/", permanent: false },
      { source: "/genres", destination: "/", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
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
