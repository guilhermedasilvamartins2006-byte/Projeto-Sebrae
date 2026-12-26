import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["node:sqlite"],
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
