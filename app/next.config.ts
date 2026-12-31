import type { NextConfig } from "next";

const config: NextConfig = { devIndicators: false, turbopack: { root: __dirname }, allowedDevOrigins: ["127.0.0.1", "localhost"],
  // Drafts are now part of Today; old links still open their draft.
  redirects: async () => [{ source: "/drafts", destination: "/", permanent: false }] };

export default config;
