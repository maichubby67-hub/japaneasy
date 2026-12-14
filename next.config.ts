import type { NextConfig } from "next";

// Prototype: static export so the build can be previewed without a server.
// assetPrefix "." keeps asset URLs relative for the preview host.
const isPreview = process.env.PREVIEW_EXPORT === "1";

const nextConfig: NextConfig = {
  output: isPreview ? "export" : undefined,
  assetPrefix: isPreview ? "." : undefined,
  images: { unoptimized: true },
};

export default nextConfig;
