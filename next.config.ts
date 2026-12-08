import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output for the ECS Express container image.
  output: "standalone",
  // Local previews often use 127.0.0.1 while `next dev` defaults to localhost.
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  // `next dev` locks this directory. The browser suite sets NEXT_DIST_DIR so it
  // can run beside an already-open dev server.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        // Chat-only surface for iframe hosts (whoisben.dev, etc.).
        source: "/embed",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors *",
          },
        ],
      },
      {
        // Full site: do not allow third-party framing.
        source: "/",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self'",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
