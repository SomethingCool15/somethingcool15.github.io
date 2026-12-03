import type { NextConfig } from "next";

// Static export: the whole site is plain HTML/CSS/JS that can be hosted anywhere.
// (cacheComponents / partialPrefetching are not supported with output: "export".)
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
