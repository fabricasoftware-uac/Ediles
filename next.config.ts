import type { NextConfig } from "next";

// Sitio 100 % estático (Vercel, solo frontend).
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
};
export default config;
