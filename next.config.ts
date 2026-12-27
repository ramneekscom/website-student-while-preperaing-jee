import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "*.vercel.run", "*.p6.mlaiworld.com"],
  reactStrictMode: true,
};

export default nextConfig;
