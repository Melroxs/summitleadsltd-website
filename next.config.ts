import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.EVENTBOOK_NEXT_DIST_DIR ?? (process.env.NODE_ENV === "development" ? ".next-dev" : ".next"),
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
  reactStrictMode: true,
  poweredByHeader: false,
};

export default nextConfig;
