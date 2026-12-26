import { NextRequest, NextResponse } from "next/server";
import { APP_NAME, APP_TAGLINE, DEFAULT_PAYOUT_ADDRESS, PRO_PACK_PRICE_USD } from "@/lib/config";
import { SEO_PLAYBOOKS } from "@/lib/seo-catalog";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const playbookLinks = SEO_PLAYBOOKS.map(
    (p) => `- [${p.title}](${origin}/tools/${p.slug}): ${p.summary}`
  ).join("\n");

  const body = `# ${APP_NAME}

> ${APP_TAGLINE}

## Core Machine & Developer Endpoints
- [Web Audit Studio](${origin}): Interactive 6-signal Agentic Web & x402 Readiness Scanner
- [Free Readiness Audit API](${origin}/api/audit?url=https://vercel.com): JSON 0-100 readiness score & diagnostics
- [x402 Brand & Domain Intelligence API](${origin}/api/v1/brand-intel?domain=stripe.com): HTTP 402 v2 machine-payable endpoint ($0.05 USDC/USDT -> ${DEFAULT_PAYOUT_ADDRESS}) returning brand metadata, logos, socials, JSON-LD & readiness grade
- [x402 Paid Pro Pack API](${origin}/api/v1/pro-pack?url=https://vercel.com): HTTP 402 machine-payable endpoint ($${PRO_PACK_PRICE_USD} USDC/USDT on Base or BNB Smart Chain -> ${DEFAULT_PAYOUT_ADDRESS}) returning 6 deployment-ready files
- [OpenAPI 3.1 Specification](${origin}/openapi.json): Machine-readable REST & x402 API schema
- [Live Paid GitHub Bounties Feed](${origin}/api/bounties): Real-time ranked open-source USD bounties
- [A2A Agent Capability Card](${origin}/.well-known/agent.json): Autonomous multi-agent discovery manifest
- [Extended LLM Documentation](${origin}/llms-full.txt): Complete x402 integration & settlement flow

## Agentic Web & x402 Playbooks
${playbookLinks}
`;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
