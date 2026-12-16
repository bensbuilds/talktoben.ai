import type { NextConfig } from "next";

const baselineHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // Standalone output for the ECS Express container image.
  output: "standalone",
  poweredByHeader: false,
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
        source: "/:path*",
        headers: baselineHeaders,
      },
      {
        // Chat-only surface for iframe hosts (whoisben.dev, etc.).
        source: "/embed",
        headers: [
          ...baselineHeaders,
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
          ...baselineHeaders,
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
