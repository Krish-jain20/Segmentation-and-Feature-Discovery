import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  // GitHub Pages serves a project site from /<repo>. Leave this empty for Vercel or a custom domain.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
  images: { unoptimized: true },
  turbopack: { root: import.meta.dirname },
};

export default config;
