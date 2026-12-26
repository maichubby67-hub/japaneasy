import type { NextConfig } from "next";

// GitHub Pages serves the site from /<repository>; the deploy workflow sets
// this. Local and other builds run at the root.
const basePath = process.env.PAGES_BASE_PATH ?? "";

// Preview: assetPrefix "." keeps asset URLs relative for the preview host.
const isPreview = process.env.PREVIEW_EXPORT === "1";

const nextConfig: NextConfig = {
  // Static files only: GitHub Pages has no server. Data and grading live in Supabase.
  output: "export",
  basePath,
  assetPrefix: isPreview ? "." : undefined,
  // One folder with an index.html per page, which GitHub Pages serves at "/teacher/".
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
