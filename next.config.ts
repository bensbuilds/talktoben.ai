import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output for the ECS Express container image.
  output: "standalone",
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
