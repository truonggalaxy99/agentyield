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
      {
        source: "/.well-known/402index-verify.txt",
        destination: "/api/verify-402index",
      },
    ];
  },
};

export default nextConfig;
