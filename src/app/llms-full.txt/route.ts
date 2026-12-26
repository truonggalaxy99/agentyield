import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_PAYOUT_ADDRESS, PRO_PACK_PRICE_USD } from "@/lib/config";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const body = `# AgentYield — Full Autonomous Agent & x402 Integration Reference

> Deterministic Agentic Web Readiness Scanner, Artifact Generator & Paid x402 API.

## 1. Free Diagnostic Scan
GET ${origin}/api/audit?url=https://target-domain.com
Returns HTTP 200 JSON with 0-100 readiness score, grade (A+ to F), TTFB latency, and 6 itemized technical checks.

## 2. Paid Production Bundle via x402 (HTTP 402 Payment Required)
GET ${origin}/api/v1/pro-pack?url=https://target-domain.com

Without payment proof, returns HTTP 402 JSON:
- Price: $${PRO_PACK_PRICE_USD} USD
- Recipient EVM Wallet: ${DEFAULT_PAYOUT_ADDRESS}
- Supported Networks:
  1. Base Mainnet (eip155:8453) — USDC (0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913), amount: 250000 (0.25 USDC)
  2. BNB Smart Chain (eip155:56) — USDT (0x55d398326f99059fF775485246999027B3197955), amount: 250000000000000000 (0.25 USDT)

After on-chain settlement, retry with:
GET ${origin}/api/v1/pro-pack?url=https://target-domain.com&chain=base&txHash=0x<64_hex_tx_hash>
(or send headers X-Payment-Tx and X-Payment-Chain).

The server verifies the ERC-20 Transfer log directly against Base / BSC Mainnet RPC and immediately returns:
- llms.txt
- llms-full.txt
- robots.txt
- .well-known/agent.json
- x402-middleware.ts
- schema-jsonld.html
`;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
