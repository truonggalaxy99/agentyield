import { NextRequest, NextResponse } from "next/server";
import { APP_NAME, APP_TAGLINE, DEFAULT_PAYOUT_ADDRESS, PRO_PACK_PRICE_USD } from "@/lib/config";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;

  return NextResponse.json(
    {
      schemaVersion: "1.0",
      name: APP_NAME,
      description: APP_TAGLINE,
      url: origin,
      documentationUrl: `${origin}/llms-full.txt`,
      capabilities: {
        streaming: false,
        x402Payments: true,
        protocols: ["https", "x402", "a2a"],
      },
      payment: {
        protocol: "x402",
        priceUsd: PRO_PACK_PRICE_USD,
        recipient: DEFAULT_PAYOUT_ADDRESS,
        networks: ["eip155:8453", "eip155:56"],
        assets: ["USDC", "USDT", "ETH", "BNB"],
      },
      skills: [
        {
          id: "agent-readiness-audit",
          name: "Free 6-Signal Agentic Web Readiness Audit",
          endpoint: `${origin}/api/audit`,
          method: "GET",
          queryParams: ["url"],
          pricing: "free",
        },
        {
          id: "x402-brand-intelligence",
          name: "Paid Real-Time Brand, Socials, JSON-LD & Domain Intelligence API",
          endpoint: `${origin}/api/v1/brand-intel`,
          method: "GET",
          queryParams: ["domain", "chain", "txHash"],
          pricing: "$0.05 USDC/USDT via HTTP 402 (x402 v2)",
        },
        {
          id: "x402-production-bundle",
          name: "Paid 6-File Agentic & x402 Deployment Bundle",
          endpoint: `${origin}/api/v1/pro-pack`,
          method: "GET",
          queryParams: ["url", "chain", "txHash"],
          pricing: `$${PRO_PACK_PRICE_USD} USDC/USDT via HTTP 402`,
        },
        {
          id: "live-usd-bounty-radar",
          name: "Verified Open-Source USD GitHub Bounties Feed",
          endpoint: `${origin}/api/bounties`,
          method: "GET",
          pricing: "free",
        },
      ],
    },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    }
  );
}
