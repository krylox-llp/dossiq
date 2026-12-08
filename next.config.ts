import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root: a stray lockfile higher up the tree confuses inference.
  outputFileTracingRoot: path.join(__dirname),
  // Lets a verification build use its own folder while `next dev` keeps `.next`.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
