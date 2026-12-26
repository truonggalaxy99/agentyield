import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async rewrites() {
    return [
      {
        source: "/.well-known/agent.json",
        destination: "/api/well-known-agent",
      },
    ];
  },
};

export default nextConfig;
