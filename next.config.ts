import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  headers: async () => [{ source: "/:dir(frames|walls)/:file", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] }],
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
