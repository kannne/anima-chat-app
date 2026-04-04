import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "172.22.202.87",
    "localhost",
    "127.0.0.1",
  ],
};

export default nextConfig;
