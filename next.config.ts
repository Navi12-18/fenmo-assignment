import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Neon's serverless driver requires this for the WebSocket polyfill
  serverExternalPackages: ["@neondatabase/serverless"],
};

export default nextConfig;
