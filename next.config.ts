import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Local SQLite is read per request; no component caching needed.
  cacheComponents: false,
  // The verified dataset ships with the app. Make sure every server route's bundle
  // (e.g. Vercel functions) contains the SQLite file, and never the crawl cache.
  outputFileTracingIncludes: {
    "/**": ["./data/explorer.db"],
  },
  outputFileTracingExcludes: {
    "/**": ["./data/cache/**", "./data/*.log", "./ingest/**", "./artifact/**", "./reference/**"],
  },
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
